<?php

defined('ABSPATH') || exit;

/**
 * Club analytics tracking: sessions, abandoned carts, cross-sell display.
 */
class WoocaPlus_Club_Tracking
{
  const CART_QUEUE_TABLE = 'woocaplus_abandoned_cart_queue';
  const CART_QUEUE_RETENTION_DAYS = 14;

  public static function install_tables()
  {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';

    $table = $wpdb->prefix . self::CART_QUEUE_TABLE;
    $charset = $wpdb->get_charset_collate();
    dbDelta("CREATE TABLE {$table} (
      session_key VARCHAR(191) NOT NULL,
      cart_payload LONGTEXT NOT NULL,
      cart_total DECIMAL(18,2) NOT NULL DEFAULT 0,
      last_activity_at DATETIME NOT NULL,
      reported_at DATETIME NULL,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      PRIMARY KEY (session_key),
      KEY pending_carts (reported_at, last_activity_at),
      KEY updated_at (updated_at)
    ) {$charset};");
  }

  public function __construct()
  {
    add_action('wp_enqueue_scripts', [$this, 'enqueue_tracker'], 40);
    add_action('wp_ajax_woocaplus_club_flush_session', [$this, 'ajax_flush_session']);
    add_action('wp_ajax_nopriv_woocaplus_club_flush_session', [$this, 'ajax_flush_session']);
    add_action('woocommerce_cart_updated', [$this, 'maybe_mark_cart_activity']);
    add_action('woocommerce_add_to_cart', [$this, 'maybe_mark_cart_activity']);
    add_action('woocommerce_cart_emptied', [$this, 'remove_cart_from_queue']);
    add_action('woocommerce_checkout_order_processed', [$this, 'remove_cart_from_queue']);
    add_action('wp_footer', [$this, 'render_cross_sell_box'], 30);
    add_action('woocaplus_club_push_abandoned_carts', [$this, 'push_abandoned_carts']);

    if (!wp_next_scheduled('woocaplus_club_push_abandoned_carts')) {
      wp_schedule_event(time() + 300, 'hourly', 'woocaplus_club_push_abandoned_carts');
    }
  }

  public function enqueue_tracker()
  {
    if (is_admin()) {
      return;
    }

    wp_register_script('woocaplus-club-tracker', '', [], WOOCAPLUS_LOYALTY_VERSION, true);
    wp_enqueue_script('woocaplus-club-tracker');

    $is_member = false;
    $customer_id = null;
    if (is_user_logged_in() && class_exists('WoocaPlus_WooCommerce_Loyalty')) {
      // Soft signal only; backend resolves membership from synced customers.
      $is_member = true;
      $customer_id = (string) get_current_user_id();
    }

    wp_localize_script('woocaplus-club-tracker', 'woocaplusClubTracker', [
      'ajax_url'    => admin_url('admin-ajax.php'),
      'nonce'       => wp_create_nonce('woocaplus_club_tracker'),
      'is_member'   => $is_member,
      'customer_id' => $customer_id,
      // Analytics must never turn each visitor into a request every 30 seconds.
      'interval_ms' => 300000,
    ]);

    wp_add_inline_script('woocaplus-club-tracker', $this->tracker_js());
  }

  private function tracker_js()
  {
    $file = WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'admin/assets/club-tracker.js';
    if (is_readable($file)) {
      return (string) file_get_contents($file);
    }
    return '';
  }

  public function ajax_flush_session()
  {
    check_ajax_referer('woocaplus_club_tracker', 'nonce');

    $client = new WoocaPlus_Loyalty_API_Client();
    $session = [
      'visitorKey'      => sanitize_text_field(wp_unslash($_POST['visitorKey'] ?? '')),
      'customerId'      => sanitize_text_field(wp_unslash($_POST['customerId'] ?? '')) ?: null,
      'isMember'        => ($_POST['isMember'] ?? '') === '1',
      'durationSeconds' => (int) ($_POST['durationSeconds'] ?? 0),
      'pageViews'       => max(1, (int) ($_POST['pageViews'] ?? 1)),
      'startedAt'       => sanitize_text_field(wp_unslash($_POST['startedAt'] ?? '')),
      'lastSeenAt'      => sanitize_text_field(wp_unslash($_POST['lastSeenAt'] ?? '')),
    ];

    if (empty($session['visitorKey'])) {
      wp_send_json_error(['message' => 'visitor missing'], 400);
    }

    $result = $client->request_public('POST', '/plugin/club/sessions', [
      'sessions' => [$session],
    ]);

    if (!empty($result['success']) || isset($result['accepted'])) {
      wp_send_json_success($result);
    }

    wp_send_json_error($result);
  }

  public function maybe_mark_cart_activity()
  {
    if (!function_exists('WC') || !WC()->session || !WC()->cart) {
      return;
    }

    $session_key = (string) WC()->session->get_customer_id();
    if ($session_key === '') {
      return;
    }

    $items = [];
    $total = 0;
    foreach (WC()->cart->get_cart() as $line) {
      $quantity = max(1, (int) ($line['quantity'] ?? 1));
      $line_total = (float) ($line['line_total'] ?? 0);
      $product_id = (int) ($line['product_id'] ?? 0);
      if ($product_id <= 0) {
        continue;
      }
      $items[] = [
        'productId' => $product_id,
        'quantity'  => $quantity,
        'total'     => $line_total,
      ];
      $total += $line_total;
    }

    if (!$items) {
      $this->remove_cart_from_queue();
      return;
    }

    global $wpdb;
    $table = $wpdb->prefix . self::CART_QUEUE_TABLE;
    $now = current_time('mysql', true);
    $payload = wp_json_encode($items);
    if ($payload === false) {
      return;
    }

    // A single indexed upsert replaces the former full scan of WooCommerce sessions.
    $wpdb->query($wpdb->prepare(
      "INSERT INTO {$table} (session_key, cart_payload, cart_total, last_activity_at, reported_at, created_at, updated_at)
       VALUES (%s, %s, %f, %s, NULL, %s, %s)
       ON DUPLICATE KEY UPDATE cart_payload = VALUES(cart_payload), cart_total = VALUES(cart_total),
       last_activity_at = VALUES(last_activity_at), reported_at = NULL, updated_at = VALUES(updated_at)",
      $session_key,
      $payload,
      $total,
      $now,
      $now,
      $now
    ));
  }

