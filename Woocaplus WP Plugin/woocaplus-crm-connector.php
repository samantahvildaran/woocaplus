<?php

/**
 * Plugin Name:       اتصال باشگاه مشتریان ووکاپلاس
 * Plugin URI:        https://woocaplus.ir
 * Description:       اتصال ووکامرس به باشگاه مشتریان ووکاپلاس، مدیریت امتیاز، اعتبار، تخفیف و همگام‌سازی
 * Version:           1.2.11
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Author:            WoocaPlus
 * Author URI:        https://woocaplus.ir
 * Text Domain:       woocaplus-loyalty
 * WC requires at least: 5.0
 * WC tested up to:   9.9
 */

defined('ABSPATH') || exit;

define('WOOCAPLUS_LOYALTY_VERSION', '1.2.11');
define('WOOCAPLUS_LOYALTY_PLUGIN_FILE', __FILE__);
define('WOOCAPLUS_LOYALTY_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('WOOCAPLUS_LOYALTY_PLUGIN_URL', plugin_dir_url(__FILE__));
define('WOOCAPLUS_LOYALTY_IMG_URL', WOOCAPLUS_LOYALTY_PLUGIN_URL . 'images/');

require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-settings.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-security.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-wc-compat.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-api-client.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-order-handler.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-admin-menu.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-ajax-handlers.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-rest-api.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-woocommerce-loyalty.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-club-tracking.php';
require_once WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'includes/class-campaigns.php';

/**
 * فعال‌سازی امن — بدون وابستگی سخت به نسخه خاص ووکامرس.
 */
function woocaplus_loyalty_activate()
{
    add_option('woocaplus_loyalty_token', '');
    add_option('woocaplus_loyalty_server', 'local');
    add_option('woocaplus_loyalty_sync_status', 'disconnected');
    add_option('woocaplus_loyalty_last_sync', '');
    add_option('woocaplus_last_connection_time', '--');
    add_option('woocaplus_last_connection_date', '--');

    add_option('woocaplus_show_join_cart_button', 'yes');
    add_option('woocaplus_show_cart_points_discount', 'yes');
    add_option('woocaplus_show_product_points', 'yes');
    add_option('woocaplus_loyalty_point_value', 0);
    add_option('woocaplus_loyalty_points_unit', 0);
    add_option('woocaplus_loyalty_amount_per_unit', 0);
    add_option('woocaplus_loyalty_rewards', []);
    add_option('woocaplus_loyalty_point_rate', []);

    try {
        if (class_exists('WoocaPlus_WooCommerce_Loyalty')) {
            WoocaPlus_WooCommerce_Loyalty::install_tables();
            if (class_exists('WoocaPlus_Campaigns')) {
                WoocaPlus_Campaigns::install_tables();
            }
            if (class_exists('WoocaPlus_Club_Tracking')) {
                WoocaPlus_Club_Tracking::install_tables();
            }
            update_option('woocaplus_loyalty_db_version', WOOCAPLUS_LOYALTY_VERSION);
        }
    } catch (Throwable $e) {
        // فعال‌سازی نباید به‌خاطر جدول بشکند؛ بعداً در plugins_loaded دوباره تلاش می‌شود.
    }

    if (!wp_next_scheduled('woocaplus_loyalty_auto_sync')) {
        wp_schedule_event(time(), 'woocaplus_five_minutes', 'woocaplus_loyalty_auto_sync');
    }
    if (!wp_next_scheduled('woocaplus_loyalty_config_sync')) {
        wp_schedule_event(time() + 10, 'woocaplus_one_minute', 'woocaplus_loyalty_config_sync');
    }
    if (!wp_next_scheduled('woocaplus_campaigns_daily')) {
        wp_schedule_event(time() + HOUR_IN_SECONDS, 'daily', 'woocaplus_campaigns_daily');
    }
}
register_activation_hook(__FILE__, 'woocaplus_loyalty_activate');

register_deactivation_hook(__FILE__, function () {
    if (function_exists('wp_clear_scheduled_hook')) {
        wp_clear_scheduled_hook('woocaplus_loyalty_auto_sync');
        wp_clear_scheduled_hook('woocaplus_loyalty_config_sync');
        wp_clear_scheduled_hook('woocaplus_loyalty_config_sync_now');
    } else {
        $timestamp = wp_next_scheduled('woocaplus_loyalty_auto_sync');
        if ($timestamp) {
            wp_unschedule_event($timestamp, 'woocaplus_loyalty_auto_sync');
        }
        $config_timestamp = wp_next_scheduled('woocaplus_loyalty_config_sync');
        if ($config_timestamp) {
            wp_unschedule_event($config_timestamp, 'woocaplus_loyalty_config_sync');
        }
    }
    $club_ts = wp_next_scheduled('woocaplus_club_push_abandoned_carts');
    if ($club_ts) {
        wp_unschedule_event($club_ts, 'woocaplus_club_push_abandoned_carts');
    }
    $camp_ts = wp_next_scheduled('woocaplus_campaigns_daily');
    if ($camp_ts) {
        wp_unschedule_event($camp_ts, 'woocaplus_campaigns_daily');
    }
});

add_filter('cron_schedules', function ($schedules) {
    if (!isset($schedules['woocaplus_one_minute'])) {
        $schedules['woocaplus_one_minute'] = [
            'interval' => MINUTE_IN_SECONDS,
            'display'  => 'هر ۱ دقیقه (تنظیمات وفاداری ووکاپلاس)',
        ];
    }
    if (!isset($schedules['woocaplus_five_minutes'])) {
        $schedules['woocaplus_five_minutes'] = [
            'interval' => 5 * MINUTE_IN_SECONDS,
            'display'  => 'هر ۵ دقیقه (ووکاپلاس)',
        ];
    }
    return $schedules;
});

// HPOS + Blocks — قبل از init ووکامرس
add_action('before_woocommerce_init', ['WoocaPlus_WC_Compat', 'declare_features']);

add_action('admin_notices', function () {
    if (!current_user_can('activate_plugins')) {
        return;
    }
    if (!WoocaPlus_WC_Compat::is_woocommerce_active()) {
        echo '<div class="notice notice-error"><p>';
        echo esc_html('افزونه باشگاه مشتریان ووکاپلاس به ووکامرس نیاز دارد. لطفاً ووکامرس را نصب و فعال کنید.');
        echo '</p></div>';
        return;
    }
    if (!WoocaPlus_WC_Compat::is_wc_version_supported()) {
        echo '<div class="notice notice-warning"><p>';
        printf(
            esc_html('ووکاپلاس برای ووکامرس %1$s یا بالاتر بهینه شده است. نسخه فعلی: %2$s'),
            esc_html(WoocaPlus_WC_Compat::MIN_WC_VERSION),
            esc_html(WoocaPlus_WC_Compat::wc_version())
        );
        echo '</p></div>';
    }
});

add_action('plugins_loaded', function () {
    $installed_version = get_option('woocaplus_loyalty_db_version', '');
    if ($installed_version !== WOOCAPLUS_LOYALTY_VERSION && class_exists('WoocaPlus_WooCommerce_Loyalty')) {
        try {
            WoocaPlus_WooCommerce_Loyalty::install_tables();
            if (class_exists('WoocaPlus_Campaigns')) {
                WoocaPlus_Campaigns::install_tables();
            }
            if (class_exists('WoocaPlus_Club_Tracking')) {
                WoocaPlus_Club_Tracking::install_tables();
            }
            update_option('woocaplus_loyalty_db_version', WOOCAPLUS_LOYALTY_VERSION);
        } catch (Throwable $e) {
            // ignore
        }
    }
}, 5);

add_action('plugins_loaded', function () {
    // بخش‌های ادمین/REST حتی بدون ووکامرس لود می‌شوند
    new WoocaPlus_Loyalty_Admin_Menu();
    new WoocaPlus_Loyalty_Ajax_Handlers();
    new WoocaPlus_Loyalty_Rest_API();

    if (!WoocaPlus_WC_Compat::is_woocommerce_active()) {
        return;
    }

    // هوک‌های فروشگاهی بعد از آماده شدن ووکامرس
    new WoocaPlus_Loyalty_Order_Handler();
    new WoocaPlus_WooCommerce_Loyalty();
    new WoocaPlus_Club_Tracking();
    new WoocaPlus_Campaigns();
}, 20);

function woocaplus_ensure_loyalty_sync_schedules()
{
    if (!wp_next_scheduled('woocaplus_loyalty_auto_sync')) {
        wp_schedule_event(time() + 10, 'woocaplus_five_minutes', 'woocaplus_loyalty_auto_sync');
    }

    $config_schedule = function_exists('wp_get_schedule')
        ? wp_get_schedule('woocaplus_loyalty_config_sync')
        : false;

    // نسخه‌های قبلی این event را نداشتند؛ اگر cadence اشتباه باشد نیز اصلاح می‌شود.
    if ($config_schedule !== 'woocaplus_one_minute') {
        if (function_exists('wp_clear_scheduled_hook')) {
            wp_clear_scheduled_hook('woocaplus_loyalty_config_sync');
        }
        wp_schedule_event(time() + 10, 'woocaplus_one_minute', 'woocaplus_loyalty_config_sync');
    }
}
add_action('plugins_loaded', 'woocaplus_ensure_loyalty_sync_schedules', 6);

function woocaplus_record_sync_tombstone($entity, $id)
{
    $journal = get_option('woocaplus_sync_tombstones', []);
    if (!is_array($journal)) {
        $journal = [];
    }
    $journal[] = [
        'entity' => sanitize_key($entity),
        'id' => absint($id),
        'deleted_at' => gmdate('c'),
    ];
    $cutoff = time() - (30 * DAY_IN_SECONDS);
    $journal = array_values(array_filter(array_slice($journal, -5000), function ($row) use ($cutoff) {
        return !empty($row['deleted_at']) && strtotime($row['deleted_at']) >= $cutoff;
    }));
    update_option('woocaplus_sync_tombstones', $journal, false);
}

add_action('deleted_user', function ($user_id) {
    woocaplus_record_sync_tombstone('customers', $user_id);
});
add_action('profile_update', function ($user_id) {
    update_user_meta($user_id, '_woocaplus_source_modified_at', gmdate('Y-m-d H:i:s'));
});
add_action('woocommerce_customer_save_address', function ($user_id) {
    update_user_meta($user_id, '_woocaplus_source_modified_at', gmdate('Y-m-d H:i:s'));
});

// حذف محصول/سفارش کلاسیک
add_action('before_delete_post', function ($post_id, $post = null) {
    if (!$post) {
        $post = get_post($post_id);
    }
    if (!$post) {
        return;
    }
    if ($post->post_type === 'product') {
        woocaplus_record_sync_tombstone('products', $post_id);
    }
    if ($post->post_type === 'shop_order') {
        woocaplus_record_sync_tombstone('orders', $post_id);
    }
}, 10, 2);

// حذف سفارش در حالت HPOS
add_action('woocommerce_before_delete_order', function ($order_id) {
    woocaplus_record_sync_tombstone('orders', $order_id);
}, 10, 1);

/**
 * همگام‌سازی سبک و مستقل تنظیمات Loyalty.
 * صف کامل سفارش/محصول همچنان هر پنج دقیقه اجرا می‌شود، اما tiers و تخفیف
 * دائمی حداکثر هر یک دقیقه refresh می‌شوند.
 */
function woocaplus_sync_loyalty_config($force = false, $client = null, $timeout = 10, $max_age = 45)
{
    if (empty(WoocaPlus_Loyalty_Settings::get_api_token())) {
        return false;
    }

    $last_sync = get_option(WoocaPlus_Loyalty_Settings::OPTION_CONFIG_SYNCED_AT, '');
    $last_timestamp = $last_sync ? strtotime($last_sync) : false;
    if (!$force && $last_timestamp && (current_time('timestamp') - $last_timestamp) < max(1, absint($max_age))) {
        return true;
    }

    $lock_key = 'woocaplus_loyalty_config_sync_lock';
    if (get_transient($lock_key)) {
        return false;
    }

    set_transient($lock_key, 1, 55);

    try {
        if (!$client || !($client instanceof WoocaPlus_Loyalty_API_Client)) {
            $client = new WoocaPlus_Loyalty_API_Client();
        }

        $payload = $client->get_loyalty_payload($timeout);
        if (!is_array($payload) || empty($payload['success'])) {
            update_option('woocaplus_loyalty_config_sync_status', 'failed', false);
            return false;
        }

        if (!WoocaPlus_Loyalty_Settings::save_loyalty_payload($payload)) {
            update_option('woocaplus_loyalty_config_sync_status', 'invalid_payload', false);
            return false;
        }

        $now = current_time('mysql');
        update_option('woocaplus_loyalty_last_sync', $now);
        update_option('woocaplus_loyalty_config_sync_status', 'success', false);
        return true;
    } catch (Throwable $e) {
        // پیام/stack خطا ذخیره نمی‌شود تا اطلاعات داخلی یا حساس نشت نکند.
        update_option('woocaplus_loyalty_config_sync_status', 'exception', false);
        return false;
    } finally {
        delete_transient($lock_key);
    }
}

add_action('woocaplus_loyalty_config_sync', function () {
    woocaplus_sync_loyalty_config(false, null, 10, 45);
});

add_action('woocaplus_loyalty_config_sync_now', function () {
    woocaplus_sync_loyalty_config(false, null, 5, 45);
});

// اگر cron به‌دلیل کم‌ترافیکی عقب افتاده باشد، قبل از اجرای wp-cron یک refresh
// فوری در صف قرار می‌گیرد؛ اجرای loopback غیرمسدودکننده است.
add_action('wp_loaded', function () {
    if (empty(WoocaPlus_Loyalty_Settings::get_api_token())) {
        return;
    }

    $last_sync = get_option(WoocaPlus_Loyalty_Settings::OPTION_CONFIG_SYNCED_AT, '');
    $last_timestamp = $last_sync ? strtotime($last_sync) : false;
    if ($last_timestamp && (current_time('timestamp') - $last_timestamp) < 60) {
        return;
    }

    if (!wp_next_scheduled('woocaplus_loyalty_config_sync_now')) {
        wp_schedule_single_event(time(), 'woocaplus_loyalty_config_sync_now');
    }
}, 1);

add_action('woocaplus_loyalty_auto_sync', function () {
    if (empty(WoocaPlus_Loyalty_Settings::get_api_token())) {
        return;
    }

    $client = new WoocaPlus_Loyalty_API_Client();
    // مسیر کامل پنج‌دقیقه‌ای به‌عنوان fallback، تنظیمات Loyalty را هم refresh می‌کند.
    woocaplus_sync_loyalty_config(true, $client, 10, 0);

    $bundles = $client->get_smart_bundles();
    if (is_array($bundles) && !empty($bundles['success'])) {
        update_option('woocaplus_smart_bundles', is_array($bundles['bundles'] ?? null) ? $bundles['bundles'] : []);
    }
    $offers = $client->get_intent_offers();
    if (is_array($offers) && !empty($offers['success'])) {
        foreach ((array) ($offers['offers'] ?? []) as $offer) {
            $code = strtoupper(sanitize_text_field($offer['code'] ?? ''));
            if (!$code || !class_exists('WC_Coupon') || (function_exists('wc_get_coupon_id_by_code') && wc_get_coupon_id_by_code($code))) continue;
            $expires = !empty($offer['expiresAt']) ? strtotime((string) $offer['expiresAt']) : false;
            if ($expires !== false && $expires <= time()) continue;
            $coupon = new WC_Coupon();
            $coupon->set_code($code);
            $coupon->set_description('پیشنهاد بازگشت ووکاپلاس');
            $coupon->set_discount_type('percent');
            $coupon->set_amount(min(90, max(1, (float) ($offer['discountPercent'] ?? 10))));
            $coupon->set_individual_use(true);
            $coupon->set_usage_limit(1);
            $coupon->set_usage_limit_per_user(1);
            if ($expires !== false) $coupon->set_date_expires($expires);
            $coupon->update_meta_data('_woocaplus_intent_offer', 'yes');
            $coupon->update_meta_data('_woocaplus_intent_customer_id', sanitize_text_field($offer['customerId'] ?? ''));
            $coupon->save();
        }
    }

    // Campaign sync runs via WoocaPlus_Campaigns::sync_campaigns on this same hook.
});

add_filter('woocommerce_coupon_is_valid_for_user', function ($valid, $coupon, $user) {
    if (!$valid || !$coupon || !is_object($coupon) || !method_exists($coupon, 'get_meta')) return $valid;
    if ($coupon->get_meta('_woocaplus_intent_offer', true) !== 'yes') return $valid;
    $backend_customer_id = sanitize_text_field($coupon->get_meta('_woocaplus_intent_customer_id', true));
    $wp_user_id = $user && !empty($user->ID) ? absint($user->ID) : get_current_user_id();
    if (!$backend_customer_id || !$wp_user_id) return false;
    global $wpdb;
    $table = $wpdb->prefix . 'woocaplus_loyalty_customers';
    return (int) $wpdb->get_var($wpdb->prepare(
        "SELECT COUNT(*) FROM {$table} WHERE backend_id = %s AND wp_user_id = %d AND is_member = 1 AND is_deleted = 0 AND status = 'active'",
        $backend_customer_id,
        $wp_user_id
    )) === 1;
}, 20, 3);

// A cart is reversible. Redeem an intent offer only after WooCommerce has
// actually created its order, not when a shopper merely types the code.
add_action('woocommerce_checkout_order_processed', function ($order_id, $posted_data, $order) {
    if (!$order || !method_exists($order, 'get_coupon_codes')) return;
    foreach ((array) $order->get_coupon_codes() as $coupon_code) {
        if (strpos(strtoupper((string) $coupon_code), 'WCINT-') !== 0) continue;
        $result = (new WoocaPlus_Loyalty_API_Client())->redeem_intent_offer(sanitize_text_field($coupon_code), $order_id);
        if (is_array($result) && !empty($result['success'])) update_option('woocaplus_last_intent_redemption', current_time('mysql'));
    }
}, 10, 3);

add_action('admin_bar_menu', function ($admin_bar) {
    if (!current_user_can('manage_options')) {
        return;
    }

    $status = get_option('woocaplus_loyalty_sync_status', 'disconnected');

    if ($status === 'connected') {
        $color = '#22c55e';
        $text = 'باشگاه: متصل';
    } else {
        $color = '#ef4444';
        $text = 'باشگاه: عدم اتصال';
    }

    $admin_bar->add_menu([
        'id'    => 'woocaplus-loyalty-status',
        'title' => '<span style="color:' . esc_attr($color) . ';">● ' . esc_html($text) . '</span>',
        'href'  => admin_url('admin.php?page=woocaplus-loyalty'),
    ]);
}, 100);
