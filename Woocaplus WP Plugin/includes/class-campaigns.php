<?php
defined('ABSPATH') || exit;

/**
 * Sync active CRM campaigns and execute storefront rewards/triggers.
 */
class WoocaPlus_Campaigns
{
  const OPTION_CAMPAIGNS = 'woocaplus_active_campaigns';
  const OPTION_LAST_SYNC = 'woocaplus_campaigns_last_sync';
  const OPTION_PENDING_ABANDONED = 'woocaplus_pending_abandoned';
  const OPTION_COUPON_EMAIL_CLEANUP = 'woocaplus_campaign_coupon_email_cleanup_v2';
  const CRON_HOOK = 'woocaplus_campaigns_daily';

  /** @var string */
  private $grants_table;
  /** @var string */
  private $customers_table;
  /** @var string */
  private $logs_table;

  public function __construct()
  {
    global $wpdb;
    $this->grants_table    = $wpdb->prefix . 'woocaplus_campaign_grants';
    $this->customers_table = $wpdb->prefix . 'woocaplus_loyalty_customers';
    $this->logs_table      = $wpdb->prefix . 'woocaplus_loyalty_logs';

    add_action('woocaplus_loyalty_auto_sync', [$this, 'sync_campaigns'], 25);
    add_action('woocaplus_customer_joined', [$this, 'on_customer_joined'], 10, 2);
    add_action('woocaplus_order_loyalty_processed', [$this, 'on_order_processed'], 10, 4);

    // 🆕 هوک‌های بیشتر برای Profile Completion
    add_action('woocommerce_customer_save_address', [$this, 'on_profile_maybe'], 25, 1);
    add_action('woocommerce_save_account_details', [$this, 'on_profile_maybe'], 25, 1);
    add_action('personal_options_update', [$this, 'on_profile_maybe'], 25, 1);
    add_action('edit_user_profile_update', [$this, 'on_profile_maybe'], 25, 1);

    add_action('init', [$this, 'capture_referral_code'], 5);
    add_action('init', [$this, 'clear_legacy_campaign_coupon_email_restrictions'], 20);
    add_action(self::CRON_HOOK, [$this, 'run_daily']);
    add_filter('woocaplus_order_earn_points', [$this, 'filter_earn_points'], 10, 3);
    // Campaign coupons are issued to one club member.  Do not use an email
    // restriction as that ownership proof: billing details can be changed at
    // checkout.  WooCommerce asks this filter before it applies the coupon,
    // including REST/AJAX cart recalculations.
    add_filter('woocommerce_coupon_is_valid_for_user', [$this, 'validate_campaign_coupon_owner'], 20, 3);
    add_action('woocommerce_cart_calculate_fees', [$this, 'apply_campaign_cart_discount'], 25);
    add_action('woocaplus_abandoned_carts_detected', [$this, 'on_abandoned_carts_detected'], 10, 1);

    if (!wp_next_scheduled(self::CRON_HOOK)) {
      wp_schedule_event(time() + HOUR_IN_SECONDS, 'daily', self::CRON_HOOK);
    }
  }

  public static function install_tables()
  {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $charset = $wpdb->get_charset_collate();
    $grants  = $wpdb->prefix . 'woocaplus_campaign_grants';

    dbDelta("CREATE TABLE {$grants} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            campaign_id VARCHAR(64) NOT NULL,
            campaign_kind VARCHAR(50) NOT NULL,
            customer_id BIGINT UNSIGNED NOT NULL,
            grant_key VARCHAR(191) NOT NULL,
            reward_type VARCHAR(50) NOT NULL DEFAULT '',
            reward_value VARCHAR(100) NOT NULL DEFAULT '',
            points INT NOT NULL DEFAULT 0,
            amount DECIMAL(18,2) NOT NULL DEFAULT 0,
            coupon_code VARCHAR(64) NULL,
            meta LONGTEXT NULL,
            created_at DATETIME NOT NULL,
            synced_at DATETIME NULL,
            PRIMARY KEY (id),
            UNIQUE KEY grant_key (grant_key),
            KEY customer_id (customer_id),
            KEY campaign_id (campaign_id),
            KEY campaign_kind (campaign_kind)
        ) {$charset};");
  }

    public function sync_campaigns()
  {
    if (empty(WoocaPlus_Loyalty_Settings::get_api_token())) {
      update_option('woocaplus_campaigns_sync_error', 'توکن اتصال ثبت نشده', false);
      return false;
    }

    $client = new WoocaPlus_Loyalty_API_Client();
    $payload = $client->get_active_campaigns();

    if (!is_array($payload)) {
      update_option('woocaplus_campaigns_sync_error', 'پاسخ نامعتبر از سرور کمپین', false);
      return false;
    }

    if (empty($payload['success'])) {
      $msg = isset($payload['message']) ? (string) $payload['message'] : 'دریافت کمپین ناموفق';
      if (!empty($payload['status'])) {
        $msg .= ' (HTTP ' . (int) $payload['status'] . ')';
      }
      update_option('woocaplus_campaigns_sync_error', $msg, false);
      return false;
    }

    $campaigns = isset($payload['campaigns']) && is_array($payload['campaigns'])
      ? $payload['campaigns']
      : [];

    update_option(self::OPTION_CAMPAIGNS, $campaigns, false);
    update_option(self::OPTION_LAST_SYNC, current_time('mysql'));
    delete_option('woocaplus_campaigns_sync_error');

    // Campaign definitions and reward events use the same authenticated channel.
    // A failed event upload stays queued locally and is retried on the next sync.
    $this->sync_grants();

    return true;
  }

  /** Upload locally executed reward grants in small, idempotent batches. */
  public function sync_grants()
  {
    global $wpdb;

    if (!$this->table_exists($this->grants_table) || empty(WoocaPlus_Loyalty_Settings::get_api_token())) {
      return false;
    }

    $rows = $wpdb->get_results(
      "SELECT id, campaign_id, campaign_kind, customer_id, grant_key, reward_type,
              reward_value, points, amount, coupon_code, created_at
       FROM {$this->grants_table}
       WHERE synced_at IS NULL
       ORDER BY id ASC
       LIMIT 100",
      ARRAY_A
    );
    if (!$rows) {
      return true;
    }

    $payload = array_map(function ($row) {
      return [
        'campaign_id'   => (string) $row['campaign_id'],
        'campaign_kind' => (string) $row['campaign_kind'],
        'customer_id'   => (string) $row['customer_id'],
        'grant_key'     => (string) $row['grant_key'],
        'reward_type'   => (string) $row['reward_type'],
        'reward_value'  => (string) $row['reward_value'],
        'points'        => (int) $row['points'],
        'amount'        => (float) $row['amount'],
        'coupon_code'   => $row['coupon_code'] ? (string) $row['coupon_code'] : null,
        'created_at'    => mysql_to_rfc3339((string) $row['created_at'], false),
      ];
    }, $rows);

    $result = (new WoocaPlus_Loyalty_API_Client())->sync_campaign_grants($payload);
    if (empty($result['success']) || empty($result['acceptedKeys']) || !is_array($result['acceptedKeys'])) {
      return false;
    }

    $accepted = array_values(array_filter(array_map('strval', $result['acceptedKeys'])));
    if (!$accepted) {
      return true;
    }
    $marks = implode(', ', array_fill(0, count($accepted), '%s'));
    $sql = "UPDATE {$this->grants_table} SET synced_at = %s WHERE synced_at IS NULL AND grant_key IN ({$marks})";
    $params = array_merge([current_time('mysql')], $accepted);
    $wpdb->query($wpdb->prepare($sql, $params));

    // Drain the queue without waiting for the next WP-Cron interval.
    return count($rows) < 100 ? true : $this->sync_grants();
  }

