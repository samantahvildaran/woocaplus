<?php

defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_Order_Handler
{

  private $points_per_order;
  private $api_client;

  public function __construct()
  {
    $this->points_per_order = get_option('woocaplus_loyalty_points_per_order', 10);
    $this->api_client = new WoocaPlus_Loyalty_API_Client();

    // هوک: سفارش تکمیل شد
    add_action('woocommerce_order_status_completed', [$this, 'on_order_completed'], 10, 2);

    // هوک: سفارش در حال پردازش
    add_action('woocommerce_order_status_processing', [$this, 'on_order_processing'], 10, 2);

    // هر تغییر پایدار روی سفارش می‌تواند total_spent/order_count مشتری را
    // تغییر دهد. مشتری را برای incremental sync علامت‌گذاری می‌کنیم.
    add_action('woocommerce_update_order', [$this, 'on_order_updated'], 10, 2);
  }

  /**
   * وقتی سفارش تکمیل میشه
   */
  public function on_order_completed($order_id, $order)
  {
    $this->sync_order_to_loyalty($order_id, $order);
    $this->award_points($order);
  }

  /**
   * وقتی سفارش در حال پردازشه
   */
  public function on_order_processing($order_id, $order)
  {
    $this->sync_order_to_loyalty($order_id, $order);
  }

  /**
   * علامت‌گذاری مشتری برای همگام‌سازی افزایشی بعد از تغییر سفارش.
   */
  public function on_order_updated($order_id, $order = null)
  {
    if (!$order || !is_a($order, 'WC_Order')) {
      $order = function_exists('wc_get_order') ? wc_get_order($order_id) : null;
    }

    if (!$order || !is_a($order, 'WC_Order')) {
      return;
    }

    $customer_id = (int) $order->get_customer_id();
    if ($customer_id <= 0) {
      return;
    }

    update_user_meta(
      $customer_id,
      '_woocaplus_source_modified_at',
      gmdate('Y-m-d H:i:s')
    );
  }

  /**
   * ارسال سفارش به باشگاه
   */
  private function sync_order_to_loyalty($order_id, $order)
  {
    $result = $this->api_client->send_order($order_id);

    // لاگ
    $log = get_option('woocaplus_loyalty_sync_log', []);
    $log[] = [
      'order_id'  => $order_id,
      'action'    => 'sync_order',
      'status'    => $result['success'] ? 'success' : 'error',
      'message'   => $result['message'] ?? '',
      'timestamp' => current_time('mysql'),
    ];

    // فقط ۵۰ تای آخر
    if (count($log) > 50) {
      $log = array_slice($log, -50);
    }

    update_option('woocaplus_loyalty_sync_log', $log);
    update_option('woocaplus_loyalty_last_sync', current_time('mysql'));
    update_option('woocaplus_loyalty_sync_status', $result['success'] ? 'connected' : 'error');
  }

  /**
   * اعطای امتیاز به مشتری
   */
  private function award_points($order)
  {
    $email = $order->get_billing_email();
    $points = $this->calculate_points($order);

    if ($points > 0 && $email) {
      $this->api_client->sync_points($email, $points, $order->get_id());
    }
  }

  /**
   * محاسبه امتیاز بر اساس مبلغ سفارش
   */
  private function calculate_points($order)
  {
    $total = $order->get_total();
    $points_per_currency = $this->points_per_order; // مثلاً ۱۰ امتیاز برای هر سفارش

    // می‌تونی فرمول پیچیده‌تری بذاری:
    // return floor($total / 1000) * $points_per_currency;

    return $points_per_currency;
  }
}