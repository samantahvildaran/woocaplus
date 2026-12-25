<?php

defined('ABSPATH') || exit;

/**
 * سازگاری با نسخه‌های مختلف ووکامرس (کلاسیک + HPOS).
 */
class WoocaPlus_WC_Compat
{
    /** حداقل نسخه ووکامرس پشتیبانی‌شده */
    const MIN_WC_VERSION = '5.0';

    public static function is_woocommerce_active()
    {
        return class_exists('WooCommerce') || function_exists('WC');
    }

    public static function wc_version()
    {
        if (defined('WC_VERSION')) {
            return WC_VERSION;
        }
        if (function_exists('WC') && WC() && isset(WC()->version)) {
            return WC()->version;
        }
        return '0';
    }

    public static function is_wc_version_supported()
    {
        if (!self::is_woocommerce_active()) {
            return false;
        }
        return version_compare(self::wc_version(), self::MIN_WC_VERSION, '>=');
    }

    public static function is_hpos_enabled()
    {
        if (!class_exists('\Automattic\WooCommerce\Utilities\OrderUtil')) {
            return false;
        }
        try {
            return (bool) \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled();
        } catch (Exception $e) {
            return false;
        }
    }

    /** سفارش را به‌صورت امن برمی‌گرداند (HPOS / کلاسیک). */
    public static function get_order($order_id)
    {
        if (!function_exists('wc_get_order')) {
            return null;
        }
        $order = wc_get_order($order_id);
        return ($order && is_a($order, 'WC_Order')) ? $order : null;
    }

    public static function count_orders($args = [])
    {
        if (!function_exists('wc_get_orders')) {
            return 0;
        }
        $query = array_merge(
            [
                'limit'    => 1,
                'return'   => 'ids',
                'paginate' => true,
                'type'     => 'shop_order',
            ],
            $args
        );
        $result = wc_get_orders($query);
        if (is_object($result) && isset($result->total)) {
            return (int) $result->total;
        }
        return 0;
    }

    public static function sum_order_totals($statuses = ['wc-completed', 'wc-processing'])
    {
        if (!function_exists('wc_get_orders')) {
            return 0.0;
        }
        $statuses = array_map(function ($s) {
            return str_replace('wc-', '', $s);
        }, $statuses);

        $total = 0.0;
        $page = 1;
        do {
            $orders = wc_get_orders([
                'limit'    => 100,
                'page'     => $page,
                'status'   => $statuses,
                'type'     => 'shop_order',
                'return'   => 'objects',
                'paginate' => false,
            ]);
            if (!is_array($orders) || !$orders) {
                break;
            }
            foreach ($orders as $order) {
                if (is_a($order, 'WC_Order')) {
                    $total += (float) $order->get_total();
                }
            }
            $page++;
            // سقف ایمنی برای گزارش‌های سنگین
            if ($page > 50) {
                break;
            }
        } while (count($orders) === 100);

        return round($total, 2);
    }

    public static function declare_features()
    {
        if (!class_exists('\Automattic\WooCommerce\Utilities\FeaturesUtil')) {
            return;
        }
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility(
            'custom_order_tables',
            WOOCAPLUS_LOYALTY_PLUGIN_FILE,
            true
        );
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility(
            'cart_checkout_blocks',
            WOOCAPLUS_LOYALTY_PLUGIN_FILE,
            true
        );
    }
}
