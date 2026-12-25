<?php
defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_Ajax_Handlers
{
    public function __construct()
    {
        add_action('wp_ajax_woocaplus_loyalty_save_token', [$this, 'save_token']);
        add_action('wp_ajax_woocaplus_loyalty_disconnect', [$this, 'disconnect']);
        add_action('wp_ajax_woocaplus_loyalty_run_handshake', [$this, 'run_handshake']);
        add_action('wp_ajax_woocaplus_loyalty_test_secure_connection', [$this, 'test_secure_connection']);
        add_action('wp_ajax_woocaplus_loyalty_test_sync', [$this, 'test_sync']);
        add_action('wp_ajax_woocaplus_loyalty_update_connection_info', [$this, 'update_connection_info']);
        add_action('wp_ajax_woocaplus_loyalty_save_settings', [$this, 'save_loyalty_settings']);
        add_action('wp_ajax_woocaplus_loyalty_pull_backend_settings', [$this, 'pull_backend_settings']);

        // 🆕 کمپین‌ها
        add_action('wp_ajax_woocaplus_get_campaigns_overview', [$this, 'get_campaigns_overview']);
        add_action('wp_ajax_woocaplus_get_campaign_grants', [$this, 'get_campaign_grants']);
        add_action('wp_ajax_woocaplus_get_recent_grants', [$this, 'get_recent_grants']);
        add_action('wp_ajax_woocaplus_sync_campaigns_now', [$this, 'sync_campaigns_now']);
    }

    private function ensure_admin()
    {
        if (!current_user_can('manage_options')) {
            wp_send_json_error([
                'message' => 'دسترسی غیرمجاز است.',
            ], 403);
        }
    }

    public function save_token()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        $token = sanitize_text_field(wp_unslash($_POST['token'] ?? ''));
        WoocaPlus_Loyalty_Settings::set_api_token($token);

        wp_send_json_success([
            'message' => 'توکن ذخیره شد.',
        ]);
    }

    public function disconnect()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_sync_nonce', 'nonce');

        WoocaPlus_Loyalty_Settings::clear_api_token();
        delete_option('woocaplus_loyalty_last_sync');
        update_option('woocaplus_loyalty_sync_status', 'disconnected');
        delete_option('woocaplus_last_connection_time');
        delete_option('woocaplus_last_connection_date');
        delete_option('woocaplus_loyalty_site_url');

        wp_send_json_success([
            'message' => 'دسترسی قطع شد.',
        ]);
    }

    public function run_handshake()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_test_nonce', 'nonce');

        $pairing_code = isset($_POST['pairing_code']) ? sanitize_text_field(wp_unslash($_POST['pairing_code'])) : '';
        if ($pairing_code === '') {
            wp_send_json_error(['message' => 'کد اتصال پنل ووکاپلاس را وارد کنید.']);
        }

        $client = new WoocaPlus_Loyalty_API_Client();
        $result = $client->connect_site($pairing_code);

        if (!empty($result['success'])) {
            wp_send_json_success([
                'message' => $result['message'] ?? 'دامنه با موفقیت تأیید و متصل شد.',
            ]);
        }

        wp_send_json_error([
            'message' => $result['message'] ?? 'اتصال دامنه ناموفق بود.',
        ]);
    }

    public function test_secure_connection()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_test_nonce', 'nonce');

        $client = new WoocaPlus_Loyalty_API_Client();
        $res = $client->verify_token();

        if ($res && !empty($res['success']) && !empty($res['valid'])) {
            update_option('woocaplus_loyalty_sync_status', 'connected');
            wp_send_json_success([
                'message' => 'اعتبار اتصال با پاسخ سرور تأیید شد.',
            ]);
        }

        update_option('woocaplus_loyalty_sync_status', 'authentication_failed');
        wp_send_json_error([
            'message' => $res['message'] ?? 'ارتباط با سرور ناموفق است',
        ]);
    }

    public function test_sync()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_test_nonce', 'nonce');

        $client = new WoocaPlus_Loyalty_API_Client();
        $stats = $client->get_stats();

        if (!$stats || empty($stats['success'])) {
            update_option('woocaplus_loyalty_sync_status', 'error');
            wp_send_json_error([
                'message' => $stats['message'] ?? 'خطا در دریافت آمار از سرور',
            ]);
        }

        $payload = $client->get_loyalty_payload();
        if ($payload && !empty($payload['success'])) {
            WoocaPlus_Loyalty_Settings::save_loyalty_payload($payload);
        }

        update_option('woocaplus_loyalty_last_sync', current_time('mysql'));
        wp_send_json_success([
            'message' => 'همگام‌سازی موفق. اطلاعات و تنظیمات باشگاه دریافت شد.',
        ]);
    }

    public function update_connection_info()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        if (isset($_POST['time'])) {
            update_option(
                'woocaplus_last_connection_time',
                sanitize_text_field(wp_unslash($_POST['time']))
            );
        }

        if (isset($_POST['date'])) {
            update_option(
                'woocaplus_last_connection_date',
                sanitize_text_field(wp_unslash($_POST['date']))
            );
        }

        wp_send_json_success([
            'message' => 'اطلاعات اتصال ذخیره شد.',
        ]);
    }

    public function save_loyalty_settings()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        WoocaPlus_Loyalty_Settings::update_loyalty_options([
            'show_join_cart_button'     => !empty($_POST['show_join_cart_button']),
            'show_cart_points_discount' => !empty($_POST['show_cart_points_discount']),
            'show_product_points'       => !empty($_POST['show_product_points']),
        ]);

        wp_send_json_success([
            'message' => 'تنظیمات با موفقیت ذخیره شد.',
        ]);
    }

    public function pull_backend_settings()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_test_nonce', 'nonce');

        $client = new WoocaPlus_Loyalty_API_Client();
        $payload = $client->get_loyalty_payload();

        if ($payload && !empty($payload['success'])) {
            WoocaPlus_Loyalty_Settings::save_loyalty_payload($payload);
            update_option('woocaplus_loyalty_last_sync', current_time('mysql'));

            wp_send_json_success([
                'message' => 'تنظیمات باشگاه از سرور دریافت و ذخیره شد.',
            ]);
        }

        wp_send_json_error([
            'message' => $payload['message'] ?? 'دریافت تنظیمات از سرور ناموفق بود.',
        ]);
    }

    // ═══════════════════════════════════════════════════════════════
    // 🆕 متدهای جدید برای کمپین‌ها
    // ═══════════════════════════════════════════════════════════════

    /**
     * دریافت نمای کلی از کمپین‌ها
     */
    public function get_campaigns_overview()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        if (!class_exists('WoocaPlus_Campaigns')) {
            wp_send_json_error(['message' => 'کلاس کمپین‌ها در دسترس نیست.']);
            return;
        }

        $campaigns = new WoocaPlus_Campaigns();
        $result = $campaigns->get_campaigns_overview();

        wp_send_json($result);
    }

    /**
     * دریافت لیست پاداش‌های یک کمپین
     */
    public function get_campaign_grants()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        $campaign_id = sanitize_text_field(wp_unslash($_POST['campaign_id'] ?? ''));
        if (empty($campaign_id)) {
            wp_send_json_error(['message' => 'شناسه کمپین الزامی است.']);
            return;
        }

        if (!class_exists('WoocaPlus_Campaigns')) {
            wp_send_json_error(['message' => 'کلاس کمپین‌ها در دسترس نیست.']);
            return;
        }

        $campaigns = new WoocaPlus_Campaigns();
        $result = $campaigns->get_campaign_grants($campaign_id, 100);

        wp_send_json($result);
    }

    /**
     * دریافت آخرین پاداش‌های همه کمپین‌ها
     */
    public function get_recent_grants()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        if (!class_exists('WoocaPlus_Campaigns')) {
            wp_send_json_error(['message' => 'کلاس کمپین‌ها در دسترس نیست.']);
            return;
        }

        $campaigns = new WoocaPlus_Campaigns();
        $result = $campaigns->get_all_recent_grants(50);

        wp_send_json($result);
    }

    /**
     * سینک دستی کمپین‌ها
     */
    public function sync_campaigns_now()
    {
        $this->ensure_admin();
        check_ajax_referer('woocaplus_loyalty_save_nonce', 'nonce');

        if (!class_exists('WoocaPlus_Campaigns')) {
            wp_send_json_error(['message' => 'کلاس کمپین‌ها در دسترس نیست.']);
            return;
        }

        $campaigns = new WoocaPlus_Campaigns();
        $result = $campaigns->sync_campaigns();

        if ($result) {
            wp_send_json_success(['message' => 'کمپین‌ها با موفقیت سینک شدند.']);
        } else {
            $error = get_option('woocaplus_campaigns_sync_error', 'خطای نامشخص');
            wp_send_json_error(['message' => 'خطا در سینک کمپین‌ها: ' . $error]);
        }
    }
}
