<?php

defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_Settings
{
    const OPTION_TOKEN = 'woocaplus_loyalty_token';
    const OPTION_SITE_URL = 'woocaplus_loyalty_site_url';
    const OPTION_LAST_SYNC = 'woocaplus_loyalty_last_sync';
    const OPTION_SETUP_TOKEN = 'woocaplus_setup_token';

    const OPTION_SHOW_JOIN_CART_BUTTON = 'woocaplus_show_join_cart_button';
    const OPTION_SHOW_CART_POINTS_DISCOUNT = 'woocaplus_show_cart_points_discount';
    const OPTION_SHOW_PRODUCT_POINTS = 'woocaplus_show_product_points';

    const OPTION_POINT_VALUE = 'woocaplus_loyalty_point_value';
    const OPTION_POINTS_UNIT = 'woocaplus_loyalty_points_unit';
    const OPTION_AMOUNT_PER_UNIT = 'woocaplus_loyalty_amount_per_unit';
    // سطح‌بندی (Tiers) جایگزین مدل قدیمی «بازه امتیاز -> یک نوع پاداش» شده؛
    // هر آیتم شکل {id,name,fromPoints,toPoints,priority,rewards:[{type,value}]} دارد.
    const OPTION_TIERS = 'woocaplus_loyalty_tiers';
    const OPTION_POINT_RATE = 'woocaplus_loyalty_point_rate';
    const OPTION_PERMANENT_DISCOUNT = 'woocaplus_permanent_discount';
    const OPTION_CONFIG_SYNCED_AT = 'woocaplus_loyalty_config_synced_at';
    const OPTION_CONFIG_VERSION = 'woocaplus_loyalty_config_version';

    public static function get_setup_token()
    {
        return get_option(self::OPTION_SETUP_TOKEN, '');
    }

    public static function set_setup_token($token)
    {
        update_option(self::OPTION_SETUP_TOKEN, sanitize_text_field($token));
    }

    public static function get_servers()
    {
        return [
            'local'      => 'لوکال (Local)',
            'production' => 'سرور اصلی (Production)',
        ];
    }

    public static function detect_environment()
    {
        $site_url = get_site_url();

        if (strpos($site_url, 'localhost') !== false) {
            return 'local';
        }

        if (strpos($site_url, '.local') !== false) {
            return 'local';
        }

        if (strpos($site_url, 'my-testshop.local') !== false) {
            return 'local';
        }

        return 'production';
    }

    public static function get_api_token()
    {
        $encrypted = get_option(self::OPTION_TOKEN, '');
        return $encrypted ? WoocaPlus_Loyalty_Security::decrypt($encrypted) : '';
    }

    public static function set_api_token($token)
    {
        update_option(self::OPTION_TOKEN, WoocaPlus_Loyalty_Security::encrypt(sanitize_text_field($token)));
    }

    public static function clear_api_token()
    {
        delete_option(self::OPTION_TOKEN);
    }

    public static function get_site_url_setting()
    {
        return get_option(self::OPTION_SITE_URL, '');
    }

    public static function set_site_url_setting($url)
    {
        update_option(self::OPTION_SITE_URL, esc_url_raw($url));
    }

    public static function get_last_sync()
    {
        $last = get_option(self::OPTION_LAST_SYNC, '');

        if (!$last) {
            return 'تاکنون انجام نشده';
        }

        $timestamp = strtotime($last);

        if (!$timestamp) {
            return 'نامشخص';
        }

        $diff = current_time('timestamp') - $timestamp;

        if ($diff < 60) {
            return 'لحظاتی پیش';
        }

        return human_time_diff($timestamp, current_time('timestamp')) . ' قبل';
    }

    public static function get_api_base_url()
    {
        $env = self::detect_environment();

        $urls = [
            'local'      => 'http://localhost:3000/api',
            'production' => 'https://backend.woocaplus.ir/api',
        ];

        return $urls[$env] ?? $urls['production'];
    }

    /** پنل کاربری ووکاپلاس (CRM کاربر) */
    public static function get_panel_url()
    {
        $env = self::detect_environment();

        $urls = [
            'local'      => 'http://localhost:3002',
            'production' => 'https://my.woocaplus.ir',
        ];

        return $urls[$env] ?? $urls['production'];
    }

    /** پنل ادمین ووکاپلاس */
    public static function get_admin_panel_url()
    {
        $env = self::detect_environment();

        $urls = [
            'local'      => 'http://localhost:3001',
            'production' => 'https://admin.woocaplus.ir',
        ];

        return $urls[$env] ?? $urls['production'];
    }

    /** سایت اصلی برند (بدون www) */
    public static function get_website_url()
    {
        return 'https://woocaplus.ir';
    }

    public static function get_current_site_url()
    {
        return rtrim(get_site_url(), '/');
    }

    public static function normalize_url($url)
    {
        $url = trim(strtolower((string) $url));
        $url = rtrim($url, '/');
        $url = preg_replace('#^https?://#', '', $url);
        $url = preg_replace('#^www\.#', '', $url);

        return $url;
    }

    public static function enabled($option_name, $default = 'yes')
    {
        return get_option($option_name, $default) === 'yes';
    }

    /** New purchase rewards require an active, tenant-synced earning configuration. */
    public static function earning_enabled()
    {
        $rate = get_option(self::OPTION_POINT_RATE, []);
        return self::has_valid_point_rate()
            && is_array($rate)
            && !empty($rate['isActive'])
            && !empty($rate['earningEnabled']);
    }

    /** Missing, legacy, or malformed data must never create a redeemable value. */
    public static function has_valid_point_rate()
    {
        $rate = get_option(self::OPTION_POINT_RATE, []);
        if (!is_array($rate) || empty($rate['configured']) || !empty($rate['deletedAt']) || ($rate['currency'] ?? 'IRT') !== 'IRT') {
            return false;
        }
        $unit = $rate['pointsUnit'] ?? null;
        $amount = $rate['amountPerUnit'] ?? null;
        return filter_var($unit, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 1000000]]) !== false
            && filter_var($amount, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 9999999999999]]) !== false;
    }

    public static function get_points_unit()
    {
        if (!self::has_valid_point_rate()) return 0;
        return absint(get_option(self::OPTION_POINTS_UNIT, 0));
    }

    public static function get_amount_per_unit()
    {
        if (!self::has_valid_point_rate()) return 0;
        return (float) get_option(self::OPTION_AMOUNT_PER_UNIT, 0);
    }

    public static function get_point_value()
    {
        $unit = self::get_points_unit();
        $amount = self::get_amount_per_unit();

        if ($unit <= 0 || $amount <= 0) return 0;

        return $amount / $unit;
    }

    public static function calculate_points_money($points)
    {
        if (!self::has_valid_point_rate()) return 0;
        $points = max(0, absint($points));
        $unit = self::get_points_unit();
        $amount = self::get_amount_per_unit();

        return floor($points / $unit) * $amount;
    }

    public static function money_to_points($money)
    {
        if (!self::has_valid_point_rate()) return 0;
        $money = max(0, (float) $money);
        $unit = self::get_points_unit();
        $amount = self::get_amount_per_unit();

        if ($amount <= 0) {
            return 0;
        }

        return floor($money / $amount) * $unit;
    }

    public static function update_loyalty_options($data)
    {
        update_option(
            self::OPTION_SHOW_JOIN_CART_BUTTON,
            !empty($data['show_join_cart_button']) ? 'yes' : 'no'
        );

        update_option(
            self::OPTION_SHOW_CART_POINTS_DISCOUNT,
            !empty($data['show_cart_points_discount']) ? 'yes' : 'no'
        );

        update_option(
            self::OPTION_SHOW_PRODUCT_POINTS,
            !empty($data['show_product_points']) ? 'yes' : 'no'
        );

        if (isset($data['points_unit'])) {
            update_option(self::OPTION_POINTS_UNIT, max(1, absint($data['points_unit'])));
        }

        if (isset($data['amount_per_unit'])) {
            update_option(self::OPTION_AMOUNT_PER_UNIT, max(0, (float) $data['amount_per_unit']));
            update_option(self::OPTION_POINT_VALUE, max(0, (float) $data['amount_per_unit']));
        }
    }

    public static function save_loyalty_payload($payload)
    {
        if (!is_array($payload)) {
            return false;
        }

        $tiers = [];

        if (isset($payload['tiers']) && is_array($payload['tiers'])) {
            $tiers = $payload['tiers'];
        } elseif (isset($payload['data']['tiers']) && is_array($payload['data']['tiers'])) {
            $tiers = $payload['data']['tiers'];
        }

        $point_rate = [];

        if (isset($payload['pointRate']) && is_array($payload['pointRate'])) {
            $point_rate = $payload['pointRate'];
        } elseif (isset($payload['data']['pointRate']) && is_array($payload['data']['pointRate'])) {
            $point_rate = $payload['data']['pointRate'];
        } elseif (isset($payload['settings']['pointRate']) && is_array($payload['settings']['pointRate'])) {
            $point_rate = $payload['settings']['pointRate'];
        }

        $permanent_discount = null;
        if (isset($payload['permanentDiscount']) && is_array($payload['permanentDiscount'])) {
            $permanent_discount = $payload['permanentDiscount'];
        } elseif (isset($payload['data']['permanentDiscount']) && is_array($payload['data']['permanentDiscount'])) {
            $permanent_discount = $payload['data']['permanentDiscount'];
        } elseif (isset($payload['settings']['permanentDiscount']) && is_array($payload['settings']['permanentDiscount'])) {
            $permanent_discount = $payload['settings']['permanentDiscount'];
        }

        // نبودن تنظیم فعال در پاسخ معتبر باید تخفیف قبلی را فوراً غیرفعال کند؛
        // در غیر این صورت option قدیمی روی فروشگاه باقی می‌ماند.
        if (!is_array($permanent_discount)) {
            $permanent_discount = ['status' => 'paused'];
        }

        update_option(self::OPTION_TIERS, array_values($tiers));
        update_option(self::OPTION_POINT_RATE, $point_rate);
        update_option(self::OPTION_PERMANENT_DISCOUNT, $permanent_discount);

        $config_version = isset($payload['configVersion'])
            ? sanitize_text_field((string) $payload['configVersion'])
            : hash('sha256', wp_json_encode([
                'tiers' => array_values($tiers),
                'pointRate' => $point_rate,
                'permanentDiscount' => $permanent_discount,
            ]));
        update_option(self::OPTION_CONFIG_VERSION, $config_version, false);
        update_option(self::OPTION_CONFIG_SYNCED_AT, current_time('mysql'), false);

        if (!empty($point_rate) && !empty($point_rate['configured']) && self::is_valid_point_rate_payload($point_rate)) {
            if (isset($point_rate['pointsUnit'])) {
                update_option(self::OPTION_POINTS_UNIT, max(1, absint($point_rate['pointsUnit'])));
            }

            if (isset($point_rate['amountPerUnit'])) {
                update_option(self::OPTION_AMOUNT_PER_UNIT, max(0, (float) $point_rate['amountPerUnit']));
                update_option(self::OPTION_POINT_VALUE, max(0, (float) $point_rate['amountPerUnit']));
            } elseif (isset($point_rate['pointValue'])) {
                update_option(self::OPTION_AMOUNT_PER_UNIT, max(0, (float) $point_rate['pointValue']));
                update_option(self::OPTION_POINT_VALUE, max(0, (float) $point_rate['pointValue']));
            }
        } else {
            // Clear stale conversions when the backend says the rate is absent or invalid.
            update_option(self::OPTION_POINTS_UNIT, 0);
            update_option(self::OPTION_AMOUNT_PER_UNIT, 0);
            update_option(self::OPTION_POINT_VALUE, 0);
        }

        return true;
    }

    private static function is_valid_point_rate_payload($rate)
    {
        return ($rate['currency'] ?? 'IRT') === 'IRT'
            && isset($rate['pointsUnit'], $rate['amountPerUnit'])
            && filter_var($rate['pointsUnit'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 1000000]]) !== false
            && filter_var($rate['amountPerUnit'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 9999999999999]]) !== false;
    }
}
