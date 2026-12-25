<?php

defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_Frontend
{
  public function __construct()
  {
    add_action('woocommerce_single_product_summary', [$this, 'render_product_points'], 25);

    add_action('woocommerce_before_cart_totals', [$this, 'render_cart_loyalty_box']);
    add_action('woocommerce_review_order_before_payment', [$this, 'render_checkout_loyalty_box']);

    add_action('woocommerce_proceed_to_checkout', [$this, 'render_join_button_on_cart'], 5);
    add_action('woocommerce_review_order_before_submit', [$this, 'render_join_button_on_checkout'], 5);
  }

  public function render_product_points()
  {
    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_PRODUCT_POINTS)) {
      return;
    }

    if (!is_product()) {
      return;
    }

    global $product;

    if (!$product instanceof WC_Product) {
      return;
    }

    $product_id = $product->get_id();

    // این meta key را با ساختار واقعی sync خودت یکی کن
    $points = get_post_meta($product_id, '_woocaplus_loyalty_points', true);

    if ($points === '' || $points === null) {
      return;
    }

    $points = (int) $points;

    if ($points <= 0) {
      return;
    }

    echo '<div class="woocaplus-loyalty-product-points">';
    echo '<span class="woocaplus-loyalty-product-points__label">امتیاز این خرید:</span> ';
    echo '<strong class="woocaplus-loyalty-product-points__value">' . esc_html(number_format_i18n($points)) . ' امتیاز</strong>';
    echo '</div>';
  }

  public function render_join_button_on_cart()
  {
    if (!is_cart()) {
      return;
    }

    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_JOIN_CART_BUTTON)) {
      return;
    }

    if ($this->customer_is_loyalty_member()) {
      return;
    }

    $join_url = $this->get_join_url();

    echo '<div class="woocaplus-loyalty-join-box">';
    echo '<a class="button alt woocaplus-loyalty-join-btn" href="' . esc_url($join_url) . '">عضویت در باشگاه مشتریان</a>';
    echo '</div>';
  }

  public function render_join_button_on_checkout()
  {
    if (!is_checkout()) {
      return;
    }

    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_JOIN_CART_BUTTON)) {
      return;
    }

    if ($this->customer_is_loyalty_member()) {
      return;
    }

    $join_url = $this->get_join_url();

    echo '<div class="woocaplus-loyalty-join-box woocaplus-loyalty-join-box--checkout">';
    echo '<a class="button alt woocaplus-loyalty-join-btn" href="' . esc_url($join_url) . '">عضویت در باشگاه مشتریان</a>';
    echo '</div>';
  }

  public function render_cart_loyalty_box()
  {
    if (!is_cart()) {
      return;
    }

    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT)) {
      return;
    }

    $data = $this->get_customer_loyalty_data();

    if (empty($data)) {
      return;
    }

    echo '<div class="woocaplus-loyalty-summary">';
    echo '<h3>باشگاه مشتریان</h3>';
    echo '<ul class="woocaplus-loyalty-summary__list">';
    echo '<li><span>امتیاز فعلی:</span><strong>' . esc_html(number_format_i18n((int) ($data['points'] ?? 0))) . '</strong></li>';
    echo '<li><span>اعتبار قابل استفاده:</span><strong>' . wc_price((float) ($data['credit'] ?? 0)) . '</strong></li>';
    echo '<li><span>تخفیف قابل اعمال:</span><strong>' . wc_price((float) ($data['discount'] ?? 0)) . '</strong></li>';
    echo '</ul>';
    echo '</div>';
  }

  public function render_checkout_loyalty_box()
  {
    if (!is_checkout()) {
      return;
    }

    if (!WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT)) {
      return;
    }

    $data = $this->get_customer_loyalty_data();

    if (empty($data)) {
      return;
    }

    echo '<div class="woocaplus-loyalty-summary woocaplus-loyalty-summary--checkout">';
    echo '<h3>باشگاه مشتریان</h3>';
    echo '<ul class="woocaplus-loyalty-summary__list">';
    echo '<li><span>امتیاز فعلی:</span><strong>' . esc_html(number_format_i18n((int) ($data['points'] ?? 0))) . '</strong></li>';
    echo '<li><span>اعتبار قابل استفاده:</span><strong>' . wc_price((float) ($data['credit'] ?? 0)) . '</strong></li>';
    echo '<li><span>تخفیف قابل اعمال:</span><strong>' . wc_price((float) ($data['discount'] ?? 0)) . '</strong></li>';
    echo '</ul>';
    echo '</div>';
  }

  private function customer_is_loyalty_member()
  {
    if (!is_user_logged_in()) {
      return false;
    }

    $user_id = get_current_user_id();

    $is_member = get_user_meta($user_id, '_woocaplus_loyalty_is_member', true);

    return $is_member === 'yes' || $is_member === '1' || $is_member === 1 || $is_member === true;
  }

  private function get_customer_loyalty_data()
  {
    if (!is_user_logged_in()) {
      return [];
    }

    $user_id = get_current_user_id();

    $points   = get_user_meta($user_id, '_woocaplus_loyalty_points', true);
    $credit   = get_user_meta($user_id, '_woocaplus_loyalty_credit', true);
    $discount = get_user_meta($user_id, '_woocaplus_loyalty_discount', true);

    return [
      'points'   => (int) ($points ?: 0),
      'credit'   => (float) ($credit ?: 0),
      'discount' => (float) ($discount ?: 0),
    ];
  }

  private function get_join_url()
  {
    $panel_url = WoocaPlus_Loyalty_Settings::get_panel_url();

    if (!$panel_url) {
      return '#';
    }

    return trailingslashit($panel_url) . 'club/join';
  }
}