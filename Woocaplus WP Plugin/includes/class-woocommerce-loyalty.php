<?php
defined('ABSPATH') || exit;

class WoocaPlus_WooCommerce_Loyalty
{
  private $customers_table;
  private $logs_table;
  private $api_client;

  public function __construct()
  {
    global $wpdb;
    $this->customers_table = $wpdb->prefix . 'woocaplus_loyalty_customers';
    $this->logs_table      = $wpdb->prefix . 'woocaplus_loyalty_logs';
    $this->api_client      = new WoocaPlus_Loyalty_API_Client();

    add_action('wp_enqueue_scripts', [$this, 'enqueue_front_assets']);
    add_action('wp', [$this, 'maybe_refresh_loyalty_config'], 1);

    add_action('woocommerce_after_cart', [$this, 'render_cart_loyalty_box'], 20);
    add_action('woocommerce_before_checkout_form', [$this, 'render_checkout_loyalty_box'], 8);
    add_action('woocommerce_checkout_before_customer_details', [$this, 'render_checkout_loyalty_box'], 8);
    add_action('woocommerce_review_order_before_payment', [$this, 'render_checkout_loyalty_box'], 8);
    add_action('woocommerce_before_checkout_payment', [$this, 'render_checkout_loyalty_box'], 8);
    add_action('woocommerce_before_account_navigation', [$this, 'render_account_loyalty_box'], 8);
    add_filter('the_content', [$this, 'inject_loyalty_ui_into_content'], 20);

    add_action('woocommerce_cart_calculate_fees', [$this, 'apply_points_discount'], 20);
    add_action('woocommerce_cart_calculate_fees', [$this, 'apply_cashback_discount'], 21);
    add_action('woocommerce_cart_calculate_fees', [$this, 'apply_permanent_discount'], 22);
    add_action('woocommerce_cart_calculate_fees', [$this, 'apply_smart_bundle_discount'], 23);
    add_filter('woocommerce_shipping_free_shipping_is_available', [$this, 'maybe_enable_free_shipping'], 20, 2);

    add_action('wp_ajax_woocaplus_join_loyalty', [$this, 'ajax_join_loyalty']);
    add_action('wp_ajax_nopriv_woocaplus_join_loyalty', [$this, 'ajax_join_loyalty']);
    add_action('wp_ajax_woocaplus_apply_points', [$this, 'ajax_apply_points']);
    add_action('wp_ajax_nopriv_woocaplus_apply_points', [$this, 'ajax_apply_points']);
    add_action('wp_ajax_woocaplus_remove_points', [$this, 'ajax_remove_points']);
    add_action('wp_ajax_nopriv_woocaplus_remove_points', [$this, 'ajax_remove_points']);
    add_action('wp_ajax_woocaplus_apply_cashback', [$this, 'ajax_apply_cashback']);
    add_action('wp_ajax_nopriv_woocaplus_apply_cashback', [$this, 'ajax_apply_cashback']);
    add_action('wp_ajax_woocaplus_remove_cashback', [$this, 'ajax_remove_cashback']);
    add_action('wp_ajax_nopriv_woocaplus_remove_cashback', [$this, 'ajax_remove_cashback']);
    add_action('wp_ajax_woocaplus_bundle_add_all', [$this, 'ajax_bundle_add_all']);
    add_action('wp_ajax_nopriv_woocaplus_bundle_add_all', [$this, 'ajax_bundle_add_all']);

    add_action('woocommerce_product_options_general_product_data', [$this, 'render_product_points_field']);
    add_action('woocommerce_admin_process_product_object', [$this, 'save_product_points_field']);
    add_action('woocommerce_variation_options_pricing', [$this, 'render_variation_points_field'], 10, 3);
    add_action('woocommerce_save_product_variation', [$this, 'save_variation_points_field'], 10, 2);
    add_filter('woocommerce_available_variation', [$this, 'add_variation_points_data'], 10, 3);

    add_action('woocommerce_single_product_summary', [$this, 'render_product_club_discount'], 11);
    add_action('woocommerce_single_product_summary', [$this, 'render_product_points_front'], 25);
    add_action('woocommerce_after_shop_loop_item_title', [$this, 'render_product_points_loop'], 11);
    add_action('woocommerce_after_single_product_summary', [$this, 'render_smart_bundle'], 14);

    // ✅ هوک اصلی: اتصال اطلاعات به سفارش
    add_action('woocommerce_checkout_create_order', [$this, 'attach_points_to_order'], 20, 2);

    // ✅ هوک اصلی: پردازش بلافاصله بعد از ثبت سفارش (بهترین زمان!)
    add_action('woocommerce_checkout_order_processed', [$this, 'process_order_immediately'], 10, 3);

    // ✅ هوک پشتیبان: صفحه تشکر
    add_action('woocommerce_thankyou', [$this, 'process_order_on_thankyou'], 5, 1);

    // ✅ هوک‌های تغییر وضعیت (فقط برای سفارش‌های پردازش نشده)
    add_action('woocommerce_order_status_completed', [$this, 'process_order_loyalty'], 20, 1);
    add_action('woocommerce_order_status_processing', [$this, 'process_order_loyalty'], 20, 1);
    add_action('woocommerce_order_status_on-hold', [$this, 'process_order_loyalty'], 20, 1);

    // ✅ هوک‌های بازگشت امتیاز
    add_action('woocommerce_order_status_cancelled', [$this, 'restore_order_points'], 20, 1);
    add_action('woocommerce_order_status_refunded', [$this, 'restore_order_points'], 20, 1);
    add_action('woocommerce_order_status_failed', [$this, 'restore_order_points'], 20, 1);

    // ✅ هوک‌های نمایش تخفیف
    add_filter('woocommerce_get_order_item_totals', [$this, 'add_loyalty_discount_to_order_total'], 10, 3);
    add_action('woocommerce_order_details_after_order_table', [$this, 'display_loyalty_info_on_order_page'], 10, 1);
    add_action('woocommerce_admin_order_data_after_order_details', [$this, 'display_loyalty_info_in_admin'], 10, 1);
  }

  /**
   * روی صفحات حساس فروشگاه، اگر config بیش از یک دقیقه قدیمی باشد یک refresh
   * کوتاه انجام می‌شود تا همان درخواست cart/checkout با تخفیف حذف‌شده ادامه ندهد.
   */
  public function maybe_refresh_loyalty_config()
  {
    if (is_admin() && !defined('DOING_AJAX')) return;
    if (!function_exists('woocaplus_sync_loyalty_config')) return;

    $is_relevant_page = (function_exists('is_product') && is_product())
      || (function_exists('is_cart') && is_cart())
      || (function_exists('is_checkout') && is_checkout());

    if (!$is_relevant_page) return;

    // سقف انتظار کوتاه است؛ شکست شبکه باعث حذف cache معتبر قبلی نمی‌شود.
    woocaplus_sync_loyalty_config(false, null, 3, 60);
  }

  public static function install_tables()
  {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $charset = $wpdb->get_charset_collate();
    $customers = $wpdb->prefix . 'woocaplus_loyalty_customers';
    $logs      = $wpdb->prefix . 'woocaplus_loyalty_logs';
    $rewards   = $wpdb->prefix . 'woocaplus_loyalty_rewards';

    dbDelta("CREATE TABLE {$customers} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            backend_id VARCHAR(100) NULL,
            wp_user_id BIGINT UNSIGNED NULL,
            phone VARCHAR(30) NOT NULL,
            email VARCHAR(191) NULL,
            full_name VARCHAR(191) NULL,
            member_code VARCHAR(80) NULL,
            referred_by_customer_id BIGINT UNSIGNED NULL,
            referral_captured_at DATETIME NULL,
            total_points INT NOT NULL DEFAULT 0,
            usable_points INT NOT NULL DEFAULT 0,
            cashback_balance DECIMAL(15,2) NOT NULL DEFAULT 0,
            level VARCHAR(100) NOT NULL DEFAULT 'عادی',
            status VARCHAR(30) NOT NULL DEFAULT 'active',
            is_member TINYINT(1) NOT NULL DEFAULT 1,
            is_deleted TINYINT(1) NOT NULL DEFAULT 0,
            local_dirty TINYINT(1) NOT NULL DEFAULT 0,
            joined_at DATETIME NULL,
            loyalty_last_order_at DATETIME NULL,
            synced_at DATETIME NULL,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY phone (phone),
            KEY wp_user_id (wp_user_id),
            KEY member_code (member_code),
            KEY referred_by_customer_id (referred_by_customer_id),
            KEY local_dirty (local_dirty),
            KEY status (status),
            KEY email (email)
        ) {$charset};");

    dbDelta("CREATE TABLE {$logs} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            customer_id BIGINT UNSIGNED NOT NULL,
            order_id BIGINT UNSIGNED NULL,
            type VARCHAR(30) NOT NULL,
            points INT NOT NULL DEFAULT 0,
            amount DECIMAL(18,2) NOT NULL DEFAULT 0,
            description TEXT NULL,
            local_dirty TINYINT(1) NOT NULL DEFAULT 1,
            synced_at DATETIME NULL,
            created_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            KEY customer_id (customer_id),
            KEY order_id (order_id),
            KEY type (type),
            KEY local_dirty (local_dirty)
        ) {$charset};");

    dbDelta("CREATE TABLE {$rewards} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            backend_id VARCHAR(100) NULL,
            title VARCHAR(191) NOT NULL,
            from_points INT NOT NULL DEFAULT 0,
            to_points INT NOT NULL DEFAULT 0,
            reward_type VARCHAR(30) NOT NULL DEFAULT 'fixed',
            reward_value DECIMAL(18,2) NOT NULL DEFAULT 0,
            min_order_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            priority INT NOT NULL DEFAULT 0,
            raw LONGTEXT NULL,
            updated_at DATETIME NULL,
            created_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            KEY backend_id (backend_id),
            KEY is_active (is_active)
        ) {$charset};");
  }