  /**
   * Read cached active campaigns (safe from outside without constructing hooks).
   *
   * @return array<int, array>
   */
  public static function get_cached_campaigns($kind = null)
  {
    $list = get_option(self::OPTION_CAMPAIGNS, []);
    if (!is_array($list)) {
      return [];
    }

    $now = time();
    $out = [];
    foreach ($list as $c) {
      if (!is_array($c) || empty($c['id'])) {
        continue;
      }
      if (($c['status'] ?? '') !== 'active') {
        continue;
      }
      $start = !empty($c['startAt']) ? strtotime((string) $c['startAt']) : 0;
      $end   = !empty($c['endAt']) ? strtotime((string) $c['endAt']) : PHP_INT_MAX;
      if ($start && $start > $now) {
        continue;
      }
      if ($end && $end < $now) {
        continue;
      }
      if ($kind !== null && ($c['kind'] ?? '') !== $kind) {
        continue;
      }
      $out[] = $c;
    }
    return $out;
  }

  /** @return array<int, array> */
  public function get_active_campaigns($kind = null)
  {
    return self::get_cached_campaigns($kind);
  }

    // ═══════════════════════════════════════════════════════════════
    // 📊 متدهای گزارش‌گیری برای پنل ادمین (مرحله ۱)
    // ═══════════════════════════════════════════════════════════════

  /**
   * دریافت نمای کلی از همه کمپین‌ها + آمار پاداش‌ها
   */
  public function get_campaigns_overview()
  {
    global $wpdb;

    $campaigns = $this->get_active_campaigns();
    $last_sync = get_option(self::OPTION_LAST_SYNC, '');
    $sync_error = get_option('woocaplus_campaigns_sync_error', '');

    $stats = [];
    $global_stats = [
      'total_grants' => 0,
      'total_points' => 0,
      'total_amount' => 0,
      'unique_customers' => 0,
    ];
    if ($this->table_exists($this->grants_table)) {
      $raw_stats = $wpdb->get_results(
        "SELECT 
                    campaign_id,
                    campaign_kind,
                    COUNT(*) as total_grants,
                    SUM(points) as total_points,
                    SUM(amount) as total_amount,
                    COUNT(DISTINCT customer_id) as unique_customers,
                    MAX(created_at) as last_grant_at
                FROM {$this->grants_table}
                GROUP BY campaign_id, campaign_kind"
      );

      foreach ($raw_stats as $row) {
        $stats[$row->campaign_id] = [
          'total_grants'     => (int) $row->total_grants,
          'total_points'     => (int) $row->total_points,
          'total_amount'     => (float) $row->total_amount,
          'unique_customers' => (int) $row->unique_customers,
          'last_grant_at'    => $row->last_grant_at,
        ];
      }

      $global_row = $wpdb->get_row(
        "SELECT COUNT(*) AS total_grants, COALESCE(SUM(points), 0) AS total_points,
                COALESCE(SUM(amount), 0) AS total_amount,
                COUNT(DISTINCT customer_id) AS unique_customers
         FROM {$this->grants_table}"
      );
      if ($global_row) {
        $global_stats = [
          'total_grants' => (int) $global_row->total_grants,
          'total_points' => (int) $global_row->total_points,
          'total_amount' => (float) $global_row->total_amount,
          'unique_customers' => (int) $global_row->unique_customers,
        ];
      }
    }

    $result = [];
    foreach ($campaigns as $campaign) {
      $id = $campaign['id'] ?? '';
      $campaign_stats = $stats[$id] ?? [
        'total_grants'     => 0,
        'total_points'     => 0,
        'total_amount'     => 0,
        'unique_customers' => 0,
        'last_grant_at'    => null,
      ];

      $result[] = [
        'id'                => $id,
        'title'             => $campaign['title'] ?? '',
        'kind'              => $campaign['kind'] ?? '',
        'kind_label'        => $this->get_kind_label($campaign['kind'] ?? ''),
        'status'            => $campaign['status'] ?? 'active',
        'start_at'          => $campaign['startAt'] ?? null,
        'end_at'            => $campaign['endAt'] ?? null,
        'reward_type'       => $campaign['form']['rewardType'] ?? '',
        'reward_amount'     => $campaign['form']['rewardAmount'] ?? '',
        'total_grants'      => $campaign_stats['total_grants'],
        'total_points'      => $campaign_stats['total_points'],
        'total_amount'      => $campaign_stats['total_amount'],
        'unique_customers'  => $campaign_stats['unique_customers'],
        'last_grant_at'     => $campaign_stats['last_grant_at'],
      ];
    }

    return [
      'success'      => true,
      'campaigns'    => $result,
      'total_count'  => count($result),
      'last_sync'    => $last_sync,
      'sync_error'   => $sync_error,
      'global_stats' => $global_stats,
      'synced_at'    => $last_sync ? date('Y-m-d H:i:s', strtotime($last_sync)) : null,
    ];
  }

  /**
   * دریافت لیست پاداش‌های یک کمپین خاص
   */
  public function get_campaign_grants($campaign_id, $limit = 50)
  {
    global $wpdb;

    $campaign_id = sanitize_text_field($campaign_id);
    $limit = min(max((int) $limit, 1), 200);

    if (!$this->table_exists($this->grants_table)) {
      return ['success' => true, 'grants' => [], 'total' => 0];
    }

    $grants = $wpdb->get_results($wpdb->prepare(
      "SELECT 
                g.id,
                g.campaign_id,
                g.campaign_kind,
                g.customer_id,
                g.grant_key,
                g.reward_type,
                g.reward_value,
                g.points,
                g.amount,
                g.coupon_code,
                g.meta,
                g.created_at,
                c.phone,
                c.email,
                c.full_name,
                c.member_code
            FROM {$this->grants_table} g
            LEFT JOIN {$this->customers_table} c ON c.id = g.customer_id
            WHERE g.campaign_id = %s
            ORDER BY g.created_at DESC
            LIMIT %d",
      $campaign_id,
      $limit
    ));

    $result = [];
    foreach ($grants as $row) {
      $meta = [];
      if (!empty($row->meta)) {
        $decoded = json_decode($row->meta, true);
        if (is_array($decoded)) {
          $meta = $decoded;
        }
      }

      $result[] = [
        'id'            => (int) $row->id,
        'customer_id'   => (int) $row->customer_id,
        'customer_phone' => $row->phone ?? '',
        'customer_email' => $row->email ?? '',
        'customer_name' => $row->full_name ?? '',
        'member_code'   => $row->member_code ?? '',
        'reward_type'   => $row->reward_type,
        'reward_value'  => $row->reward_value,
        'points'        => (int) $row->points,
        'amount'        => (float) $row->amount,
        'coupon_code'   => $row->coupon_code ?? '',
        'trigger'       => $meta['trigger'] ?? '',
        'created_at'    => $row->created_at,
      ];
    }

    $total = (int) $wpdb->get_var($wpdb->prepare(
      "SELECT COUNT(*) FROM {$this->grants_table} WHERE campaign_id = %s",
      $campaign_id
    ));

    return [
      'success' => true,
      'grants'  => $result,
      'total'   => $total,
    ];
  }

