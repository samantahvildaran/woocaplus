<?php

defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_API_Client
{
    private $base_url;

    public function __construct()
    {
        $this->base_url = self::get_backend_url();
    }

    private function request($method, $endpoint, $body = null, $timeout = 30)
    {
        $token = WoocaPlus_Loyalty_Settings::get_api_token();

        if (empty($token)) {
            return [
                'success' => false,
                'message' => 'توکن اتصال ثبت نشده است',
            ];
        }

        $site_url = WoocaPlus_Loyalty_Settings::get_current_site_url();

        $method = strtoupper($method);
        $timeout = max(1, min(30, absint($timeout)));

        $args = [
            'method'  => $method,
            'timeout' => $timeout,
            'headers' => [
                'Content-Type'  => 'application/json',
                'Authorization' => 'Bearer ' . $token,
                'X-Site-Url'    => $site_url,
            ],
        ];

        if ($method === 'GET') {
            // تنظیمات فروشگاه نباید از cache واسط یا reverse proxy خوانده شوند.
            $args['headers']['Cache-Control'] = 'no-cache, no-store, max-age=0';
            $args['headers']['Pragma'] = 'no-cache';
        }

        $url = $this->base_url . $endpoint;

        if ($method === 'GET' && !empty($body) && is_array($body)) {
            $url = add_query_arg($body, $url);
        } elseif (!is_null($body)) {
            $args['body'] = wp_json_encode($body);
        }

        $response = wp_remote_request($url, $args);

        if (is_wp_error($response)) {
            return [
                'success' => false,
                'message' => $response->get_error_message(),
            ];
        }

        $status_code = wp_remote_retrieve_response_code($response);
        $response_body = wp_remote_retrieve_body($response);
        $decoded = json_decode($response_body, true);

        if ($status_code < 200 || $status_code >= 300) {
            return [
                'success' => false,
                'message' => is_array($decoded) && isset($decoded['message']) ? $decoded['message'] : ('HTTP Error: ' . $status_code),
                'status'  => $status_code,
            ];
        }

        return is_array($decoded) ? $decoded : [
            'success' => false,
            'message' => 'پاسخ نامعتبر از سرور',
        ];
    }

    public function connect_site($pairing_code = '')
    {
        $site_url = WoocaPlus_Loyalty_Settings::get_current_site_url();

        // A token is only a credential issued for a pending handshake.  Do not
        // present the store as connected until the backend accepts that token
        // for this exact site.
        update_option('woocaplus_loyalty_sync_status', 'connecting');

        $response = wp_remote_post($this->base_url . '/plugin/connect-site', [
            'timeout' => 30,
            'headers' => [
                'Content-Type' => 'application/json',
            ],
            'body' => wp_json_encode([
                'siteUrl' => $site_url,
                'pairingCode' => $pairing_code,
            ]),
        ]);

        if (is_wp_error($response)) {
            return [
                'success' => false,
                'message' => $response->get_error_message(),
            ];
        }

        $status_code = wp_remote_retrieve_response_code($response);
        $body = json_decode(wp_remote_retrieve_body($response), true);

        if ($status_code < 200 || $status_code >= 300) {
            return [
                'success' => false,
                'message' => is_array($body) && isset($body['message']) ? $body['message'] : 'خطا در اتصال سایت',
                'status'  => $status_code,
            ];
        }

        if (!empty($body['success']) && !empty($body['token'])) {
            WoocaPlus_Loyalty_Settings::set_api_token($body['token']);
            update_option('woocaplus_loyalty_site_url', $site_url);

            $verification = $this->verify_token();
            if (!empty($verification['success']) && !empty($verification['valid'])) {
                update_option('woocaplus_loyalty_sync_status', 'connected');
                return [
                    'success' => true,
                    'message' => 'اتصال با پاسخ معتبر سرور تأیید شد.',
                ];
            }

            update_option('woocaplus_loyalty_sync_status', 'authentication_failed');
            return [
                'success' => false,
                'message' => $verification['message'] ?? 'توکن اتصال توسط سرور تأیید نشد.',
            ];
        }

        update_option('woocaplus_loyalty_sync_status', 'waiting_for_completion');

        return is_array($body) ? $body : [
            'success' => false,
            'message' => 'پاسخ نامعتبر از سرور',
        ];
    }

    public function test_connection()
    {
        return $this->request('GET', '/plugin/connection-status');
    }

    public function verify_token()
    {
        return $this->request('POST', '/plugin/verify-token', [
            'siteUrl' => WoocaPlus_Loyalty_Settings::get_current_site_url(),
        ]);
    }

    public function get_customers($page = 1, $per_page = 50)
    {
        return $this->request('GET', '/plugin/customers', [
            'page'  => $page,
            'limit' => $per_page,
        ]);
    }

    public function get_orders($page = 1, $per_page = 50)
    {
        return $this->request('GET', '/plugin/orders', [
            'page'  => $page,
            'limit' => $per_page,
        ]);
    }

    public function get_products($page = 1, $per_page = 50)
    {
        return $this->request('GET', '/plugin/products', [
            'page'  => $page,
            'limit' => $per_page,
        ]);
    }

    public function get_stats()
    {
        return $this->request('GET', '/plugin/stats');
    }

    public function get_loyalty_payload($timeout = 10)
    {
        return $this->request('GET', '/plugin/loyalty/rewards', [
            // Cache-buster دفاعی برای CDN/proxyهای تنظیم‌شده اشتباه.
            '_woocaplus_config_ts' => time(),
        ], $timeout);
    }

    /** Active CRM campaigns for storefront execution. */
    public function get_active_campaigns()
    {
        return $this->request('GET', '/plugin/club/campaigns');
    }

    public function get_smart_bundles()
    {
        return $this->request('GET', '/smart-bundles/plugin');
    }

    public function track_smart_bundle($id, $metric)
    {
        return $this->request('POST', '/smart-bundles/plugin/track', ['id' => (string) $id, 'metric' => (string) $metric]);
    }

    public function get_intent_offers()
    {
        return $this->request('GET', '/intent-rules/plugin/offers');
    }

    public function redeem_intent_offer($code, $order_id = null)
    {
        return $this->request('POST', '/intent-rules/plugin/redeem', ['code' => $code, 'orderId' => $order_id]);
    }

    /** Submit locally executed campaign rewards to the CRM. */
    public function sync_campaign_grants($grants)
    {
        return $this->request('POST', '/plugin/club/campaign-grants', [
            'grants' => is_array($grants) ? $grants : [],
        ]);
    }

    /** Public wrapper for club tracking endpoints. */
    public function request_public($method, $endpoint, $body = null)
    {
        return $this->request($method, $endpoint, $body);
    }

    public function send_order($order_id)
    {
        return [
            'success' => true,
            'message' => 'ارسال سفارش در این نسخه غیرفعال است',
        ];
    }

    public function sync_points($email, $points, $order_id)
    {
        return [
            'success' => true,
            'message' => 'همگام‌سازی امتیاز در این نسخه غیرفعال است',
        ];
    }

    private static function get_backend_url()
    {
        return WoocaPlus_Loyalty_Settings::get_api_base_url();
    }
}