  public function enqueue_front_assets()
  {
    if (!is_cart() && !is_checkout() && !is_account_page() && !is_product() && !is_shop() && !is_product_taxonomy()) {
      return;
    }

    wp_register_script('woocaplus-loyalty-front', '', ['jquery'], WOOCAPLUS_LOYALTY_VERSION, true);
    wp_enqueue_script('woocaplus-loyalty-front');
    wp_localize_script('woocaplus-loyalty-front', 'woocaplusLoyaltyFront', [
      'ajax_url' => admin_url('admin-ajax.php'),
      'nonce'    => wp_create_nonce('woocaplus_loyalty_front'),
    ]);

    wp_add_inline_script('woocaplus-loyalty-front', "
            jQuery(function($){
                function post(action, data){
                    return $.post(
                        woocaplusLoyaltyFront.ajax_url,
                        $.extend({
                            action: action,
                            nonce: woocaplusLoyaltyFront.nonce
                        }, data || {})
                    );
                }

                function refreshPageState(){
                    $('body').trigger('update_checkout');
                    $(document.body).trigger('wc_fragment_refresh');
                    $(document.body).trigger('updated_checkout');
                    setTimeout(function(){ location.reload(); }, 300);
                }

                $(document).on('click', '.woocaplus-copy-referral-btn', function(){
                    var button = $(this);
                    var input = button.closest('.woocaplus-referral-box').find('.woocaplus-referral-link').get(0);
                    if (!input) return;
                    var value = input.value || '';
                    var done = function(){
                        button.text('کپی شد');
                        setTimeout(function(){ button.text('کپی لینک دعوت'); }, 2000);
                    };
                    if (navigator.clipboard && window.isSecureContext) {
                        navigator.clipboard.writeText(value).then(done);
                    } else {
                        input.select();
                        document.execCommand('copy');
                        done();
                    }
                });

                function showNotice(message, type){
                    var cssClass = type === 'error' ? 'woocommerce-error' : 'woocommerce-message';
                    var notice = $('<div/>').text(String(message || '')).html();
                    var wrapper = $('.woocommerce-notices-wrapper').first();
                    if (!wrapper.length) {
                        wrapper = $('<div class=\"woocommerce-notices-wrapper\" aria-live=\"polite\"></div>');
                        $('.woocommerce').first().prepend(wrapper);
                    }
                    wrapper.empty().append('<div class=\"' + cssClass + '\" role=\"alert\">' + notice + '</div>');
                }

                $(document).on('click', '.woocaplus-show-phone-field-btn', function(e){
                    e.preventDefault();
                    var wrap = $(this).closest('.woocaplus-loyalty-box');
                    wrap.find('.woocaplus-loyalty-join-step1').hide();
                    wrap.find('.woocaplus-loyalty-join-step2').slideDown(180);
                });

                $(document).on('click', '.woocaplus-join-loyalty-btn', function(e){
                    e.preventDefault();
                    var wrap  = $(this).closest('.woocaplus-loyalty-box');
                    var phone = wrap.find('.woocaplus-loyalty-phone').val() || '';
                    var btn   = $(this);
                    var old   = btn.text();
                    btn.prop('disabled', true).text('در حال ثبت...');
                    post('woocaplus_join_loyalty', { phone: phone })
                        .done(function(r){
                            if(r.success){
                                showNotice(r.data && r.data.message ? r.data.message : 'عضویت انجام شد');
                                refreshPageState();
                            }else{
                                showNotice(r.data && r.data.message ? r.data.message : 'خطا در عضویت', 'error');
                            }
                        })
                        .fail(function(){
                            showNotice('خطای شبکه', 'error');
                        })
                        .always(function(){
                            btn.prop('disabled', false).text(old);
                        });
                });

                $(document).on('click', '.woocaplus-apply-points-btn', function(e){
                    e.preventDefault();
                    var btn = $(this);
                    var old = btn.text();
                    btn.prop('disabled', true).text('در حال اعمال...');
                    post('woocaplus_apply_points', {})
                        .done(function(r){
                            if(r.success){
                                refreshPageState();
                            }else{
                                showNotice(r.data && r.data.message ? r.data.message : 'امکان استفاده از امتیاز وجود ندارد', 'error');
                            }
                        })
                        .fail(function(){
                            showNotice('خطای شبکه', 'error');
                        })
                        .always(function(){
                            btn.prop('disabled', false).text(old);
                        });
                });

                $(document).on('click', '.woocaplus-remove-points-btn', function(e){
                    e.preventDefault();
                    var btn = $(this);
                    var old = btn.text();
                    btn.prop('disabled', true).text('در حال حذف...');
                    post('woocaplus_remove_points', {})
                        .done(function(r){
                            if(r.success){
                                refreshPageState();
                            }else{
                                showNotice(r.data && r.data.message ? r.data.message : 'خطا در حذف تخفیف', 'error');
                            }
                        })
                        .fail(function(){
                            showNotice('خطای شبکه', 'error');
                        })
                        .always(function(){
                            btn.prop('disabled', false).text(old);
                        });
                });

                $(document).on('click', '.woocaplus-apply-cashback-btn', function(e){
                    e.preventDefault();
                    var btn = $(this);
                    var old = btn.text();
                    btn.prop('disabled', true).text('در حال اعمال...');
                    post('woocaplus_apply_cashback', {})
                        .done(function(r){
                            if(r.success){
                                refreshPageState();
                            }else{
                                showNotice(r.data && r.data.message ? r.data.message : 'امکان استفاده از کیف پول باشگاه وجود ندارد', 'error');
                            }
                        })
                        .fail(function(){
                            showNotice('خطای شبکه', 'error');
                        })
                        .always(function(){
                            btn.prop('disabled', false).text(old);
                        });
                });

                $(document).on('click', '.woocaplus-remove-cashback-btn', function(e){
                    e.preventDefault();
                    var btn = $(this);
                    var old = btn.text();
                    btn.prop('disabled', true).text('در حال حذف...');
                    post('woocaplus_remove_cashback', {})
                        .done(function(r){
                            if(r.success){
                                refreshPageState();
                            }else{
                                showNotice(r.data && r.data.message ? r.data.message : 'خطا در حذف کیف پول باشگاه', 'error');
                            }
                        })
                        .fail(function(){
                            showNotice('خطای شبکه', 'error');
                        })
                        .always(function(){
                            btn.prop('disabled', false).text(old);
                        });
                });
            });
        ");

    wp_register_style('woocaplus-loyalty-front-style', false, [], WOOCAPLUS_LOYALTY_VERSION);
    wp_enqueue_style('woocaplus-loyalty-front-style');
    wp_add_inline_style('woocaplus-loyalty-front-style', "
            .woocaplus-loyalty-box{direction:rtl;background:linear-gradient(135deg,#fff,#f6fff1);border:1px solid #dff2d6;border-radius:18px;padding:18px;margin:18px 0;box-shadow:0 12px 35px rgba(115,192,79,.12);font-family:inherit}
            .woocaplus-loyalty-box__title{font-size:15px;font-weight:900;color:#25451b;margin-bottom:12px}
            .woocaplus-loyalty-box__info{display:grid;gap:8px;font-size:13px;color:#374151;margin-bottom:14px}
            .woocaplus-loyalty-pill{display:inline-flex;background:#ecfdf3;color:#4f9635;padding:4px 10px;border-radius:999px;font-weight:800;font-size:12px}
            .woocaplus-loyalty-actions{display:flex;gap:8px;flex-wrap:wrap}
            .woocaplus-loyalty-input{width:100%;border:1px solid #d7e7d0!important;border-radius:12px!important;padding:10px 12px!important;margin-bottom:10px!important}
            .woocaplus-loyalty-btn{border:0;cursor:pointer;border-radius:12px;padding:10px 15px;font-weight:800;font-size:13px;transition:.2s}
            .woocaplus-loyalty-btn-primary{background:#73c04f;color:#fff}
            .woocaplus-loyalty-btn-primary:hover{background:#5da63d;color:#fff}
            .woocaplus-loyalty-btn-light{background:#eef2ee;color:#374151}
            .woocaplus-loyalty-join-step2{display:none}
            .woocaplus-product-points{direction:rtl;display:inline-flex;align-items:center;gap:6px;background:#f5fff1;border:1px solid #d9f0cf;color:#43822e;border-radius:999px;padding:8px 13px;margin:10px 0;font-size:13px;font-weight:800}
            .woocaplus-product-points.woocaplus-product-points--loop{display:flex;width:fit-content;margin:8px auto 0;font-size:12px;padding:7px 11px}
            .woocaplus-order-loyalty-info{margin:20px 0;padding:15px;background:#f6fff1;border:1px solid #dff2d6;border-radius:12px}
            .woocaplus-order-loyalty-info h3{margin-top:0;font-size:16px;color:#25451b}
            .woocaplus-order-loyalty-info table{width:100%;border-collapse:collapse}
            .woocaplus-order-loyalty-info table th{text-align:right;padding:8px 0;border-bottom:1px solid #dff2d6}
            .woocaplus-order-loyalty-info table td{text-align:left;padding:8px 0;border-bottom:1px solid #dff2d6}
        ");
  }

  public function inject_loyalty_ui_into_content($content)
  {
    if (is_admin() || !in_the_loop() || !is_main_query()) {
      return $content;
    }
    if (!function_exists('is_cart') || !function_exists('is_checkout')) {
      return $content;
    }
    if (is_cart()) {
      $html = $this->get_loyalty_box_html('cart-content');
      if ($html && strpos($content, 'woocaplus-loyalty-box') === false) {
        $content = $html . $content;
      }
      return $content;
    }
    if (is_checkout() && !is_order_received_page()) {
      $html = $this->get_loyalty_box_html('checkout-content');
      if ($html && strpos($content, 'woocaplus-loyalty-box') === false) {
        $content = $html . $content;
      }
      return $content;
    }
    if (is_account_page()) {
      $html = $this->get_loyalty_box_html('account-content');
      if ($html && strpos($content, 'woocaplus-loyalty-box') === false) {
        $content = $html . $content;
      }
      return $content;
    }
    return $content;
  }

  public function render_cart_loyalty_box()
  {
    static $printed = false;
    if ($printed || !is_cart()) {
      return;
    }
    $printed = true;
    $html = $this->get_loyalty_box_html('cart');
    if ($html !== '') {
      echo $html;
    }
  }

  public function render_checkout_loyalty_box()
  {
    static $printed = false;
    if ($printed || !is_checkout() || is_order_received_page()) {
      return;
    }
    $printed = true;
    $html = $this->get_loyalty_box_html('checkout');
    if ($html !== '') {
      echo $html;
    }
  }

  public function render_account_loyalty_box()
  {
    static $printed = false;
    if ($printed || !is_account_page()) {
      return;
    }
    $printed = true;
    $html = $this->get_loyalty_box_html('account');
    if ($html !== '') {
      echo $html;
    }
  }

  private function get_loyalty_box_html($context = 'cart')
  {
    $show_join     = WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_JOIN_CART_BUTTON);
    $show_discount = WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT);
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    $used_points = WC()->session ? (int) WC()->session->get('woocaplus_used_points', 0) : 0;
    $used_cashback = WC()->session ? (bool) WC()->session->get('woocaplus_used_cashback', false) : false;

    $can_show_join_section = false;
    $can_show_summary_section = false;
    $can_show_discount_action = false;
    $can_show_cashback_action = false;

    if (!$customer) {
      if ($show_join) {
        $can_show_join_section = true;
      }
    } else {
      // Membership facts belong to the account view even when cart point
      // discounts are disabled in settings.
      $can_show_summary_section = true;
      if ($show_discount) {
        if ($context !== 'account' && $context !== 'account-content' && (int) $customer->usable_points > 0) {
          $can_show_discount_action = true;
        }
        if ($context !== 'account' && $context !== 'account-content' && (float) ($customer->cashback_balance ?? 0) > 0) {
          $can_show_cashback_action = true;
        }
      }
    }

    if (!$can_show_join_section && !$can_show_summary_section && !$can_show_discount_action && !$can_show_cashback_action) {
      return '';
    }

    ob_start();
    echo '<div class="woocaplus-loyalty-box woocaplus-loyalty-box--' . esc_attr($context) . '">';
    echo '<div class="woocaplus-loyalty-box__title">باشگاه مشتریان ووکاپلاس</div>';

    if (!$customer) {
      if ($can_show_join_section) {
        if (!is_user_logged_in()) {
          $login_url = wp_login_url($this->current_request_url());
          echo '<div class="woocaplus-loyalty-box__info"><div>برای عضویت در باشگاه، ابتدا وارد حساب کاربری خود شوید.</div></div>';
          echo '<div class="woocaplus-loyalty-actions"><a class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary" href="' . esc_url($login_url) . '">می‌خواهم عضو بشم</a></div>';
          echo '</div>';
          return ob_get_clean();
        }
        $has_phone = !empty($identity['phone']);
        echo '<div class="woocaplus-loyalty-box__info">';
        echo '<div>عضویت باشگاه مشتریان برای حساب شما فعال نیست.</div>';
        echo '</div>';
        if ($has_phone) {
          echo '<div class="woocaplus-loyalty-actions">';
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary woocaplus-join-loyalty-btn">تأیید عضویت در باشگاه مشتریان</button>';
          echo '</div>';
        } else {
          echo '<div class="woocaplus-loyalty-join-step1">';
          echo '<div class="woocaplus-loyalty-actions">';
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary woocaplus-show-phone-field-btn">عضویت در باشگاه مشتریان</button>';
          echo '</div>';
          echo '</div>';
          echo '<div class="woocaplus-loyalty-join-step2">';
          echo '<input type="text" class="woocaplus-loyalty-input woocaplus-loyalty-phone" placeholder="شماره موبایل">';
          echo '<div class="woocaplus-loyalty-actions">';
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary woocaplus-join-loyalty-btn">تکمیل عضویت</button>';
          echo '</div>';
          echo '</div>';
        }
      }
      echo '</div>';
      return ob_get_clean();
    }

    if ($can_show_summary_section) {
      $points           = (int) $customer->usable_points;
      $resolved_tier    = $this->resolve_tier_for_points((int) $customer->total_points);
      // Persisted legacy labels (for example Gold) are not proof of a valid tier.
      $level            = !empty($resolved_tier['name']) ? $resolved_tier['name'] : 'بدون سطح';
      $credit           = WoocaPlus_Loyalty_Settings::calculate_points_money($points);
      $discount_preview = WoocaPlus_Loyalty_Settings::calculate_points_money($this->calculate_usable_points($points));
      $cashback_balance = (float) ($customer->cashback_balance ?? 0);
      echo '<div class="woocaplus-loyalty-box__info">';
      echo '<div>تاریخ عضویت: <strong>' . esc_html(!empty($customer->joined_at) ? wp_date(get_option('date_format'), strtotime($customer->joined_at)) : '—') . '</strong></div>';
      echo '<div>سطح عضویت: <span class="woocaplus-loyalty-pill">' . esc_html($level) . '</span></div>';
      echo '<div>کل امتیاز: <strong>' . esc_html(number_format_i18n((int) $customer->total_points)) . '</strong></div>';
      echo '<div>امتیاز قابل استفاده: <strong>' . esc_html(number_format_i18n($points)) . '</strong></div>';
      echo '<div>اعتبار قابل استفاده: <strong>' . wp_kses_post(wc_price($credit)) . '</strong></div>';
      if ($context !== 'account' && $context !== 'account-content') {
        echo '<div>تخفیف قابل اعمال روی سفارش فعلی: <strong>' . wp_kses_post(wc_price($discount_preview)) . '</strong></div>';
      }
      echo '<div>موجودی کیف پول باشگاه: <strong>' . wp_kses_post(wc_price($cashback_balance)) . '</strong></div>';
      echo '</div>';

      if (($context === 'account' || $context === 'account-content') && !empty($customer->member_code)) {
        $referral_link = add_query_arg('wcp_ref', rawurlencode((string) $customer->member_code), home_url('/'));
        global $wpdb;
        $invite_count = (int) $wpdb->get_var($wpdb->prepare(
          "SELECT COUNT(*) FROM {$this->customers_table} WHERE referred_by_customer_id = %d AND is_deleted = 0",
          (int) $customer->id
        ));
        echo '<div class="woocaplus-referral-box">';
        echo '<div><strong>دعوت دوستان</strong></div>';
        echo '<p>این لینک مخصوص دعوت کاربران همین فروشگاه است. پس از عضویت دوست شما، معرف به‌صورت قطعی ثبت می‌شود.</p>';
        echo '<div class="woocaplus-loyalty-actions">';
        echo '<input class="woocaplus-loyalty-input woocaplus-referral-link" type="text" readonly dir="ltr" value="' . esc_attr($referral_link) . '">';
        echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary woocaplus-copy-referral-btn">کپی لینک دعوت</button>';
        echo '</div>';
        echo '<div>تعداد دوستان ثبت‌شده: <strong>' . esc_html(number_format_i18n($invite_count)) . '</strong></div>';
        echo '</div>';
      }
    }

    if ($can_show_discount_action || $can_show_cashback_action) {
      echo '<div class="woocaplus-loyalty-actions">';
      if ($can_show_discount_action) {
        if ($used_points > 0) {
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-light woocaplus-remove-points-btn">حذف تخفیف امتیاز</button>';
        } else {
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary woocaplus-apply-points-btn">استفاده از امتیاز</button>';
        }
      }
      if ($can_show_cashback_action) {
        if ($used_cashback) {
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-light woocaplus-remove-cashback-btn">حذف اعتبار کیف پول باشگاه</button>';
        } else {
          echo '<button type="button" class="woocaplus-loyalty-btn woocaplus-loyalty-btn-primary woocaplus-apply-cashback-btn">استفاده از کیف پول باشگاه</button>';
        }
      }
      echo '</div>';
    }

    echo '</div>';
    return ob_get_clean();
  }

  public function ajax_join_loyalty()
  {
    check_ajax_referer('woocaplus_loyalty_front', 'nonce');
    if (!is_user_logged_in()) {
      wp_send_json_error([
        'message' => 'برای عضویت ابتدا وارد حساب کاربری خود شوید.',
        'login_url' => wp_login_url($this->current_request_url()),
      ], 401);
      return;
    }
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity, true);
    $posted_phone = isset($_POST['phone']) ? $this->normalize_phone(wp_unslash($_POST['phone'])) : '';
    $final_phone  = !empty($identity['phone']) ? $identity['phone'] : $posted_phone;

    if (!$final_phone) {
      wp_send_json_error(['message' => 'برای تکمیل عضویت، شماره موبایل معتبر لازم است.']);
      return;
    }

    if (!$customer) {
      // An unlinked legacy membership can be claimed only by its phone. A row
      // already bound to a different WordPress user is never mutated.
      $phone_customer = $this->get_customer_by_phone($final_phone, true);
      if ($phone_customer) {
        if (!empty($phone_customer->wp_user_id) && (int) $phone_customer->wp_user_id !== (int) $identity['wp_user_id']) {
          wp_send_json_error(['message' => 'این شماره موبایل به حساب کاربری دیگری متصل است.']);
          return;
        }
        $customer = $phone_customer;
      }
    }

    $member = null;
    if ($customer) {
      if ($customer->status === 'active' && !$customer->is_deleted) {
        // A retry/double click is a successful idempotent operation.
        $member = $customer;
      } else {
        $this->reactivate_customer_by_id((int) $customer->id, [
          'wp_user_id' => $identity['wp_user_id'],
          'email'      => $identity['email'],
          'full_name'  => $identity['full_name'],
          'phone'      => $final_phone,
        ]);
      }
    } else {
      $customer = $this->create_customer($final_phone, [
        'wp_user_id' => $identity['wp_user_id'],
        'email'      => $identity['email'],
        'full_name'  => $identity['full_name'],
      ]);
      if (is_wp_error($customer)) {
        wp_send_json_error(['message' => $customer->get_error_message()]);
        return;
      }
    }

    if (WC()->session) {
      WC()->session->set('woocaplus_loyalty_phone', $final_phone);
    }

    if (!empty($identity['wp_user_id'])) {
      update_user_meta($identity['wp_user_id'], 'billing_phone', $final_phone);
      if (!empty($identity['email'])) {
        update_user_meta($identity['wp_user_id'], 'billing_email', $identity['email']);
      }
    }

    // Welcome campaign is triggered from create_customer() for brand-new members.
    // Reactivated members intentionally do not re-trigger welcome.

    $member = $member ?: $this->find_customer_for_identity($identity);
    if (!$member || $member->status !== 'active' || $member->is_deleted) {
      wp_send_json_error(['message' => 'ثبت عضویت تأیید نشد. لطفاً دوباره تلاش کنید.'], 500);
      return;
    }

    $member_tier = $this->resolve_tier_for_points((int) $member->total_points);
    wp_send_json_success([
      'message' => 'عضویت در باشگاه مشتریان با موفقیت انجام شد.',
      'member' => [
        'joined_at' => $member->joined_at,
        'total_points' => (int) $member->total_points,
        'usable_points' => (int) $member->usable_points,
        'level' => !empty($member_tier['name']) ? $member_tier['name'] : 'بدون سطح',
        'wallet_balance' => (float) ($member->cashback_balance ?? 0),
      ],
    ]);
  }

  public function ajax_apply_points()
  {
    check_ajax_referer('woocaplus_loyalty_front', 'nonce');
    if (!WC()->cart) {
      wp_send_json_error(['message' => 'سبد خرید در دسترس نیست.']);
      return;
    }
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    if (!$customer) {
      wp_send_json_error(['message' => 'ابتدا باید عضو باشگاه مشتریان باشید.']);
      return;
    }
    $usable_points = $this->calculate_usable_points((int) $customer->usable_points);
    if ($usable_points <= 0) {
      wp_send_json_error(['message' => 'امتیاز قابل استفاده ندارید.']);
      return;
    }
    WC()->session->set('woocaplus_used_points', $usable_points);
    if (!empty($customer->phone)) {
      WC()->session->set('woocaplus_loyalty_phone', $this->normalize_phone($customer->phone));
    }
    wp_send_json_success(['message' => 'تخفیف امتیاز اعمال شد.']);
  }

  public function ajax_remove_points()
  {
    check_ajax_referer('woocaplus_loyalty_front', 'nonce');
    if (WC()->session) {
      WC()->session->__unset('woocaplus_used_points');
      WC()->session->__unset('woocaplus_effective_used_points');
    }
    wp_send_json_success(['message' => 'تخفیف حذف شد.']);
  }

  public function ajax_apply_cashback()
  {
    check_ajax_referer('woocaplus_loyalty_front', 'nonce');
    if (!WC()->cart) {
      wp_send_json_error(['message' => 'سبد خرید در دسترس نیست.']);
      return;
    }
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    if (!$customer) {
      wp_send_json_error(['message' => 'ابتدا باید عضو باشگاه مشتریان باشید.']);
      return;
    }
    if ((float) ($customer->cashback_balance ?? 0) <= 0) {
      wp_send_json_error(['message' => 'موجودی کیف پول باشگاه ندارید.']);
      return;
    }
    WC()->session->set('woocaplus_used_cashback', true);
    if (!empty($customer->phone)) {
      WC()->session->set('woocaplus_loyalty_phone', $this->normalize_phone($customer->phone));
    }
    wp_send_json_success(['message' => 'اعتبار کیف پول باشگاه اعمال شد.']);
  }

  public function ajax_remove_cashback()
  {
    check_ajax_referer('woocaplus_loyalty_front', 'nonce');
    if (WC()->session) {
      WC()->session->__unset('woocaplus_used_cashback');
      WC()->session->__unset('woocaplus_effective_used_cashback');
    }
    wp_send_json_success(['message' => 'استفاده از کیف پول باشگاه لغو شد.']);
  }

  public function apply_points_discount($cart)
  {
    if (is_admin() && !defined('DOING_AJAX')) {
      return;
    }
    if (!$cart || !($cart instanceof WC_Cart) || !WC()->session) {
      return;
    }
    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT)) {
      return;
    }

    $used_points = (int) WC()->session->get('woocaplus_used_points', 0);
    if ($used_points <= 0) {
      return;
    }

    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    if (!$customer) {
      WC()->session->__unset('woocaplus_used_points');
      return;
    }

    $usable_points = $this->calculate_usable_points((int) $customer->usable_points);
    $used_points   = min($used_points, $usable_points);

    // تخفیف بر اساس سطح مشتری (که از مجموع امتیازش تعیین می‌شود) محاسبه
    // می‌شود؛ اگر سطحی مطابقت نداشت یا پاداش تخفیف نداشت، به تبدیل ساده
    // امتیاز مصرفی به مبلغ برمی‌گردیم.
    $cart_amount   = (float) $cart->get_subtotal();
    $reward_amount = $this->resolve_reward_discount((int) $customer->total_points, $cart_amount);
    $discount      = $reward_amount !== null
      ? $reward_amount
      : WoocaPlus_Loyalty_Settings::calculate_points_money($used_points);

    if ($used_points <= 0 || $discount <= 0) {
      WC()->session->__unset('woocaplus_used_points');
      WC()->session->__unset('woocaplus_effective_used_points');
      return;
    }

    // مقدار کلمپ‌شده در کلید جداگانه‌ای ذخیره می‌شود (نه روی
    // woocaplus_used_points) تا اگر مبلغ سبد خرید موقتاً کم شود
    // (مثلاً با کوپن)، امتیاز اصلی انتخابی کاربر از بین نرود و با
    // افزایش دوباره‌ی سبد قابل بازیابی باشد. مقدار مؤثر (همین کلمپ‌شده)
    // همان چیزی است که واقعاً در فی اعمال شده و باید هنگام ثبت سفارش
    // ملاک کسر امتیاز قرار گیرد.
    WC()->session->set('woocaplus_effective_used_points', $used_points);
    $cart->add_fee('تخفیف امتیاز باشگاه مشتریان', -1 * (float) $discount, false);
  }

  /**
   * اعمال اعتبار کیف پول باشگاه مشتریان (کش‌بک) به‌عنوان یک فی جدا از تخفیف
   * امتیاز، تا کاربر بتواند هم‌زمان از هر دو استفاده کند. کل موجودی کش‌بک
   * یک‌جا مصرف می‌شود (مشابه رفتار «استفاده از امتیاز») و هیچ‌گاه از مبلغ
   * باقی‌مانده‌ی سبد (بعد از تخفیف امتیاز) بیشتر نمی‌شود.
   */
  /** Apply the persisted tier discount from CRM, once per cart calculation. */
  public function apply_permanent_discount($cart)
  {
    if ((is_admin() && !defined('DOING_AJAX')) || !$cart || !($cart instanceof WC_Cart) || !WC()->session) return;
    $config = get_option(WoocaPlus_Loyalty_Settings::OPTION_PERMANENT_DISCOUNT, []);
    if (!is_array($config) || ($config['status'] ?? 'paused') !== 'active') return;
    if (($config['combinable'] ?? false) !== true && method_exists($cart, 'get_applied_coupons') && count((array) $cart->get_applied_coupons()) > 0) return;
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    if (!$customer) return;
    $tier = $this->resolve_tier_for_points((int) $customer->total_points);
    $level = strtolower(trim((string) ($tier['name'] ?? $customer->level ?? '')));
    $aliases = ['bronze' => ['bronze', 'برنزی'], 'silver' => ['silver', 'نقره‌ای', 'نقره ای'], 'gold' => ['gold', 'طلایی'], 'diamond' => ['diamond', 'الماسی']];
    $matched = null;
    foreach ($aliases as $key => $names) if (in_array($level, $names, true)) { $matched = $key; break; }
    if (!$matched || empty($config['targetLevels'][$matched])) return;
    $percent = min(100, max(0, (float) ($config['discountByLevel'][$matched] ?? 0)));
    if ($percent <= 0) return;
    $eligible_subtotal = 0.0;
    foreach ($cart->get_cart() as $item) {
      if (empty($item['data']) || !is_object($item['data'])) continue;
      if (($config['categoryScope'] ?? 'all') === 'exclude_sale' && $item['data']->is_on_sale()) continue;
      $line_subtotal = isset($item['line_subtotal']) ? (float) $item['line_subtotal'] : 0.0;
      $eligible_subtotal += max(0.0, $line_subtotal);
    }
    $amount = min($eligible_subtotal, $eligible_subtotal * $percent / 100);
    if ($amount > 0) $cart->add_fee('تخفیف دائمی عضویت', -$amount, false);
  }

  public function apply_smart_bundle_discount($cart)
  {
    if (is_admin() && !defined('DOING_AJAX')) return;
    if (!$cart || !($cart instanceof WC_Cart)) return;
    $bundles = $this->get_synced_smart_bundles();
    if (!is_array($bundles)) return;
    $ids = [];
    foreach ($cart->get_cart() as $item) if (!empty($item['product_id'])) $ids[(int) $item['product_id']] = true;
    foreach ($bundles as $bundle) {
      $source = (int) ($bundle['sourceProductId'] ?? 0);
      $items = is_array($bundle['bundledProducts'] ?? null) ? $bundle['bundledProducts'] : [];
      $required = array_filter(array_map(static fn($item) => (int) ($item['id'] ?? 0), $items));
      if (!$source || !$required || !isset($ids[$source]) || count(array_filter($required, static fn($id) => isset($ids[$id]))) !== count(array_unique($required))) continue;
      $percent = min(90, max(0, (float) ($bundle['discountPercent'] ?? 0)));
      if ($percent <= 0) continue;
      $base = (float) $cart->get_subtotal();
      $amount = $base * $percent / 100;
      if ($amount > 0) { $cart->add_fee('تخفیف باندل هوشمند', -$amount, false); return; }
    }
  }

  public function render_smart_bundle()
  {
    if (!function_exists('is_product') || !is_product()) return;
    global $product;
    if (!$product) return;
    $bundles = $this->get_synced_smart_bundles();
    if (!is_array($bundles)) return;
    foreach ($bundles as $bundle) {
      if ((int) ($bundle['sourceProductId'] ?? 0) !== (int) $product->get_id()) continue;
      $items = is_array($bundle['bundledProducts'] ?? null) ? $bundle['bundledProducts'] : [];
      $links = [];
      $add_lines = [['id' => (int) $product->get_id(), 'quantity' => 1]];
      foreach ($items as $item) {
        $id = (int) ($item['id'] ?? 0);
        $linked = $id > 0 ? wc_get_product($id) : false;
        if (!$linked || !$linked->is_purchasable() || !$linked->is_in_stock()) continue;
        $quantity = min(99, max(1, (int) ($item['quantity'] ?? 1)));
        $add_lines[] = ['id' => $id, 'quantity' => $quantity];
        $links[] = '<a href="' . esc_url(get_permalink($id)) . '">' . esc_html($item['name'] ?? $linked->get_name()) . '</a>';
      }
      if (!$links) return;
      $bundle_key = 'woocaplus_bundle_' . absint($product->get_id());
      if (!empty($bundle['id'])) $this->api_client->track_smart_bundle($bundle['id'], 'impression');
      $lines_json = wp_json_encode($add_lines);
      $cart_url = esc_url(wc_get_cart_url());
      echo '<section class="woocaplus-smart-bundle" style="margin:20px 0;padding:16px;border:1px solid #dff2d6;border-radius:14px;background:#f7fff4;direction:rtl"><strong>پیشنهاد خرید مکمل</strong><p style="margin:8px 0">این محصول را می‌توانید با ' . implode('، ', $links) . ' تهیه کنید.</p><button type="button" class="button" id="' . esc_attr($bundle_key) . '">افزودن همه به سبد</button><script>(function(){var b=document.getElementById(' . wp_json_encode($bundle_key) . ');if(!b)return;b.addEventListener("click",function(){var lines=' . esc_js($lines_json) . ';b.disabled=true;Promise.all(lines.map(function(line){var data=new URLSearchParams();data.set("action","woocommerce_add_to_cart");data.set("product_id",line.id);data.set("quantity",line.quantity);return fetch(' . wp_json_encode(admin_url('admin-ajax.php')) . ',{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded; charset=UTF-8"},body:data.toString()});})).then(function(){window.location.href=' . wp_json_encode($cart_url) . ';}).catch(function(){b.disabled=false;});});})();</script></section>';
      return;
    }
  }

  public function ajax_bundle_add_all()
  {
    $id = sanitize_text_field(wp_unslash($_POST['bundle_id'] ?? ''));
    if ($id) $this->api_client->track_smart_bundle($id, 'addAll');
    wp_send_json_success();
  }

  /**
   * Pull the latest CRM bundle configuration for storefront requests.
   * The cron remains the durable sync path; this short cache makes a newly
   * saved/edited bundle visible immediately without an admin-only action.
   */
  private function get_synced_smart_bundles()
  {
    $bundles = get_option('woocaplus_smart_bundles', []);
    if (!is_array($bundles)) $bundles = [];
    if (get_transient('woocaplus_smart_bundles_refresh_lock')) return $bundles;
    set_transient('woocaplus_smart_bundles_refresh_lock', 1, 60);
    $remote = $this->api_client->get_smart_bundles();
    if (is_array($remote) && !empty($remote['success']) && is_array($remote['bundles'] ?? null)) {
      $bundles = $remote['bundles'];
      update_option('woocaplus_smart_bundles', $bundles, false);
    }
    return $bundles;
  }

  public function apply_cashback_discount($cart)
  {
    if (is_admin() && !defined('DOING_AJAX')) {
      return;
    }
    if (!$cart || !($cart instanceof WC_Cart) || !WC()->session) {
      return;
    }
    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT)) {
      return;
    }

    $used_cashback = (bool) WC()->session->get('woocaplus_used_cashback', false);
    if (!$used_cashback) {
      return;
    }

    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    if (!$customer) {
      WC()->session->__unset('woocaplus_used_cashback');
      return;
    }

    $cashback_balance = (float) ($customer->cashback_balance ?? 0);
    if ($cashback_balance <= 0) {
      WC()->session->__unset('woocaplus_used_cashback');
      WC()->session->__unset('woocaplus_effective_used_cashback');
      return;
    }

    // مبلغ قابل کسر نباید از مانده‌ی فعلی سبد (بعد از فی‌های قبلی مثل تخفیف
    // امتیاز) بیشتر شود.
    $remaining = (float) $cart->get_subtotal();
    foreach ($cart->get_fees() as $fee) {
      $remaining += (float) $fee->amount;
    }
    $remaining = max(0, $remaining);

    $effective_cashback = min($cashback_balance, $remaining);
    if ($effective_cashback <= 0) {
      WC()->session->__unset('woocaplus_used_cashback');
      WC()->session->__unset('woocaplus_effective_used_cashback');
      return;
    }

    WC()->session->set('woocaplus_effective_used_cashback', $effective_cashback);
    $cart->add_fee('استفاده از کیف پول باشگاه', -1 * $effective_cashback, false);
  }

  /**
   * فعال‌سازی ارسال رایگان بر اساس سطح مشتری فعلی (سبد خرید/سشن)، اگر آن
   * سطح پاداش «ارسال رایگان» داشته باشد. اگر مشتری شناسایی نشود یا سطحی
   * مطابقت نداشته باشد، تصمیم پیش‌فرض ووکامرس ($is_available) دست‌نخورده
   * می‌ماند (سایر روش‌های ارسال رایگان همچنان کار می‌کنند).
   */
  public function maybe_enable_free_shipping($is_available, $package)
  {
    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT)) {
      return $is_available;
    }

    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    if (!$customer) {
      return $is_available;
    }

    $tier = $this->resolve_tier_for_points((int) $customer->total_points);
    if ($tier && $this->get_tier_reward($tier, 'free_shipping')) {
      return true;
    }

    return $is_available;
  }

  /**
   * ✅ اتصال اطلاعات به سفارش - با ذخیره کامل
   */
  public function attach_points_to_order($order, $data)
  {
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);
    $phone = !empty($data['billing_phone']) ? $this->normalize_phone($data['billing_phone']) : '';

    if ($customer) {
      $order->update_meta_data('_woocaplus_member_code', $customer->member_code);
      if (!empty($customer->phone)) {
        $phone = $this->normalize_phone($customer->phone);
      }
    }
    if ($phone) {
      $order->update_meta_data('_woocaplus_loyalty_phone', $phone);
    }

    $used_points = 0;
    $discount_amount = 0;

    // مبلغ تخفیف واقعی از فی سبد خرید خوانده می‌شود
    if (WC()->cart) {
      foreach (WC()->cart->get_fees() as $fee) {
        if (isset($fee->name) && $fee->name === 'تخفیف امتیاز باشگاه مشتریان') {
          $discount_amount = -1 * (float) $fee->amount;
          break;
        }
      }
    }

    // منبع درست «امتیاز مصرفی» مقدار مؤثر (کلمپ‌شده بر اساس سبد فعلی) است
    // که در apply_points_discount محاسبه و روی همین فی اعمال شده؛
    // نه مقدار خام انتخابی کاربر و نه معکوسِ مبلغ تخفیف (که با پاداش
    // درصدی/ثابت رابطه خطی با امتیاز ندارد).
    $used_points = WC()->session
      ? (int) WC()->session->get(
          'woocaplus_effective_used_points',
          WC()->session->get('woocaplus_used_points', 0)
        )
      : 0;

    // اگر مبلغ تخفیف از فی خوانده نشد، به تبدیل ساده برمی‌گردیم
    if ($discount_amount <= 0 && $used_points > 0) {
      $discount_amount = WoocaPlus_Loyalty_Settings::calculate_points_money($used_points);
    }

    // اگر امتیاز در سشن نبود، تنها به‌عنوان آخرین راه از مبلغ تخمین می‌زنیم؛
    // این تبدیل خطی فقط وقتی درست است که پاداش درصدی/بازه‌ای تعریف نشده باشد،
    // چون در آن صورت مبلغ تخفیف با امتیاز رابطه خطی ندارد و قابل حدس نیست.
    if ($used_points <= 0 && $discount_amount > 0) {
      if (!$this->has_any_discount_tier()) {
        $used_points = WoocaPlus_Loyalty_Settings::money_to_points($discount_amount);
      }
    }

    if ($used_points > 0) {
      $order->update_meta_data('_woocaplus_points_used', $used_points);
      $order->update_meta_data('_woocaplus_points_discount', $discount_amount);
      $order->update_meta_data('_woocaplus_loyalty_discount_applied', 'yes');
      // ✅ ذخیره مهم!
      $order->save();
    }

    // مبلغ واقعی مصرف‌شده از کیف پول کش‌بک، از مقدار مؤثر (کلمپ‌شده‌ی) سشن
    // خوانده می‌شود - همان چیزی که واقعاً به‌عنوان فی روی سبد اعمال شده است.
    $used_cashback = WC()->session
      ? (float) WC()->session->get('woocaplus_effective_used_cashback', 0)
      : 0;

    if ($used_cashback > 0) {
      $order->update_meta_data('_woocaplus_cashback_used', $used_cashback);
      $order->save();
    }
  }

  /**
   * ✅ هوک اصلی: پردازش بلافاصله بعد از ثبت سفارش
   * این هوک بعد از ساخت کامل سفارش و ذخیره تمام meta ها اجرا می‌شود
   */
  public function process_order_immediately($order_id, $posted_data, $order)
  {
    // اطمینان از اینکه سفارش کاملاً ذخیره شده
    $this->process_order_loyalty($order_id);
  }

  /**
   * هوک پشتیبان: صفحه تشکر
   */
  public function process_order_on_thankyou($order_id)
  {
    $this->process_order_loyalty($order_id);
  }

  /**
   * ✅ تابع اصلی پردازش - بدون شرط is_paid()
   */
  public function process_order_loyalty($order_id)
  {
    $order = wc_get_order($order_id);
    if (!$order) {
      return;
    }

    // ✅ جلوگیری از پردازش تکراری
    if ($order->get_meta('_woocaplus_loyalty_processed') === 'yes') {
      return;
    }

    // ✅ حذف شرط is_paid() - همه سفارش‌ها باید پردازش شوند
    // فقط سفارش‌های لغو شده یا شکست خورده را رد می‌کنیم
    $status = $order->get_status();
    if (in_array($status, ['cancelled', 'failed', 'refunded'], true)) {
      return;
    }

    $identity = $this->get_order_identity_data($order);
    $customer = $this->find_customer_for_identity($identity, true);

    if (!$customer && empty($identity['phone'])) {
      return;
    }

    if (!$customer) {
      $customer = $this->create_customer($identity['phone'], [
        'wp_user_id' => $identity['wp_user_id'],
        'email'      => $identity['email'],
        'full_name'  => $identity['full_name'],
      ]);
    } else {
      $this->reactivate_customer_by_id((int) $customer->id, [
        'wp_user_id' => $identity['wp_user_id'],
        'email'      => $identity['email'],
        'full_name'  => $identity['full_name'],
        'phone'      => $identity['phone'],
      ]);
      $customer = $this->find_customer_for_identity($identity, true);
    }

    if (!$customer) {
      return;
    }

    // ✅ دریافت امتیاز استفاده شده - با اولویت‌های مختلف
    $used_points = (int) $order->get_meta('_woocaplus_points_used');

    // فالبک 1: از سشن (مقدار مؤثر/کلمپ‌شده که واقعاً روی فی اعمال شده بود)
    if ($used_points <= 0 && WC()->session) {
      $used_points = (int) WC()->session->get(
        'woocaplus_effective_used_points',
        WC()->session->get('woocaplus_used_points', 0)
      );
    }

    // فالبک 2: محاسبه از روی fee سفارش؛ فقط زمانی معتبر است که پاداش
    // درصدی/بازه‌ای تعریف نشده باشد، چون در غیر این صورت تبدیل خطی مبلغ
    // به امتیاز نادرست است (رابطه‌ی مبلغ-امتیاز در پاداش درصدی خطی نیست).
    if ($used_points <= 0) {
      if (!$this->has_any_discount_tier()) {
        foreach ($order->get_fees() as $fee) {
          if ($fee->get_name() === 'تخفیف امتیاز باشگاه مشتریان') {
            $discount_amount = -1 * (float) $fee->get_total();
            if ($discount_amount > 0) {
              $used_points = WoocaPlus_Loyalty_Settings::money_to_points($discount_amount);
              break;
            }
          }
        }
      }
    }

    $earned_points = (int) apply_filters(
      'woocaplus_order_earn_points',
      $this->calculate_order_earn_points($order),
      $order,
      $customer
    );
    $current_total  = (int) $customer->total_points;
    $current_usable = (int) $customer->usable_points;
    $current_cashback = (float) ($customer->cashback_balance ?? 0);

    $used_points = min($used_points, $current_usable);
    $new_total  = $current_total + $earned_points;
    $new_usable = max(0, $current_usable - $used_points + $earned_points);

    // مبلغ کش‌بک مصرف‌شده در همین سفارش (که به‌عنوان فی روی سبد اعمال شده بود)
    $used_cashback = (float) $order->get_meta('_woocaplus_cashback_used');
    if ($used_cashback <= 0 && WC()->session) {
      $used_cashback = (float) WC()->session->get('woocaplus_effective_used_cashback', 0);
    }
    $used_cashback = min($used_cashback, $current_cashback);

    // کش‌بک کسب‌شده: سطح مشتری بر اساس مجموع امتیاز جدید (بعد از این خرید)
    // تعیین می‌شود و اگر پاداش کش‌بک داشته باشد، درصدی از مبلغ همین سفارش به
    // کیف پول باشگاه مشتریان (جدا از کیف پول/اعتبار ووکامرس) اضافه می‌شود.
    $cashback_earned = 0;
    $tier = $this->resolve_tier_for_points($new_total);
    $cashback_reward = $tier ? $this->get_tier_reward($tier, 'cashback') : null;

    if ($cashback_reward) {
      $percent = isset($cashback_reward['value']) ? (float) $cashback_reward['value'] : 0;
      if ($percent > 0) {
        $cashback_earned = round(((float) $order->get_total()) * ($percent / 100), 2);
      }
    }

    $new_cashback = max(0, $current_cashback - $used_cashback + $cashback_earned);

    // ✅ کسر امتیاز و افزودن کش‌بک بلافاصله
    global $wpdb;
    $wpdb->update(
      $this->customers_table,
      [
        'total_points'          => $new_total,
        'usable_points'         => $new_usable,
        'cashback_balance'      => $new_cashback,
        'loyalty_last_order_at' => current_time('mysql'),
        'local_dirty'           => 1,
        'updated_at'            => current_time('mysql'),
      ],
      ['id' => (int) $customer->id],
      ['%d', '%d', '%f', '%s', '%d', '%s'],
      ['%d']
    );

    // ثبت لاگ کسر امتیاز
    if ($used_points > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'debit',
        -1 * $used_points,
        WoocaPlus_Loyalty_Settings::calculate_points_money($used_points),
        'کسر امتیاز بابت سفارش #' . $order_id
      );
    }

    // ثبت لاگ افزایش امتیاز
    if ($earned_points > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'credit',
        $earned_points,
        0,
        'افزایش امتیاز بابت خرید سفارش #' . $order_id
      );
    }

    // ثبت لاگ مصرف کش‌بک
    if ($used_cashback > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'cashback_debit',
        0,
        -1 * $used_cashback,
        'مصرف کیف پول باشگاه بابت سفارش #' . $order_id
      );
    }

    // ثبت لاگ کش‌بک کسب‌شده
    if ($cashback_earned > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'cashback',
        0,
        $cashback_earned,
        'کیف پول باشگاه سطح ' . ($tier['name'] ?? '') . ' بابت سفارش #' . $order_id
      );
      $order->update_meta_data('_woocaplus_cashback_earned', $cashback_earned);
    }

    if ($used_cashback > 0) {
      $order->update_meta_data('_woocaplus_cashback_used', $used_cashback);
    }

    // ذخیره اطلاعات در سفارش
    $order->update_meta_data('_woocaplus_loyalty_processed', 'yes');
    $order->update_meta_data('_woocaplus_points_used', $used_points);
    $order->update_meta_data('_woocaplus_points_earned', $earned_points);
    $order->update_meta_data('_woocaplus_points_discount', WoocaPlus_Loyalty_Settings::calculate_points_money($used_points));
    $order->update_meta_data('_woocaplus_member_code', $customer->member_code);

    /**
     * Fired after loyalty points/cashback for an order are finalized.
     *
     * @param int         $order_id
     * @param int         $customer_id
     * @param int         $earned_points
     * @param WC_Order    $order
     */
    do_action(
      'woocaplus_order_loyalty_processed',
      $order_id,
      (int) $customer->id,
      $earned_points,
      $order
    );
    if (!empty($customer->phone)) {
      $order->update_meta_data('_woocaplus_loyalty_phone', $customer->phone);
    }
    $order->save();

    // پاک کردن سشن
    if (WC()->session) {
      WC()->session->__unset('woocaplus_used_points');
      WC()->session->__unset('woocaplus_effective_used_points');
      WC()->session->__unset('woocaplus_used_cashback');
      WC()->session->__unset('woocaplus_effective_used_cashback');
    }

    // ✅ لاگ برای debugging
    error_log(sprintf(
      '[WoocaPlus Loyalty] Order #%d processed immediately. Used: %d, Earned: %d, New Balance: %d, Status: %s',
      $order_id,
      $used_points,
      $earned_points,
      $new_usable,
      $status
    ));
  }

  /**
   * ✅ بازگرداندن امتیاز در صورت لغو سفارش
   */
  public function restore_order_points($order_id)
  {
    $order = wc_get_order($order_id);
    if (!$order) {
      return;
    }

    if ($order->get_meta('_woocaplus_loyalty_processed') !== 'yes') {
      return;
    }

    $used_points = (int) $order->get_meta('_woocaplus_points_used');
    $earned_points = (int) $order->get_meta('_woocaplus_points_earned');
    $cashback_earned = (float) $order->get_meta('_woocaplus_cashback_earned');
    $cashback_used = (float) $order->get_meta('_woocaplus_cashback_used');

    if ($used_points <= 0 && $earned_points <= 0 && $cashback_earned <= 0 && $cashback_used <= 0) {
      return;
    }

    $identity = $this->get_order_identity_data($order);
    $customer = $this->find_customer_for_identity($identity, true);

    if (!$customer) {
      return;
    }

    global $wpdb;
    $current_usable = (int) $customer->usable_points;
    $current_total = (int) $customer->total_points;
    $new_total = max(0, $current_total - $earned_points);
    // Earned points may already have been spent; never make the usable balance negative.
    $new_usable = max(0, $current_usable + $used_points - $earned_points);

    // کش‌بک کسب‌شده از این سفارش برداشته و کش‌بک مصرف‌شده در این سفارش
    // برگردانده می‌شود (لغو سفارش هر دو طرف را بی‌اثر می‌کند).
    $current_cashback = (float) ($customer->cashback_balance ?? 0);
    $new_cashback = max(0, $current_cashback - $cashback_earned + $cashback_used);

    $wpdb->update(
      $this->customers_table,
      [
        'total_points'     => $new_total,
        'usable_points'    => $new_usable,
        'cashback_balance' => $new_cashback,
        'local_dirty'      => 1,
        'updated_at'       => current_time('mysql'),
      ],
      ['id' => (int) $customer->id],
      ['%d', '%d', '%f', '%d', '%s'],
      ['%d']
    );

    if ($used_points > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'credit',
        $used_points,
        0,
        'بازگشت امتیاز بابت لغو سفارش #' . $order_id
      );
    }

    if ($cashback_earned > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'cashback_reverse',
        0,
        -1 * $cashback_earned,
        'بازگشت کیف پول باشگاه بابت لغو سفارش #' . $order_id
      );
      $order->update_meta_data('_woocaplus_cashback_earned', 0);
    }

    if ($cashback_used > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'cashback_restore',
        0,
        $cashback_used,
        'بازگشت کیف پول باشگاه مصرف‌شده بابت لغو سفارش #' . $order_id
      );
      $order->update_meta_data('_woocaplus_cashback_used', 0);
    }