  /**
   * دریافت همه پاداش‌های همه کمپین‌ها (برای صفحه اصلی)
   */
  public function get_all_recent_grants($limit = 30)
  {
    global $wpdb;

    $limit = min(max((int) $limit, 1), 100);

    if (!$this->table_exists($this->grants_table)) {
      return ['success' => true, 'grants' => []];
    }

    $grants = $wpdb->get_results($wpdb->prepare(
      "SELECT 
                g.id,
                g.campaign_id,
                g.campaign_kind,
                g.customer_id,
                g.reward_type,
                g.reward_value,
                g.points,
                g.amount,
                g.coupon_code,
                g.meta,
                g.created_at,
                c.phone,
                c.full_name
            FROM {$this->grants_table} g
            LEFT JOIN {$this->customers_table} c ON c.id = g.customer_id
            ORDER BY g.created_at DESC
            LIMIT %d",
      $limit
    ));

    $campaigns = $this->get_active_campaigns();
    $campaign_map = [];
    foreach ($campaigns as $c) {
      $campaign_map[$c['id']] = $c['title'] ?? '';
    }

    $result = [];
    foreach ($grants as $row) {
      $meta = [];
      if (!empty($row->meta)) {
        $decoded = json_decode($row->meta, true);
        if (is_array($decoded)) {
          $meta = $decoded;
        }
      }

      $result[] = [
        'id'              => (int) $row->id,
        'campaign_id'     => $row->campaign_id,
        'campaign_title'  => $campaign_map[$row->campaign_id] ?? 'کمپین ' . $row->campaign_kind,
        'campaign_kind'   => $row->campaign_kind,
        'kind_label'      => $this->get_kind_label($row->campaign_kind),
        'customer_name'   => $row->full_name ?? '',
        'customer_phone'  => $row->phone ?? '',
        'reward_type'     => $row->reward_type,
        'points'          => (int) $row->points,
        'amount'          => (float) $row->amount,
        'coupon_code'     => $row->coupon_code ?? '',
        'trigger'         => $meta['trigger'] ?? '',
        'created_at'      => $row->created_at,
      ];
    }

    return [
      'success' => true,
      'grants'  => $result,
    ];
  }

  /**
   * برچسب فارسی برای نوع کمپین
   */
  private function get_kind_label($kind)
  {
    $labels = [
      'welcome'            => 'خوش‌آمدگویی',
      'birthday'           => 'تولد',
      'winback'            => 'بازگشت مشتری',
      'abandoned_cart'     => 'سبد رهاشده',
      'referral'           => 'دعوت دوستان',
      'profile_completion' => 'تکمیل پروفایل',
    ];
    return $labels[$kind] ?? $kind;
  }

  /**
   * برچسب فارسی برای نوع پاداش
   */
  public function get_reward_type_label($type)
  {
    $labels = [
      'fixed_points'      => 'امتیاز ثابت',
      'bonus_points'      => 'امتیاز جایزه',
      'percent_discount'  => 'تخفیف درصدی',
      'exclusive_percent' => 'تخفیف درصدی ویژه',
      'fixed_discount_code' => 'کد تخفیف ثابت',
      'wallet_credit'     => 'اعتبار کیف پول',
      'double_points'     => 'امتیاز دوبل',
    ];
    return $labels[$type] ?? $type;
  }