  /** Remove carts that were emptied or converted to an order. */
  public function remove_cart_from_queue()
  {
    if (!function_exists('WC') || !WC()->session) {
      return;
    }
    $session_key = (string) WC()->session->get_customer_id();
    if ($session_key === '') {
      return;
    }
    global $wpdb;
    $wpdb->delete($wpdb->prefix . self::CART_QUEUE_TABLE, ['session_key' => $session_key], ['%s']);
  }

  public function push_abandoned_carts()
  {
    global $wpdb;
    $table = $wpdb->prefix . self::CART_QUEUE_TABLE;
    if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $table)) !== $table) {
      return;
    }

    $abandon_seconds = DAY_IN_SECONDS;
    if (class_exists('WoocaPlus_Campaigns')) {
      $campaigns = WoocaPlus_Campaigns::get_cached_campaigns('abandoned_cart');
      if (!empty($campaigns[0]['form']['abandonHours'])) {
        $abandon_seconds = max(1, (int) $campaigns[0]['form']['abandonHours']) * HOUR_IN_SECONDS;
      }
    }

    $cutoff = gmdate('Y-m-d H:i:s', time() - $abandon_seconds);
    $rows = $wpdb->get_results(
      $wpdb->prepare(
        "SELECT session_key, cart_payload, cart_total, last_activity_at
         FROM {$table}
         WHERE reported_at IS NULL AND last_activity_at <= %s
         ORDER BY last_activity_at ASC
         LIMIT 100",
        $cutoff
      )
    );

    $carts = [];
    foreach ($rows as $row) {
      $items = json_decode((string) $row->cart_payload, true);
      if (!is_array($items) || !$items) {
        continue;
      }

      $carts[] = [
        'wpCartKey'   => (string) $row->session_key,
        'items'       => $items,
        'cartTotal'   => (float) $row->cart_total,
        'abandonedAt' => gmdate('c', strtotime($row->last_activity_at . ' UTC')),
        'source'      => 'plugin',
      ];
    }

    if ($carts) {
      /** @var array $carts */
      do_action('woocaplus_abandoned_carts_detected', $carts);
      $client = new WoocaPlus_Loyalty_API_Client();
      $result = $client->request_public('POST', '/plugin/club/abandoned-carts', ['carts' => $carts]);
      if (!empty($result['success']) || isset($result['accepted'])) {
        $keys = array_column($carts, 'wpCartKey');
        $placeholders = implode(', ', array_fill(0, count($keys), '%s'));
        $wpdb->query($wpdb->prepare(
          "UPDATE {$table} SET reported_at = %s, updated_at = %s WHERE session_key IN ({$placeholders})",
          array_merge([current_time('mysql', true), current_time('mysql', true)], $keys)
        ));
      }
    }

    // The queue is bounded: delivered rows are disposable after the retention window.
    $wpdb->query($wpdb->prepare(
      "DELETE FROM {$table} WHERE updated_at < %s",
      gmdate('Y-m-d H:i:s', time() - (self::CART_QUEUE_RETENTION_DAYS * DAY_IN_SECONDS))
    ));
  }

  public function render_cross_sell_box()
  {
    if (!is_product()) {
      return;
    }
    global $product;
    if (!$product) {
      return;
    }

    $client = new WoocaPlus_Loyalty_API_Client();
    $result = $client->request_public('GET', '/plugin/club/cross-sell', [
      'productId' => $product->get_id(),
    ]);

    $items = is_array($result['items'] ?? null) ? $result['items'] : [];
    if (!$items) {
      return;
    }

    echo '<div class="woocaplus-cross-sell" style="margin:1.5rem 0;padding:1rem;border:1px solid #e5e7eb;border-radius:12px;">';
    echo '<strong style="display:block;margin-bottom:.75rem;">معمولاً با هم خریداری می‌شوند</strong>';
    echo '<ul style="margin:0;padding-right:1.2rem;">';
    foreach (array_slice($items, 0, 5) as $pair) {
      $other = ((int) ($pair['p1'] ?? 0) === (int) $product->get_id())
        ? ($pair['name2'] ?? $pair['p2'])
        : ($pair['name1'] ?? $pair['p1']);
      $other_id = ((int) ($pair['p1'] ?? 0) === (int) $product->get_id())
        ? (int) ($pair['p2'] ?? 0)
        : (int) ($pair['p1'] ?? 0);
      $link = $other_id ? get_permalink($other_id) : '#';
      echo '<li style="margin-bottom:.35rem;"><a href="' . esc_url($link) . '">' . esc_html((string) $other) . '</a>';
      echo ' <span style="opacity:.7;font-size:12px;">(' . (int) ($pair['support'] ?? 0) . ' سفارش مشترک)</span></li>';
    }
    echo '</ul></div>';
  }
}