    $order->update_meta_data('_woocaplus_loyalty_processed', 'no');
    $order->save();
  }

  /**
   * ✅ نمایش تخفیف باشگاه در فاکتور سفارش
   */
  public function add_loyalty_discount_to_order_total($total_rows, $order, $tax_display)
  {
    $points_used = (int) $order->get_meta('_woocaplus_points_used');
    $discount = (float) $order->get_meta('_woocaplus_points_discount');

    if ($points_used > 0 && $discount > 0) {
      $new_total_rows = [];
      $inserted = false;

      foreach ($total_rows as $key => $row) {
        $new_total_rows[$key] = $row;

        if ($key === 'order_total' && !$inserted) {
          $new_total_rows['woocaplus_loyalty_discount'] = [
            'label' => 'تخفیف باشگاه مشتریان (' . number_format_i18n($points_used) . ' امتیاز):',
            'value' => '-' . wc_price($discount),
          ];
          $inserted = true;
        }
      }

      return $new_total_rows;
    }

    return $total_rows;
  }

  /**
   * ✅ نمایش اطلاعات باشگاه در صفحه سفارش کاربر
   */
  public function display_loyalty_info_on_order_page($order)
  {
    $points_used = (int) $order->get_meta('_woocaplus_points_used');
    $points_earned = (int) $order->get_meta('_woocaplus_points_earned');
    $member_code = $order->get_meta('_woocaplus_member_code');
    $discount = (float) $order->get_meta('_woocaplus_points_discount');

    if ($points_used <= 0 && $points_earned <= 0 && empty($member_code)) {
      return;
    }

    echo '<div class="woocaplus-order-loyalty-info">';
    echo '<h3>اطلاعات باشگاه مشتریان</h3>';
    echo '<table>';

    if (!empty($member_code)) {
      echo '<tr><th>کد عضویت:</th><td>' . esc_html($member_code) . '</td></tr>';
    }

    if ($points_used > 0) {
      echo '<tr><th>امتیاز استفاده شده:</th><td>' . esc_html(number_format_i18n($points_used)) . ' امتیاز</td></tr>';
      echo '<tr><th>تخفیف اعمال شده:</th><td>' . wp_kses_post(wc_price($discount)) . '</td></tr>';
    }

    if ($points_earned > 0) {
      echo '<tr><th>امتیاز کسب شده:</th><td>' . esc_html(number_format_i18n($points_earned)) . ' امتیاز</td></tr>';
    }

    echo '</table>';
    echo '</div>';
  }

  /**
   * ✅ نمایش اطلاعات باشگاه در پنل مدیریت
   */
  public function display_loyalty_info_in_admin($order)
  {
    $points_used = (int) $order->get_meta('_woocaplus_points_used');
    $points_earned = (int) $order->get_meta('_woocaplus_points_earned');
    $member_code = $order->get_meta('_woocaplus_member_code');
    $discount = (float) $order->get_meta('_woocaplus_points_discount');
    $processed = $order->get_meta('_woocaplus_loyalty_processed');

    if ($points_used <= 0 && $points_earned <= 0 && empty($member_code)) {
      return;
    }

    echo '<div class="order_data_column" style="width:100%;margin-top:20px;">';
    echo '<h3>اطلاعات باشگاه مشتریان ووکاپلاس</h3>';
    echo '<div style="background:#f6fff1;padding:15px;border:1px solid #dff2d6;border-radius:8px;">';
    echo '<p><strong>وضعیت پردازش:</strong> ' . ($processed === 'yes' ? 'پردازش شده' : 'پردازش نشده') . '</p>';

    if (!empty($member_code)) {
      echo '<p><strong>کد عضویت:</strong> ' . esc_html($member_code) . '</p>';
    }

    if ($points_used > 0) {
      echo '<p><strong>امتیاز استفاده شده:</strong> ' . esc_html(number_format_i18n($points_used)) . ' امتیاز</p>';
      echo '<p><strong>تخفیف اعمال شده:</strong> ' . wp_kses_post(wc_price($discount)) . '</p>';
    }

    if ($points_earned > 0) {
      echo '<p><strong>امتیاز کسب شده:</strong> ' . esc_html(number_format_i18n($points_earned)) . ' امتیاز</p>';
    }

    echo '</div>';
    echo '</div>';
  }

  public function render_product_points_field()
  {
    woocommerce_wp_text_input([
      'id'                => '_woocaplus_loyalty_product_points',
      'label'             => 'امتیاز خرید باشگاه',
      'description'       => 'مشخص کنید خرید این محصول چند امتیاز به باشگاه مشتریان اضافه کند.',
      'desc_tip'          => true,
      'type'              => 'number',
      'custom_attributes' => [
        'min'  => '0',
        'step' => '1',
      ],
    ]);
  }

  public function save_product_points_field($product)
  {
    if (!isset($_POST['_woocaplus_loyalty_product_points'])) {
      return;
    }
    $points = absint(wp_unslash($_POST['_woocaplus_loyalty_product_points']));
    $product->update_meta_data('_woocaplus_loyalty_product_points', $points);
  }

  public function render_variation_points_field($loop, $variation_data, $variation)
  {
    woocommerce_wp_text_input([
      'id' => '_woocaplus_loyalty_product_points[' . $loop . ']',
      'label' => 'امتیاز خرید باشگاه',
      'value' => $variation->get_meta('_woocaplus_loyalty_product_points'),
      'description' => 'خالی بگذارید تا امتیاز محصول اصلی اعمال شود؛ صفر یعنی این تنوع امتیازی ندارد.',
      'desc_tip' => true,
      'type' => 'number',
      'custom_attributes' => ['min' => '0', 'step' => '1'],
    ]);
  }

  public function save_variation_points_field($variation_id, $loop)
  {
    if (!isset($_POST['_woocaplus_loyalty_product_points'][$loop])) return;
    $variation = wc_get_product($variation_id);
    if ($variation) {
      $variation->update_meta_data('_woocaplus_loyalty_product_points', absint(wp_unslash($_POST['_woocaplus_loyalty_product_points'][$loop])));
      $variation->save();
    }

    if ($earned_points > 0) {
      $this->insert_log(
        (int) $customer->id,
        $order_id,
        'debit',
        -1 * $earned_points,
        0,
        'بازگشت امتیاز کسب‌شده بابت لغو سفارش #' . $order_id
      );
      $order->update_meta_data('_woocaplus_points_earned', 0);
    }
  }

  public function add_variation_points_data($data, $product, $variation)
  {
    $data['woocaplus_earn_points'] = $this->get_product_earn_points($variation);
    return $data;
  }

  /** Shared rule for storefront messaging and final order awards. */
  public function get_product_earn_points($product)
  {
    if (!$product || !($product instanceof WC_Product)) return 0;
    if (!WoocaPlus_Loyalty_Settings::earning_enabled()) return 0;
    $parent_id = $product->is_type('variation') ? $product->get_parent_id() : 0;
    if ($product->get_meta('_woocaplus_loyalty_points_excluded') === 'yes'
      || ($parent_id && get_post_meta($parent_id, '_woocaplus_loyalty_points_excluded', true) === 'yes')) return 0;

    $category_product_id = $parent_id ?: $product->get_id();
    foreach ((array) wp_get_post_terms($category_product_id, 'product_cat', ['fields' => 'ids']) as $term_id) {
      if (get_term_meta($term_id, '_woocaplus_loyalty_points_excluded', true) === 'yes') return 0;
    }

    $raw = $product->get_meta('_woocaplus_loyalty_product_points', true);
    if ($raw === '' && $parent_id) $raw = get_post_meta($parent_id, '_woocaplus_loyalty_product_points', true);
    return max(0, absint($raw));
  }

  /**
   * نمایش تخفیف ویژه اعضا باشگاه در صفحه محصول (قبل از خرید).
   * مبلغ تخفیف بر اساس سطح عضویت کاربر و درصد تخفیف سطح محاسبه می‌شود.
   */
  public function render_product_club_discount()
  {
    global $product;
    if (!$product || !($product instanceof WC_Product)) {
      return;
    }

    $price = (float) $product->get_price();
    if ($price <= 0) {
      return;
    }

    $percent = $this->resolve_product_club_discount_percent();
    if ($percent <= 0) {
      return;
    }

    $discount_amount = $price * ($percent / 100);
    if ($discount_amount <= 0) {
      return;
    }

    $formatted = function_exists('wc_price')
      ? wp_strip_all_tags(wc_price($discount_amount))
      : number_format_i18n($discount_amount) . ' تومان';

    echo '<div class="woocaplus-product-club-discount" style="margin:8px 0 12px;font-size:14px;font-weight:600;color:#15803d;">';
    echo 'تخفیف ویژه اعضا باشگاه : ' . esc_html($formatted);
    echo '</div>';
  }

  /**
   * درصد تخفیف دائمی برای کاربر فعلی (یا کمینه سطح تعریف‌شده برای مهمان).
   */
  private function resolve_product_club_discount_percent()
  {
    $identity = $this->get_current_identity_data();
    $customer = $this->find_customer_for_identity($identity);

    if ($customer && isset($customer->total_points)) {
      $tier = $this->resolve_tier_for_points((int) $customer->total_points);
      if ($tier) {
        $reward = $this->get_tier_reward($tier, 'discount');
        if ($reward && isset($reward['value']) && (float) $reward['value'] > 0) {
          return (float) $reward['value'];
        }
      }
    }

    // اگر کاربر سطح نداشت، اولین سطح دارای پاداش تخفیف را برای نمایش پیش‌نمایش نشان بده
    $tiers = get_option(WoocaPlus_Loyalty_Settings::OPTION_TIERS, []);
    if (!is_array($tiers) || empty($tiers)) {
      return 0;
    }

    $best = 0;
    foreach ($tiers as $tier) {
      $reward = $this->get_tier_reward($tier, 'discount');
      if ($reward && isset($reward['value'])) {
        $best = max($best, (float) $reward['value']);
      }
    }

    // برای مهمان فقط اگر حداقل یک تخفیف سطح تعریف شده باشد، کمترین درصد مثبت را نشان بده
    if (!$customer) {
      $min = null;
      foreach ($tiers as $tier) {
        $reward = $this->get_tier_reward($tier, 'discount');
        if ($reward && isset($reward['value']) && (float) $reward['value'] > 0) {
          $val = (float) $reward['value'];
          $min = $min === null ? $val : min($min, $val);
        }
      }
      return $min !== null ? $min : 0;
    }

    return $best > 0 ? $best : 0;
  }

  public function render_product_points_front()
  {
    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_PRODUCT_POINTS)) {
      return;
    }
    global $product;
    if (!$product || !($product instanceof WC_Product)) {
      return;
    }
    $points = $this->get_product_earn_points($product);
    if ($points > 0 || $product->is_type('variable')) {
      echo '<div class="woocaplus-product-points"' . ($points > 0 ? '' : ' style="display:none"') . ' data-default-points="' . esc_attr($points) . '">با خرید این محصول <span class="woocaplus-product-points__value">' . esc_html(number_format_i18n($points)) . '</span> امتیاز باشگاه دریافت می‌کنید</div>';
      $this->render_variation_points_script();
    }
  }

  public function render_product_points_loop()
  {
    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_PRODUCT_POINTS)) {
      return;
    }
    global $product;
    if (!$product || !($product instanceof WC_Product) || is_product()) {
      return;
    }
    $points = $this->get_product_earn_points($product);
    if ($points > 0) {
      echo '<div class="woocaplus-product-points woocaplus-product-points--loop">امتیاز خرید: ' . esc_html(number_format_i18n($points)) . '</div>';
    }
  }

  private function get_current_identity_data()
  {
    $user_id = is_user_logged_in() ? get_current_user_id() : 0;
    $user    = $user_id ? get_userdata($user_id) : null;
    $billing_phone = '';
    $billing_email = '';
    $full_name     = '';

    if (function_exists('WC') && WC()->customer) {
      $billing_phone = WC()->customer->get_billing_phone();
      $billing_email = WC()->customer->get_billing_email();
      $full_name     = trim(WC()->customer->get_billing_first_name() . ' ' . WC()->customer->get_billing_last_name());
    }

    if (!$billing_phone && $user_id) {
      $billing_phone = get_user_meta($user_id, 'billing_phone', true);
    }
    if (!$billing_email && $user && !empty($user->user_email)) {
      $billing_email = $user->user_email;
    }
    if (!$full_name && $user_id) {
      $full_name = trim(get_user_meta($user_id, 'first_name', true) . ' ' . get_user_meta($user_id, 'last_name', true));
    }
    if (!$full_name && $user && !empty($user->display_name)) {
      $full_name = $user->display_name;
    }

    return [
      'wp_user_id'   => $user_id ? absint($user_id) : 0,
      'email'        => sanitize_email($billing_email),
      'full_name'    => sanitize_text_field($full_name),
      'display_name' => $user && !empty($user->display_name) ? sanitize_text_field($user->display_name) : '',
      'phone'        => $this->normalize_phone($billing_phone),
    ];
  }

  private function get_order_identity_data($order)
  {
    return [
      'wp_user_id'   => absint($order->get_customer_id()),
      'email'        => sanitize_email($order->get_billing_email()),
      'full_name'    => sanitize_text_field(trim($order->get_billing_first_name() . ' ' . $order->get_billing_last_name())),
      'display_name' => '',
      'phone'        => $this->normalize_phone($order->get_billing_phone()),
    ];
  }

  private function find_customer_for_identity($identity, $include_deleted = false)
  {
    global $wpdb;
    $where = $include_deleted ? '' : " AND is_deleted = 0 AND status = 'active' ";

    if (!empty($identity['wp_user_id'])) {
      $row = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM {$this->customers_table} WHERE wp_user_id = %d {$where} LIMIT 1",
        absint($identity['wp_user_id'])
      ));
      if ($row) return $row;
      // A logged-in member is identified by the immutable WordPress user ID.
      // Never fall back to mutable email, name, or a phone owned by another account.
      return null;
    }
    if (!empty($identity['email'])) {
      $row = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM {$this->customers_table} WHERE email = %s {$where} LIMIT 1",
        sanitize_email($identity['email'])
      ));
      if ($row) return $row;
    }
    if (!empty($identity['full_name'])) {
      $row = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM {$this->customers_table} WHERE full_name = %s {$where} LIMIT 1",
        sanitize_text_field($identity['full_name'])
      ));
      if ($row) return $row;
    }
    if (!empty($identity['display_name'])) {
      $row = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM {$this->customers_table} WHERE full_name = %s {$where} LIMIT 1",
        sanitize_text_field($identity['display_name'])
      ));
      if ($row) return $row;
    }
    if (!empty($identity['phone'])) {
      return $this->get_customer_by_phone($identity['phone'], $include_deleted);
    }
    return null;
  }

  private function calculate_usable_points($balance)
  {
    if (!WC()->cart) return 0;
    $balance     = max(0, absint($balance));
    $cart_amount = (float) WC()->cart->get_subtotal();
    if ($balance <= 0 || $cart_amount <= 0) return 0;
    $max_by_cart = WoocaPlus_Loyalty_Settings::money_to_points($cart_amount);
    return max(0, min($balance, $max_by_cart));
  }

  /**
   * آیا حداقل یک سطح با پاداش «تخفیف» تعریف شده؟ برای تشخیص این‌که آیا
   * تبدیل خطی امتیاز<->مبلغ ایمن است یا نه (چون تخفیف درصدی رابطه‌ی خطی
   * با امتیاز ندارد).
   */
  private function has_any_discount_tier()
  {
    $tiers = get_option(WoocaPlus_Loyalty_Settings::OPTION_TIERS, []);
    if (empty($tiers) || !is_array($tiers)) {
      return false;
    }

    foreach ($tiers as $tier) {
      if ($this->get_tier_reward($tier, 'discount')) {
        return true;
      }
    }

    return false;
  }

  /**
   * سطحی که مجموع امتیاز مشتری (total_points) در بازه‌ی آن قرار می‌گیرد را
   * از بین سطح‌های همگام‌شده از پنل (OPTION_TIERS) پیدا می‌کند. اگر چند سطح
   * هم‌پوشانی داشته باشند، بالاترین priority برنده است.
   *
   * @param int $total_points مجموع امتیاز مشتری
   * @return array|null آرایه‌ی سطح منطبق یا null
   */
  private function resolve_tier_for_points($total_points)
  {
    $tiers = get_option(WoocaPlus_Loyalty_Settings::OPTION_TIERS, []);
    if (empty($tiers) || !is_array($tiers)) {
      return null;
    }

    $total_points = max(0, absint($total_points));
    $matched = null;

    foreach ($tiers as $tier) {
      if (!is_array($tier)) {
        continue;
      }

      $from = isset($tier['fromPoints']) ? (int) $tier['fromPoints'] : 0;
      $to   = isset($tier['toPoints']) ? (int) $tier['toPoints'] : 0;

      if ($total_points < $from || $total_points > $to) {
        continue;
      }

      if ($matched === null || (int) ($tier['priority'] ?? 0) > (int) ($matched['priority'] ?? 0)) {
        $matched = $tier;
      }
    }

    return $matched;
  }

  /**
   * از میان پاداش‌های یک سطح، پاداشی با نوع مشخص را برمی‌گرداند (یا null).
   */
  private function get_tier_reward($tier, $type)
  {
    if (!is_array($tier) || empty($tier['rewards']) || !is_array($tier['rewards'])) {
      return null;
    }

    foreach ($tier['rewards'] as $reward) {
      if (is_array($reward) && ($reward['type'] ?? '') === $type) {
        return $reward;
      }
    }

    return null;
  }

  /**
   * محاسبه مبلغ تخفیف بر اساس سطح مشتری (نه امتیاز مصرفی سبد). سطح مشتری از
   * روی مجموع امتیازش (total_points) تعیین می‌شود و اگر پاداش «تخفیف» داشته
   * باشد، درصد آن روی مبلغ سبد اعمال می‌شود.
   *
   * @param int   $total_points مجموع امتیاز مشتری
   * @param float $cart_amount مبلغ سبد خرید
   * @return float|null مبلغ تخفیف یا null اگر سطح/پاداش تخفیفی مطابقت نداشت
   */
  private function resolve_reward_discount($total_points, $cart_amount)
  {
    $tier = $this->resolve_tier_for_points($total_points);
    if (!$tier) {
      return null;
    }

    $discount_reward = $this->get_tier_reward($tier, 'discount');
    if (!$discount_reward) {
      return null;
    }

    $value = isset($discount_reward['value']) ? (float) $discount_reward['value'] : 0;
    if ($value <= 0) {
      return null;
    }

    $cart_amount = max(0, (float) $cart_amount);
    $discount = $cart_amount * ($value / 100);

    // تخفیف هیچ‌گاه از مبلغ سبد خرید بیشتر نمی‌شود
    return (float) min($discount, $cart_amount);
  }

  private function calculate_order_earn_points($order)
  {
    $total = 0;
    foreach ($order->get_items() as $item) {
      $product = $item->get_product();
      if (!$product) continue;
      $points = $this->get_product_earn_points($product);
      $total += $points * (int) $item->get_quantity();
    }
    return max(0, $total);
  }

  /**
   * Ensure a club membership row exists (new insert fires welcome campaigns).
   * Safe to call from REST / other classes without re-binding hooks.
   */
  public static function enroll_club_member($phone, $args = [])
  {
    global $wpdb;
    $phone = self::normalize_phone_static($phone);
    if (!$phone) {
      return null;
    }

    $customers_table = $wpdb->prefix . 'woocaplus_loyalty_customers';
    $exists = $wpdb->get_row($wpdb->prepare(
      "SELECT * FROM {$customers_table} WHERE phone = %s LIMIT 1",
      $phone
    ));

    if ($exists) {
      if (!empty($args['wp_user_id']) && !empty($exists->wp_user_id) && (int) $exists->wp_user_id !== absint($args['wp_user_id'])) {
        return new WP_Error('woocaplus_membership_identity_conflict', 'این شماره موبایل به حساب کاربری دیگری متصل است.');
      }
      $update = [
        'status'      => 'active',
        'is_member'   => 1,
        'is_deleted'  => 0,
        'local_dirty' => 1,
        'updated_at'  => current_time('mysql'),
      ];
      $format = ['%s', '%d', '%d', '%d', '%s'];
      if (!empty($args['wp_user_id'])) {
        $update['wp_user_id'] = absint($args['wp_user_id']);
        $format[] = '%d';
      }
      if (!empty($args['email'])) {
        $update['email'] = sanitize_email($args['email']);
        $format[] = '%s';
      }
      if (!empty($args['full_name'])) {
        $update['full_name'] = sanitize_text_field($args['full_name']);
        $format[] = '%s';
      }
      $wpdb->update($customers_table, $update, ['id' => (int) $exists->id], $format, ['%d']);
      return $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM {$customers_table} WHERE id = %d LIMIT 1",
        (int) $exists->id
      ));
    }

    $now = current_time('mysql');
    $inserted = $wpdb->insert(
      $customers_table,
      [
        'wp_user_id'    => isset($args['wp_user_id']) ? absint($args['wp_user_id']) : 0,
        'phone'         => $phone,
        'email'         => isset($args['email']) ? sanitize_email($args['email']) : '',
        'full_name'     => isset($args['full_name']) ? sanitize_text_field($args['full_name']) : '',
        'member_code'   => 'WCP-' . strtoupper(wp_generate_password(8, false, false)),
        'total_points'  => 0,
        'usable_points' => 0,
        'level'         => 'عادی',
        'status'        => 'active',
        'is_member'     => 1,
        'is_deleted'    => 0,
        'local_dirty'   => 1,
        'joined_at'     => $now,
        'created_at'    => $now,
        'updated_at'    => $now,
      ],
      ['%d', '%s', '%s', '%s', '%s', '%d', '%d', '%s', '%s', '%d', '%d', '%d', '%s', '%s', '%s']
    );

    $created = $wpdb->get_row($wpdb->prepare(
      "SELECT * FROM {$customers_table} WHERE phone = %s LIMIT 1",
      $phone
    ));
    // A simultaneous insert may have lost the unique-phone race. Treat the
    // same account as idempotent, but never overwrite another account's row.
    if ($created && !empty($args['wp_user_id']) && !empty($created->wp_user_id) && (int) $created->wp_user_id !== absint($args['wp_user_id'])) {
      return new WP_Error('woocaplus_membership_identity_conflict', 'این شماره موبایل به حساب کاربری دیگری متصل است.');
    }
    // The phone unique key makes concurrent join attempts idempotent. Only the
    // request that actually inserted the row may fire first-join side effects.
    if ($created && $inserted === 1) {
      do_action('woocaplus_customer_joined', (int) $created->id, $created);
    }
    return $created;
  }

  private static function normalize_phone_static($phone)
  {
    $phone = sanitize_text_field((string) $phone);
    $phone = strtr($phone, ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']);
    $phone = preg_replace('/[^\d+]/', '', $phone);
    if (strpos($phone, '+98') === 0) {
      $phone = '0' . substr($phone, 3);
    } elseif (strpos($phone, '0098') === 0) {
      $phone = '0' . substr($phone, 4);
    } elseif (strpos($phone, '98') === 0 && strlen($phone) === 12) {
      $phone = '0' . substr($phone, 2);
    } elseif (strpos($phone, '9') === 0 && strlen($phone) === 10) {
      $phone = '0' . $phone;
    }
    if (strlen($phone) !== 11 || strpos($phone, '09') !== 0) {
      return '';
    }
    return $phone;
  }

  private function create_customer($phone, $args = [])
  {
    return self::enroll_club_member($phone, $args);
  }

  private function reactivate_customer_by_id($customer_id, $data = [])
  {
    global $wpdb;
    $update = [
      'status'      => 'active',
      'is_member'   => 1,
      'is_deleted'  => 0,
      'local_dirty' => 1,
      'updated_at'  => current_time('mysql'),
    ];
    $format = ['%s', '%d', '%d', '%d', '%s'];
    if (!empty($data['wp_user_id'])) {
      $update['wp_user_id'] = absint($data['wp_user_id']);
      $format[] = '%d';
    }
    if (!empty($data['email'])) {
      $update['email'] = sanitize_email($data['email']);
      $format[] = '%s';
    }
    if (!empty($data['full_name'])) {
      $update['full_name'] = sanitize_text_field($data['full_name']);
      $format[] = '%s';
    }
    if (!empty($data['phone'])) {
      $phone = $this->normalize_phone($data['phone']);
      // Do not overwrite a member's phone with a value already owned by a
      // different loyalty row. This used to fail checkout with a duplicate-key
      // error and leave the member record only partially reactivated.
      $phone_owner_id = $phone ? (int) $wpdb->get_var($wpdb->prepare(
        "SELECT id FROM {$this->customers_table} WHERE phone = %s AND id != %d LIMIT 1",
        $phone,
        absint($customer_id)
      )) : 0;
      if ($phone && $phone_owner_id <= 0) {
        $update['phone'] = $phone;
        $format[] = '%s';
      }
    }
    $wpdb->update(
      $this->customers_table,
      $update,
      ['id' => absint($customer_id)],
      $format,
      ['%d']
    );
  }

  private function get_customer_by_phone($phone, $include_deleted = false)
  {
    global $wpdb;
    $phone = $this->normalize_phone($phone);
    if (!$phone) return null;
    $where = $include_deleted ? '' : " AND is_deleted = 0 AND status = 'active' ";
    return $wpdb->get_row($wpdb->prepare(
      "SELECT * FROM {$this->customers_table} WHERE phone = %s {$where} LIMIT 1",
      $phone
    ));
  }

  private function normalize_phone($phone)
  {
    $phone = sanitize_text_field((string) $phone);
    $phone = strtr($phone, ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']);
    $phone = preg_replace('/[^\d+]/', '', $phone);
    if (strpos($phone, '+98') === 0) {
      $phone = '0' . substr($phone, 3);
    } elseif (strpos($phone, '0098') === 0) {
      $phone = '0' . substr($phone, 4);
    } elseif (strpos($phone, '98') === 0 && strlen($phone) === 12) {
      $phone = '0' . substr($phone, 2);
    } elseif (strpos($phone, '9') === 0 && strlen($phone) === 10) {
      $phone = '0' . $phone;
    }
    if (strlen($phone) !== 11 || strpos($phone, '09') !== 0) {
      return '';
    }
    return $phone;
  }

  private function render_variation_points_script()
  {
    static $rendered = false;
    if ($rendered) return;
    $rendered = true;
    echo '<script>jQuery(function($){var box=$(".woocaplus-product-points");if(!box.length)return;function show(points){points=parseInt(points,10)||0;box.toggle(points>0);box.find(".woocaplus-product-points__value").text(points.toLocaleString("fa-IR"));}$(document).on("found_variation",".variations_form",function(e,variation){show(variation.woocaplus_earn_points);}).on("reset_data hide_variation",".variations_form",function(){show(box.data("default-points"));});});</script>';
  }

  private function current_request_url()
  {
    $scheme = is_ssl() ? 'https' : 'http';
    $host = isset($_SERVER['HTTP_HOST']) ? sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])) : wp_parse_url(home_url(), PHP_URL_HOST);
    $uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '/';
    return esc_url_raw($scheme . '://' . $host . $uri);
  }

  private function insert_log($customer_id, $order_id, $type, $points, $amount, $description)
  {
    global $wpdb;
    $wpdb->insert(
      $this->logs_table,
      [
        'customer_id' => (int) $customer_id,
        'order_id'    => (int) $order_id,
        'type'        => sanitize_text_field($type),
        'points'      => (int) $points,
        'amount'      => (float) $amount,
        'description' => sanitize_textarea_field($description),
        'local_dirty' => 1,
        'created_at'  => current_time('mysql'),
      ],
      ['%d', '%d', '%s', '%d', '%f', '%s', '%d', '%s']
    );
  }
}