  /**
   * بررسی وجود جدول
   */
  private function table_exists($table)
  {
    global $wpdb;
    return $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $table)) === $table;
  }

  // ═══════════════════════════════════════════════════════════════
  // 🎯 هوک‌ها و پردازش‌های کمپین
  // ═══════════════════════════════════════════════════════════════

  public function on_customer_joined($customer_id, $customer)
  {
    $customer_id = (int) $customer_id;
    if ($customer_id <= 0) {
      return;
    }

    // 🆕 تلاش برای سینک تاریخ تولد از user_meta به جدول مشتریان
    $this->sync_customer_birthday_from_meta($customer);

    // Always refresh campaigns before granting — avoids missing welcome when cron is late.
    $this->sync_campaigns();

    $welcome = $this->get_active_campaigns('welcome');

    update_option('woocaplus_campaigns_last_join_debug', [
      'at'           => current_time('mysql'),
      'customer_id'  => $customer_id,
      'welcome_count' => count($welcome),
      'campaign_ids' => array_map(function ($c) {
        return $c['id'] ?? '';
      }, $welcome),
    ], false);

    foreach ($welcome as $campaign) {
      $this->grant_campaign_reward($campaign, $customer_id, 'welcome', [
        'trigger' => 'join',
      ]);
    }

    // Referral: reward referrer/referee if cookie present
    $ref = isset($_COOKIE['woocaplus_ref']) ? sanitize_text_field(wp_unslash($_COOKIE['woocaplus_ref'])) : '';
    if ($ref) {
      $this->handle_referral_on_join($customer_id, $ref);
    }
  }

  /**
   * 🆕 سینک تاریخ تولد از user_meta به جدول مشتریان
   * این متد هنگام عضویت یا به‌روزرسانی پروفایل صدا زده می‌شود
   */
  private function sync_customer_birthday_from_meta($customer)
  {
    if (!$customer) {
      return;
    }

    $wp_user_id = (int) ($customer->wp_user_id ?? 0);
    if ($wp_user_id <= 0) {
      return;
    }

    // خواندن تاریخ تولد از meta های مختلف
    $dob = get_user_meta($wp_user_id, '_woocaplus_birthday', true);
    if (!$dob) {
      $dob = get_user_meta($wp_user_id, 'billing_birthdate', true);
    }
    if (!$dob) {
      $dob = get_user_meta($wp_user_id, 'birthday', true);
    }
    if (!$dob) {
      $dob = get_user_meta($wp_user_id, 'date_of_birth', true);
    }

    // فعلاً فقط لاگ می‌کنیم - در مرحله بعد ستون date_of_birth به جدول اضافه می‌شود
    if ($dob) {
      update_option('woocaplus_last_birthday_sync_' . $wp_user_id, [
        'dob' => $dob,
        'at'  => current_time('mysql'),
      ], false);
    }
  }

  public function on_order_processed($order_id, $customer_id, $earned_points, $order = null)
  {
    $customer_id = (int) $customer_id;
    $order_id    = (int) $order_id;
    if ($customer_id <= 0) {
      return;
    }

    if (!$order && function_exists('wc_get_order')) {
      $order = wc_get_order($order_id);
    }

    // Clear one-shot campaign cart discounts after a completed order
    delete_option('woocaplus_campaign_discount_' . $customer_id);

    // Abandoned cart completion bonus
    foreach ($this->get_active_campaigns('abandoned_cart') as $campaign) {
      if ($this->consume_pending_abandoned($customer_id, $order)) {
        $this->grant_campaign_reward($campaign, $customer_id, 'abandoned:' . $order_id, [
          'trigger'  => 'abandoned_complete',
          'order_id' => $order_id,
        ]);
      }
    }

    // Referral after first purchase
    foreach ($this->get_active_campaigns('referral') as $campaign) {
      $form = $this->campaign_form($campaign);
      $condition = (string) ($form['referrerGrantCondition'] ?? 'after_first_purchase');
      if ($condition !== 'after_first_purchase') {
        continue;
      }
      $this->maybe_grant_referral_after_purchase($campaign, $customer_id, $order);
    }
  }

  public function on_profile_maybe($user_id)
  {
    $user_id = (int) $user_id;
    if ($user_id <= 0) {
      return;
    }

    // 🆕 سینک تاریخ تولد هنگام آپدیت پروفایل
    $customer = $this->get_customer_by_wp_user($user_id);
    if ($customer) {
      $this->sync_customer_birthday_from_meta($customer);
    }

    if (!$customer) {
      return;
    }

    foreach ($this->get_active_campaigns('profile_completion') as $campaign) {
      if (!$this->profile_fields_complete($user_id, $this->campaign_form($campaign))) {
        continue;
      }
      $this->grant_campaign_reward($campaign, (int) $customer->id, 'profile', [
        'trigger' => 'profile_complete',
        'wp_user' => $user_id,
      ]);
    }
  }

  public function capture_referral_code()
  {
    if (empty($_GET['wcp_ref'])) {
      return;
    }
    $code = sanitize_text_field(wp_unslash($_GET['wcp_ref']));
    if ($code === '') {
      return;
    }

    $days = 30;
    foreach ($this->get_active_campaigns('referral') as $campaign) {
      $form = $this->campaign_form($campaign);
      if (empty($form['linkValidityUnlimited'])) {
        $days = max(1, (int) ($form['linkValidityDays'] ?? 30));
      }
      break;
    }

    setcookie('woocaplus_ref', $code, time() + ($days * DAY_IN_SECONDS), COOKIEPATH ?: '/', COOKIE_DOMAIN, is_ssl(), true);
    $_COOKIE['woocaplus_ref'] = $code;
  }

  public function run_daily()
  {
    $this->sync_campaigns();
    $this->process_birthday_campaigns();
    $this->process_winback_campaigns();
  }

  public function filter_earn_points($points, $order, $customer)
  {
    $points = (int) $points;
    if ($points <= 0 || !$customer) {
      return $points;
    }

    foreach ($this->get_active_campaigns('birthday') as $campaign) {
      $form = $this->campaign_form($campaign);
      if (($form['rewardType'] ?? '') !== 'double_points') {
        continue;
      }
      if (!$this->is_customer_in_birthday_window($customer, $form)) {
        continue;
      }
      $mult = max(1, (float) ($form['rewardAmount'] ?? 2));
      return (int) round($points * $mult);
    }

    return $points;
  }

  public function apply_campaign_cart_discount($cart)
  {
    if (is_admin() && !defined('DOING_AJAX')) {
      return;
    }
    if (!$cart || !function_exists('WC') || !WC()->session) {
      return;
    }

    $customer = $this->resolve_current_customer();
    if (!$customer) {
      return;
    }

    // Retroactive welcome if member joined but campaign synced later
    $this->maybe_backfill_welcome((int) $customer->id);

    $pending = $this->get_pending_percent_discount((int) $customer->id);
    if (!$pending) {
      return;
    }

    $percent = (float) ($pending['percent'] ?? 0);
    if ($percent <= 0) {
      return;
    }

    // A reward is never an implicit discount.  A campaign must explicitly
    // opt in to automatic application when it creates the pending reward.
    if (!self::should_auto_apply_pending_coupon($pending)) {
      return;
    }

    $coupon_code = !empty($pending['coupon']) ? (string) $pending['coupon'] : '';

    if ($coupon_code && function_exists('WC') && WC()->cart) {
      $applied = WC()->cart->get_applied_coupons();
      if (!in_array(strtolower($coupon_code), array_map('strtolower', $applied), true)) {
        WC()->cart->apply_coupon($coupon_code);
      }
      return; // coupon handles discount — avoid double fee
    }

    $base = (float) $cart->get_subtotal();
    $discount = min($base, round($base * ($percent / 100), 2));
    if ($discount <= 0) {
      return;
    }

    $label = !empty($pending['title'])
      ? 'تخفیف کمپین: ' . $pending['title']
      : 'تخفیف کمپین باشگاه';

    $cart->add_fee($label, -1 * $discount, false);
  }

  /**
   * If welcome campaign exists and this member never received it, grant now.
   */
  private function maybe_backfill_welcome($customer_id)
  {
    $customer_id = (int) $customer_id;
    if ($customer_id <= 0) {
      return;
    }

    if (!$this->get_active_campaigns('welcome')) {
      $this->sync_campaigns();
    }

    foreach ($this->get_active_campaigns('welcome') as $campaign) {
      $this->grant_campaign_reward($campaign, $customer_id, 'welcome', [
        'trigger' => 'backfill',
      ]);
    }
  }

  public function on_abandoned_carts_detected($carts)
  {
    if (!is_array($carts) || !$this->get_active_campaigns('abandoned_cart')) {
      return;
    }

    $pending = get_option(self::OPTION_PENDING_ABANDONED, []);
    if (!is_array($pending)) {
      $pending = [];
    }

    $validity = 48 * HOUR_IN_SECONDS;
    foreach ($this->get_active_campaigns('abandoned_cart') as $campaign) {
      $form = $this->campaign_form($campaign);
      $hours = max(1, (int) ($form['messageValidityHours'] ?? 48));
      $validity = $hours * HOUR_IN_SECONDS;
      break;
    }

    $now = time();

    foreach ($carts as $cart) {
      $key = (string) ($cart['wpCartKey'] ?? '');
      if ($key === '') {
        continue;
      }

      // session_key for logged-in users is often user id
      $customer_id = 0;
      if (ctype_digit($key)) {
        $row = $this->get_customer_by_wp_user((int) $key);
        if ($row) {
          $customer_id = (int) $row->id;
        }
      }

      $pending[$key] = [
        'customer_id' => $customer_id,
        'expires'     => $now + $validity,
        'marked_at'   => $now,
      ];
    }

    // prune
    foreach ($pending as $k => $row) {
      if (empty($row['expires']) || (int) $row['expires'] < $now) {
        unset($pending[$k]);
      }
    }

    update_option(self::OPTION_PENDING_ABANDONED, $pending, false);
  }

  // ─── Internals ───────────────────────────────────────────────

  private function campaign_form($campaign)
  {
    $form = $campaign['form'] ?? [];
    return is_array($form) ? $form : [];
  }

  private function grant_campaign_reward($campaign, $customer_id, $suffix, $context = [])
  {
    $customer_id = (int) $customer_id;
    $campaign_id = (string) ($campaign['id'] ?? '');
    $kind        = (string) ($campaign['kind'] ?? '');

    if ($customer_id <= 0 || $campaign_id === '') {
      return false;
    }

    $form = $this->campaign_form($campaign);
    $usage = (string) ($form['usageLimit'] ?? 'once_per_user');
    $grant_key = $this->build_grant_key($campaign_id, $customer_id, $usage, $suffix, $form);

    if ($this->grant_exists($grant_key)) {
      return false;
    }

    $reward_type = (string) ($form['rewardType'] ?? '');
    $reward_amount = (string) ($form['rewardAmount'] ?? '0');

    // Referral uses separate fields — handled elsewhere
    if ($kind === 'referral') {
      return false;
    }

    $points = 0;
    $amount = 0.0;
    $coupon = null;
    $extra  = [];

    switch ($reward_type) {
      case 'fixed_points':
      case 'bonus_points':
        $points = max(0, (int) $reward_amount);
        if ($points > 0) {
          $this->credit_points($customer_id, $points, 'پاداش کمپین: ' . ($campaign['title'] ?? $kind));
        }
        break;

      case 'percent_discount':
      case 'exclusive_percent':
        $percent = max(0, (float) $reward_amount);
        if ($percent > 0) {
          $coupon = $this->create_percent_coupon($campaign, $customer_id, $percent, $form);
          $this->store_pending_percent($customer_id, $campaign, $percent, $coupon, $form);
          $extra['percent'] = $percent;
          if ($coupon) {
            update_option('woocaplus_last_coupon_' . $customer_id, [
              'code'    => $coupon,
              'percent' => $percent,
              'title'   => $campaign['title'] ?? '',
              'at'      => current_time('mysql'),
            ], false);
          }
        }
        break;

      case 'fixed_discount_code':
        $fixed = max(0, (float) $reward_amount);
        if ($fixed > 0) {
          $coupon = $this->create_fixed_coupon($campaign, $customer_id, $fixed, $form);
          $amount = $fixed;
        }
        break;

      case 'wallet_credit':
        $amount = max(0, (float) $reward_amount);
        if ($amount > 0) {
          $this->credit_wallet($customer_id, $amount, 'اعتبار کمپین: ' . ($campaign['title'] ?? $kind));
        }
        break;

      case 'double_points':
        // Applied at earn-time via filter; record eligibility grant once/year
        $extra['multiplier'] = max(1, (float) $reward_amount);
        break;

      default:
        // Unknown reward — still record grant attempt only if we can map something
        if (is_numeric($reward_amount) && (float) $reward_amount > 0 && strpos($reward_type, 'point') !== false) {
          $points = (int) $reward_amount;
          $this->credit_points($customer_id, $points, 'پاداش کمپین: ' . ($campaign['title'] ?? $kind));
        }
        break;
    }

    $this->insert_grant([
      'campaign_id'    => $campaign_id,
      'campaign_kind'  => $kind,
      'customer_id'   => $customer_id,
      'grant_key'      => $grant_key,
      'reward_type'    => $reward_type,
      'reward_value'   => $reward_amount,
      'points'         => $points,
      'amount'         => $amount,
      'coupon_code'    => $coupon,
      'meta'           => wp_json_encode(array_merge($context, $extra)),
    ]);

    return true;
  }

  private function build_grant_key($campaign_id, $customer_id, $usage, $suffix, $form)
  {
    $base = $campaign_id . ':' . $customer_id;

    switch ($usage) {
      case 'once_per_year':
        return $base . ':y' . gmdate('Y');
      case 'once_per_period':
        $days = max(1, (int) ($form['usagePeriodDays'] ?? 90));
        $bucket = (int) floor(time() / ($days * DAY_IN_SECONDS));
        return $base . ':p' . $bucket;
      case 'per_abandonment':
        return $base . ':' . sanitize_key((string) $suffix);
      case 'once_per_user':
      default:
        return $base . ':once';
    }
  }

  private function grant_exists($grant_key)
  {
    global $wpdb;
    $id = $wpdb->get_var($wpdb->prepare(
      "SELECT id FROM {$this->grants_table} WHERE grant_key = %s LIMIT 1",
      $grant_key
    ));
    return !empty($id);
  }

  private function insert_grant($row)
  {
    global $wpdb;
    $wpdb->insert(
      $this->grants_table,
      [
        'campaign_id'   => substr((string) $row['campaign_id'], 0, 64),
        'campaign_kind' => substr((string) $row['campaign_kind'], 0, 50),
        'customer_id'   => (int) $row['customer_id'],
        'grant_key'     => substr((string) $row['grant_key'], 0, 191),
        'reward_type'   => substr((string) $row['reward_type'], 0, 50),
        'reward_value'  => substr((string) $row['reward_value'], 0, 100),
        'points'        => (int) $row['points'],
        'amount'        => (float) $row['amount'],
        'coupon_code'   => $row['coupon_code'] ? substr((string) $row['coupon_code'], 0, 64) : null,
        'meta'          => $row['meta'] ?? null,
        'created_at'    => current_time('mysql'),
      ],
      ['%s', '%s', '%d', '%s', '%s', '%s', '%d', '%f', '%s', '%s', '%s']
    );
  }

  private function credit_points($customer_id, $points, $description)
  {
    global $wpdb;
    $points = (int) $points;
    if ($points <= 0) {
      return;
    }

    $wpdb->query($wpdb->prepare(
      "UPDATE {$this->customers_table}
            SET total_points = total_points + %d,
                usable_points = usable_points + %d,
                local_dirty = 1,
                updated_at = %s
            WHERE id = %d",
      $points,
      $points,
      current_time('mysql'),
      $customer_id
    ));

    $wpdb->insert(
      $this->logs_table,
      [
        'customer_id' => $customer_id,
        'order_id'    => 0,
        'type'        => 'campaign_credit',
        'points'      => $points,
        'amount'      => 0,
        'description' => sanitize_textarea_field($description),
        'local_dirty' => 1,
        'created_at'  => current_time('mysql'),
      ],
      ['%d', '%d', '%s', '%d', '%f', '%s', '%d', '%s']
    );
  }

  private function credit_wallet($customer_id, $amount, $description)
  {
    global $wpdb;
    $amount = (float) $amount;
    if ($amount <= 0) {
      return;
    }

    $wpdb->query($wpdb->prepare(
      "UPDATE {$this->customers_table}
            SET cashback_balance = cashback_balance + %f,
                local_dirty = 1,
                updated_at = %s
            WHERE id = %d",
      $amount,
      current_time('mysql'),
      $customer_id
    ));

    $wpdb->insert(
      $this->logs_table,
      [
        'customer_id' => $customer_id,
        'order_id'    => 0,
        'type'        => 'campaign_wallet',
        'points'      => 0,
        'amount'      => $amount,
        'description' => sanitize_textarea_field($description),
        'local_dirty' => 1,
        'created_at'  => current_time('mysql'),
      ],
      ['%d', '%d', '%s', '%d', '%f', '%s', '%d', '%s']
    );
  }

  /**
   * 🆕 اصلاح شده: اگر ایمیل نباشد، کوپن با restriction کاربر ساخته می‌شود
   */
  private function create_percent_coupon($campaign, $customer_id, $percent, $form)
  {
    if (!class_exists('WC_Coupon')) {
      return null;
    }

    $customer = $this->get_customer_by_id($customer_id);
    $code = 'WCP' . strtoupper(substr(md5($campaign['id'] . ':' . $customer_id . ':' . time()), 0, 8));
    $days = max(1, (int) ($form['validityDays'] ?? 7));

    $coupon = new WC_Coupon();
    $coupon->set_code($code);
    $coupon->set_discount_type('percent');
    $coupon->set_amount($percent);
    $coupon->set_individual_use(true);
    $coupon->set_usage_limit(1);
    $coupon->set_usage_limit_per_user(1);
    $coupon->set_date_expires(time() + ($days * DAY_IN_SECONDS));
    $this->apply_coupon_cart_constraints($coupon, $form);

    // The member id is checked by validate_campaign_coupon_owner().  Email is
    // intentionally not used as an ownership boundary because it is mutable.
    $coupon->set_email_restrictions([]);

    if (!$coupon->get_description()) {
      $coupon->set_description('کمپین ووکاپلاس: ' . ($campaign['title'] ?? ''));
    }

    $coupon->update_meta_data('_woocaplus_campaign_id', $campaign['id']);
    $coupon->update_meta_data('_woocaplus_customer_id', $customer_id);
    $coupon->save();

    return $code;
  }

  /**
   * 🆕 اصلاح شده: اگر ایمیل نباشد، کوپن با restriction کاربر ساخته می‌شود
   */
  private function create_fixed_coupon($campaign, $customer_id, $amount, $form)
  {
    if (!class_exists('WC_Coupon')) {
      return null;
    }

    $customer = $this->get_customer_by_id($customer_id);
    $code = 'WCF' . strtoupper(substr(md5($campaign['id'] . ':' . $customer_id . ':' . time()), 0, 8));
    $before = max(0, (int) ($form['validityBeforeDays'] ?? 0));
    $after  = max(0, (int) ($form['validityAfterDays'] ?? 3));
    $days   = max(1, $before + $after + (int) ($form['validityDays'] ?? 0));

    $coupon = new WC_Coupon();
    $coupon->set_code($code);
    $coupon->set_discount_type('fixed_cart');
    $coupon->set_amount($amount);
    $coupon->set_individual_use(true);
    $coupon->set_usage_limit(1);
    $coupon->set_usage_limit_per_user(1);
    $coupon->set_date_expires(time() + ($days * DAY_IN_SECONDS));
    $this->apply_coupon_cart_constraints($coupon, $form);

    $coupon->set_email_restrictions([]);

    if (!$coupon->get_description()) {
      $coupon->set_description('کمپین ووکاپلاس: ' . ($campaign['title'] ?? ''));
    }

    $coupon->update_meta_data('_woocaplus_campaign_id', $campaign['id']);
    $coupon->update_meta_data('_woocaplus_customer_id', $customer_id);
    $coupon->save();

    return $code;
  }

  private function store_pending_percent($customer_id, $campaign, $percent, $coupon_code, $form = [])
  {
    $key = 'woocaplus_campaign_discount_' . (int) $customer_id;
    $list = get_option($key, []);
    if (!is_array($list)) {
      $list = [];
    }

    $days = max(1, (int) ($form['validityDays'] ?? 7));

    $list[] = [
      'campaign_id' => $campaign['id'],
      'title'       => $campaign['title'] ?? '',
      'percent'     => (float) $percent,
      'coupon'      => $coupon_code,
      // Default-deny automatic use.  Older pending records have no key and
      // therefore remain manual coupons rather than silently changing carts.
      'auto_apply'  => !empty($form['autoApplyCoupon']),
      'created_at'  => time(),
      'expires_at'  => time() + ($days * DAY_IN_SECONDS),
    ];

    update_option($key, $list, false);
  }

  private function get_pending_percent_discount($customer_id)
  {
    $key = 'woocaplus_campaign_discount_' . (int) $customer_id;
    $list = get_option($key, []);
    if (!is_array($list) || empty($list)) {
      return null;
    }

    $now = time();
    $best = null;
    $kept = [];

    foreach ($list as $row) {
      if (!empty($row['expires_at']) && (int) $row['expires_at'] < $now) {
        continue;
      }
      $kept[] = $row;
      if (!$best || (float) ($row['percent'] ?? 0) > (float) ($best['percent'] ?? 0)) {
        $best = $row;
      }
    }

    update_option($key, $kept, false);
    return $best;
  }

  /** Legacy and malformed pending records must never auto-apply a coupon. */
  public static function should_auto_apply_pending_coupon($pending)
  {
    return is_array($pending) && !empty($pending['auto_apply']) && !empty($pending['coupon']);
  }

  private function process_birthday_campaigns()
  {
    $campaigns = $this->get_active_campaigns('birthday');
    if (!$campaigns) {
      return;
    }

    global $wpdb;
    $customers = $wpdb->get_results(
      "SELECT * FROM {$this->customers_table}
            WHERE is_member = 1 AND is_deleted = 0 AND status = 'active'
            LIMIT 2000"
    );

    if (!$customers) {
      return;
    }

    foreach ($customers as $customer) {
      foreach ($campaigns as $campaign) {
        $form = $this->campaign_form($campaign);
        if (!$this->is_customer_in_birthday_window($customer, $form)) {
          continue;
        }

        if (($form['rewardType'] ?? '') === 'fixed_discount_code') {
          $this->grant_campaign_reward($campaign, (int) $customer->id, 'birthday', [
            'trigger' => 'birthday_window',
          ]);
        } elseif (($form['rewardType'] ?? '') === 'double_points') {
          // Record yearly eligibility so reporting knows; multiplier applied on earn
          $this->grant_campaign_reward($campaign, (int) $customer->id, 'birthday', [
            'trigger' => 'birthday_window',
          ]);
        }
      }
    }
  }

  private function process_winback_campaigns()
  {
    $campaigns = $this->get_active_campaigns('winback');
    if (!$campaigns) {
      return;
    }

    global $wpdb;

    foreach ($campaigns as $campaign) {
      $form = $this->campaign_form($campaign);
      $inactive_days = max(1, (int) ($form['inactiveDays'] ?? 60));
      $cutoff = gmdate('Y-m-d H:i:s', time() - ($inactive_days * DAY_IN_SECONDS));

      $customers = $wpdb->get_results($wpdb->prepare(
        "SELECT * FROM {$this->customers_table}
                WHERE is_member = 1 AND is_deleted = 0 AND status = 'active'
                AND (
                    (loyalty_last_order_at IS NOT NULL AND loyalty_last_order_at < %s)
                    OR (loyalty_last_order_at IS NULL AND joined_at IS NOT NULL AND joined_at < %s)
                )
                LIMIT 500",
        $cutoff,
        $cutoff
      ));

      foreach ($customers ?: [] as $customer) {
        $this->grant_campaign_reward($campaign, (int) $customer->id, 'winback', [
          'trigger' => 'inactive',
          'days'    => $inactive_days,
        ]);
      }
    }
  }

  private function is_customer_in_birthday_window($customer, $form)
  {
    $dob = $this->resolve_birthday($customer);
    if (!$dob) {
      return false;
    }

    $before = max(0, (int) ($form['validityBeforeDays'] ?? 3));
    $after  = max(0, (int) ($form['validityAfterDays'] ?? 3));

    $month = (int) date('n', $dob);
    $day   = (int) date('j', $dob);
    $year  = (int) date('Y');

    $this_year = strtotime(sprintf('%04d-%02d-%02d', $year, $month, min($day, 28)));
    if (!$this_year) {
      return false;
    }

    // Prefer real day when valid
    $candidate = strtotime(sprintf('%04d-%02d-%02d', $year, $month, $day));
    if ($candidate) {
      $this_year = $candidate;
    }

    $start = $this_year - ($before * DAY_IN_SECONDS);
    $end   = $this_year + ($after * DAY_IN_SECONDS);
    $now   = time();

    return $now >= $start && $now <= $end;
  }

  private function resolve_birthday($customer)
  {
    $wp_user_id = (int) ($customer->wp_user_id ?? 0);
    $candidates = [];

    if ($wp_user_id > 0) {
      $candidates[] = get_user_meta($wp_user_id, '_woocaplus_birthday', true);
      $candidates[] = get_user_meta($wp_user_id, 'billing_birthdate', true);
      $candidates[] = get_user_meta($wp_user_id, 'birthday', true);
      $candidates[] = get_user_meta($wp_user_id, 'date_of_birth', true);
    }

    foreach ($candidates as $raw) {
      if (!$raw) {
        continue;
      }
      $ts = strtotime((string) $raw);
      if ($ts) {
        return $ts;
      }
    }

    return null;
  }

  private function profile_fields_complete($user_id, $form)
  {
    $fields = $form['profileFields'] ?? [];
    if (!is_array($fields)) {
      return false;
    }

    if (!empty($fields['phone'])) {
      $phone = get_user_meta($user_id, 'billing_phone', true);
      if (!$phone) {
        return false;
      }
    }

    if (!empty($fields['address'])) {
      $city = get_user_meta($user_id, 'billing_city', true);
      $addr = get_user_meta($user_id, 'billing_address_1', true);
      if (!$city || !$addr) {
        return false;
      }
    }

    if (!empty($fields['birthday'])) {
      $dob = get_user_meta($user_id, '_woocaplus_birthday', true)
        ?: get_user_meta($user_id, 'billing_birthdate', true)
        ?: get_user_meta($user_id, 'birthday', true);
      if (!$dob) {
        return false;
      }
    }

    return true;
  }

  private function handle_referral_on_join($customer_id, $ref_code)
  {
    $referrer = $this->get_customer_by_member_code($ref_code);
    if (!$referrer || (int) $referrer->id === (int) $customer_id) {
      return;
    }

    // Referral attribution belongs to the WordPress loyalty customer and is
    // immutable after the first valid referral is recorded.
    global $wpdb;
    $existing_referrer_id = (int) $wpdb->get_var($wpdb->prepare(
      "SELECT referred_by_customer_id FROM {$this->customers_table} WHERE id = %d",
      (int) $customer_id
    ));
    if ($existing_referrer_id > 0) {
      return;
    }

    $wpdb->update(
      $this->customers_table,
      [
        'referred_by_customer_id' => (int) $referrer->id,
        'referral_captured_at' => current_time('mysql'),
        'local_dirty' => 1,
        'updated_at' => current_time('mysql'),
      ],
      ['id' => (int) $customer_id],
      ['%d', '%s', '%d', '%s'],
      ['%d']
    );
    delete_option('woocaplus_ref_of_' . (int) $customer_id);
    setcookie('woocaplus_ref', '', time() - HOUR_IN_SECONDS, COOKIEPATH ?: '/', COOKIE_DOMAIN, is_ssl(), true);
    unset($_COOKIE['woocaplus_ref']);

    foreach ($this->get_active_campaigns('referral') as $campaign) {
      $form = $this->campaign_form($campaign);

      $condition = (string) ($form['referrerGrantCondition'] ?? 'after_first_purchase');

      // Referee reward can be immediate wallet/code
      $this->grant_referral_side($campaign, (int) $customer_id, 'referee', $form);

      if ($condition === 'after_register') {
        if (!$this->can_referrer_receive_more($campaign, (int) $referrer->id, $form)) {
          continue;
        }
        $this->grant_referral_side($campaign, (int) $referrer->id, 'referrer', $form, (int) $customer_id);
      }
    }
  }

  private function maybe_grant_referral_after_purchase($campaign, $customer_id, $order)
  {
    global $wpdb;
    $referrer_id = (int) $wpdb->get_var($wpdb->prepare(
      "SELECT referred_by_customer_id FROM {$this->customers_table} WHERE id = %d",
      (int) $customer_id
    ));
    if ($referrer_id <= 0) {
      return;
    }

    $form = $this->campaign_form($campaign);
    $min_purchase = (float) ($form['minPurchaseAmount'] ?? 0);
    if ($order && $min_purchase > 0 && (float) $order->get_total() < $min_purchase) {
      return;
    }

    // Only first completed order for invitee
    global $wpdb;
    $prior = (int) $wpdb->get_var($wpdb->prepare(
      "SELECT COUNT(*) FROM {$this->logs_table}
            WHERE customer_id = %d AND type = 'credit' AND order_id > 0 AND order_id <> %d",
      $customer_id,
      $order ? (int) $order->get_id() : 0
    ));

    if ($prior > 0) {
      return;
    }

    if (!$this->can_referrer_receive_more($campaign, $referrer_id, $form)) {
      return;
    }

    $this->grant_referral_side($campaign, $referrer_id, 'referrer', $form, $customer_id);
  }

  private function can_referrer_receive_more($campaign, $referrer_id, $form)
  {
    if (!empty($form['maxInvitesUnlimited'])) {
      return true;
    }

    $max = max(0, (int) ($form['maxInvites'] ?? 0));
    if ($max <= 0) {
      return true;
    }

    global $wpdb;
    $count = (int) $wpdb->get_var($wpdb->prepare(
      "SELECT COUNT(*) FROM {$this->grants_table}
            WHERE campaign_id = %s AND customer_id = %d AND campaign_kind = 'referral'
            AND grant_key LIKE %s",
      (string) $campaign['id'],
      $referrer_id,
      $wpdb->esc_like((string) $campaign['id'] . ':' . $referrer_id . ':referrer:') . '%'
    ));

    return $count < $max;
  }

  private function grant_referral_side($campaign, $customer_id, $side, $form, $related_id = 0)
  {
    $campaign_id = (string) ($campaign['id'] ?? '');
    $suffix = $side . ':' . ($related_id ?: 'self');
    $grant_key = $campaign_id . ':' . (int) $customer_id . ':' . $suffix;

    if ($this->grant_exists($grant_key)) {
      return false;
    }

    if ($side === 'referrer') {
      $type = (string) ($form['referrerRewardType'] ?? 'fixed_points');
      $amount = (string) ($form['referrerRewardAmount'] ?? '0');
    } else {
      $type = (string) ($form['refereeRewardType'] ?? 'wallet_credit');
      $amount = (string) ($form['refereeRewardAmount'] ?? '0');
    }

    $points = 0;
    $money  = 0.0;
    $coupon = null;

    switch ($type) {
      case 'fixed_points':
        $points = max(0, (int) $amount);
        if ($points > 0) {
          $this->credit_points($customer_id, $points, 'پاداش دعوت دوستان (' . $side . ')');
        }
        break;

      case 'wallet_credit':
        $money = max(0, (float) $amount);
        if ($money > 0) {
          $this->credit_wallet($customer_id, $money, 'اعتبار دعوت دوستان (' . $side . ')');
        }
        break;

      case 'percent_discount':
        $percent = max(0, (float) $amount);
        if ($percent > 0) {
          $coupon = $this->create_percent_coupon($campaign, $customer_id, $percent, $form);
          $this->store_pending_percent($customer_id, $campaign, $percent, $coupon);
        }
        break;

      case 'first_purchase_code':
        $money = max(0, (float) $amount);
        if ($money > 0) {
          $coupon = $this->create_fixed_coupon($campaign, $customer_id, $money, $form);
        }
        break;
    }

    $this->insert_grant([
      'campaign_id'   => $campaign_id,
      'campaign_kind' => 'referral',
      'customer_id'   => $customer_id,
      'grant_key'     => $grant_key,
      'reward_type'   => $type,
      'reward_value'  => $amount,
      'points'        => $points,
      'amount'        => $money,
      'coupon_code'   => $coupon,
      'meta'          => wp_json_encode(['side' => $side, 'related' => $related_id]),
    ]);

    return true;
  }

  private function consume_pending_abandoned($customer_id, $order)
  {
    $pending = get_option(self::OPTION_PENDING_ABANDONED, []);
    if (!is_array($pending) || !$pending) {
      return false;
    }

    $now = time();
    $matched = false;
    $wp_user_id = 0;

    if ($order) {
      $wp_user_id = (int) $order->get_user_id();
    }

    foreach ($pending as $key => $row) {
      if (empty($row['expires']) || (int) $row['expires'] < $now) {
        unset($pending[$key]);
        continue;
      }

      $row_cid = (int) ($row['customer_id'] ?? 0);
      if ($row_cid === (int) $customer_id || ($wp_user_id > 0 && (string) $key === (string) $wp_user_id)) {
        $matched = true;
        unset($pending[$key]);
      }
    }

    update_option(self::OPTION_PENDING_ABANDONED, $pending, false);
    return $matched;
  }

  private function resolve_current_customer()
  {
    if (is_user_logged_in()) {
      $by_user = $this->get_customer_by_wp_user(get_current_user_id());
      if ($by_user) {
        return $by_user;
      }
    }

    if (function_exists('WC') && WC()->session) {
      $phone = WC()->session->get('woocaplus_loyalty_phone', '');
      if ($phone) {
        global $wpdb;
        return $wpdb->get_row($wpdb->prepare(
          "SELECT * FROM {$this->customers_table}
                    WHERE phone = %s AND is_deleted = 0 AND status = 'active' LIMIT 1",
          $phone
        ));
      }
    }

    return null;
  }

  private function get_customer_by_id($id)
  {
    global $wpdb;
    return $wpdb->get_row($wpdb->prepare(
      "SELECT * FROM {$this->customers_table} WHERE id = %d LIMIT 1",
      (int) $id
    ));
  }

  /**
   * Store cart eligibility on WC_Coupon itself so the same server-side rules
   * are enforced for manual entry, automatic application, cart and checkout.
   */
  private function apply_coupon_cart_constraints($coupon, $form)
  {
    if (!$coupon || !is_array($form)) {
      return;
    }

    $minimum = max(0, (float) ($form['minimumPurchase'] ?? $form['minOrderAmount'] ?? 0));
    if ($minimum > 0) {
      $coupon->set_minimum_amount((string) $minimum);
    }

    $ids = static function ($value) {
      if (!is_array($value)) return [];
      return array_values(array_unique(array_filter(array_map('absint', $value))));
    };
    $coupon->set_product_ids($ids($form['productIds'] ?? $form['includedProductIds'] ?? []));
    $coupon->set_excluded_product_ids($ids($form['excludedProductIds'] ?? []));
    $coupon->set_product_categories($ids($form['productCategoryIds'] ?? $form['includedCategoryIds'] ?? []));
    $coupon->set_excluded_product_categories($ids($form['excludedCategoryIds'] ?? []));
    $coupon->set_exclude_sale_items(!empty($form['excludeSaleItems']));
  }

  /**
   * A campaign coupon can only be redeemed by the exact active club member
   * for whom it was created.  Returning false lets WooCommerce keep its own
   * normal invalid-coupon notice and authoritative totals intact.
   */
  public function validate_campaign_coupon_owner($valid, $coupon, $user)
  {
    if (!$valid || !$coupon || !is_object($coupon) || !method_exists($coupon, 'get_meta')) {
      return $valid;
    }

    $campaign_id = $coupon->get_meta('_woocaplus_campaign_id', true);
    if (!$campaign_id) {
      return $valid;
    }

    $issued_customer_id = (int) $coupon->get_meta('_woocaplus_customer_id', true);
    $wp_user_id = $user && is_object($user) && !empty($user->ID) ? (int) $user->ID : get_current_user_id();
    if ($issued_customer_id <= 0 || $wp_user_id <= 0) {
      return false;
    }

    return self::campaign_coupon_is_owned_by_member(
      $issued_customer_id,
      $wp_user_id,
      $this->get_customer_by_id($issued_customer_id)
    );
  }

  /** Kept pure so coupon ownership has a regression-testable contract. */
  public static function campaign_coupon_is_owned_by_member($issued_customer_id, $wp_user_id, $customer)
  {
    return (int) $issued_customer_id > 0
      && (int) $wp_user_id > 0
      && $customer
      && (int) ($customer->wp_user_id ?? 0) === (int) $wp_user_id
      && (int) ($customer->is_member ?? 0) === 1
      && (int) ($customer->is_deleted ?? 0) === 0
      && ($customer->status ?? '') === 'active';
  }

  /**
   * Existing campaign coupons were created with WooCommerce email restrictions.
   * Remove the stored restriction once, so already-issued campaign coupons work
   * for a logged-in club member without asking them to fill in an email address.
   */
  public function clear_legacy_campaign_coupon_email_restrictions()
  {
    if (get_option(self::OPTION_COUPON_EMAIL_CLEANUP)) {
      return;
    }
    if (!class_exists('WC_Coupon')) {
      return;
    }

    $coupon_ids = get_posts([
      'post_type'      => 'shop_coupon',
      'post_status'    => 'any',
      'fields'         => 'ids',
      'posts_per_page' => -1,
      'meta_key'       => '_woocaplus_campaign_id',
    ]);

    foreach ($coupon_ids as $coupon_id) {
      $coupon = new WC_Coupon($coupon_id);
      if (!$coupon->get_id() || !$coupon->get_email_restrictions()) {
        continue;
      }
      $coupon->set_email_restrictions([]);
      $coupon->save();
    }

    update_option(self::OPTION_COUPON_EMAIL_CLEANUP, current_time('mysql'), false);
  }

  private function get_customer_by_wp_user($wp_user_id)
  {
    global $wpdb;
    $wp_user_id = (int) $wp_user_id;
    if ($wp_user_id <= 0) {
      return null;
    }
    return $wpdb->get_row($wpdb->prepare(
      "SELECT * FROM {$this->customers_table}
            WHERE wp_user_id = %d AND is_deleted = 0 AND status = 'active'
            LIMIT 1",
      $wp_user_id
    ));
  }

  private function get_customer_by_member_code($code)
  {
    global $wpdb;
    $code = sanitize_text_field((string) $code);
    if ($code === '') {
      return null;
    }
    return $wpdb->get_row($wpdb->prepare(
      "SELECT * FROM {$this->customers_table}
            WHERE member_code = %s AND is_deleted = 0 AND status = 'active'
            LIMIT 1",
      $code
    ));
  }
}
