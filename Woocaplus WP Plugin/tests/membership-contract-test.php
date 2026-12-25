<?php
// Lightweight contract test runnable without a WordPress installation.
define('ABSPATH', __DIR__ . '/');
define('WOOCAPLUS_LOYALTY_VERSION', 'test');

class WP_Error {
  private $message;
  public function __construct($code, $message) { $this->message = $message; }
  public function get_error_message() { return $this->message; }
}
function is_wp_error($value) { return $value instanceof WP_Error; }
function sanitize_text_field($value) { return trim((string) $value); }
function sanitize_email($value) { return trim((string) $value); }
function absint($value) { return abs((int) $value); }
function current_time($format) { return '2026-08-04 12:00:00'; }
function wp_generate_password($length) { return str_repeat('a', $length); }
function do_action() {}
function get_option($key, $default = false) { return $GLOBALS['options'][$key] ?? $default; }
function get_post_meta($id, $key, $single = true) { return $GLOBALS['product_meta'][$id][$key] ?? ''; }
function wp_get_post_terms($id, $taxonomy, $args = []) { return $GLOBALS['product_categories'][$id] ?? []; }
function get_term_meta($id, $key, $single = true) { return $GLOBALS['term_meta'][$id][$key] ?? ''; }

class WC_Product {
  public $id; public $parent_id; public $type; public $meta;
  public function __construct($id, $type = 'simple', $parent_id = 0, $meta = []) { $this->id=$id; $this->type=$type; $this->parent_id=$parent_id; $this->meta=$meta; }
  public function get_id() { return $this->id; }
  public function get_parent_id() { return $this->parent_id; }
  public function is_type($type) { return $this->type === $type; }
  public function get_meta($key, $single = true) { return $this->meta[$key] ?? ''; }
}

class Coupon_Constraint_Double {
  public $values = [];
  public function set_minimum_amount($value) { $this->values['minimum'] = $value; }
  public function set_product_ids($value) { $this->values['products'] = $value; }
  public function set_excluded_product_ids($value) { $this->values['excluded_products'] = $value; }
  public function set_product_categories($value) { $this->values['categories'] = $value; }
  public function set_excluded_product_categories($value) { $this->values['excluded_categories'] = $value; }
  public function set_exclude_sale_items($value) { $this->values['exclude_sale'] = $value; }
}

class Membership_Test_DB {
  public $prefix = 'wp_';
  public $rows = [];
  public $inserts = 0;
  public function prepare($query, ...$arguments) { return [$query, $arguments]; }
  public function get_row($prepared) {
    $value = $prepared[1][0] ?? null;
    foreach ($this->rows as $row) {
      if ((is_string($value) && $row->phone === $value) || (is_int($value) && $row->id === $value)) return $row;
    }
    return null;
  }
  public function update($table, $data, $where) {
    foreach ($this->rows as $row) if ($row->id === (int) $where['id']) foreach ($data as $key => $value) $row->$key = $value;
    return 1;
  }
  public function insert($table, $data) {
    foreach ($this->rows as $row) if ($row->phone === $data['phone']) return false;
    $data['id'] = count($this->rows) + 1;
    $this->rows[] = (object) $data;
    $this->inserts++;
    return 1;
  }
}

$wpdb = new Membership_Test_DB();
require_once dirname(__DIR__) . '/includes/class-settings.php';
require_once dirname(__DIR__) . '/includes/class-woocommerce-loyalty.php';
require_once dirname(__DIR__) . '/includes/class-campaigns.php';

function assert_membership($condition, $message) {
  if (!$condition) throw new RuntimeException($message);
}

$first = WoocaPlus_WooCommerce_Loyalty::enroll_club_member('۰۹۱۲۱۲۳۴۵۶۷', ['wp_user_id' => 7]);
assert_membership($first->phone === '09121234567', 'Persian digits must normalize.');
assert_membership($wpdb->inserts === 1, 'First join must insert exactly one member.');

$retry = WoocaPlus_WooCommerce_Loyalty::enroll_club_member('+98 912 123 4567', ['wp_user_id' => 7]);
assert_membership(!is_wp_error($retry), 'A retry by the same account must succeed.');
assert_membership($wpdb->inserts === 1, 'A retry must not insert a duplicate member.');

$conflict = WoocaPlus_WooCommerce_Loyalty::enroll_club_member('09121234567', ['wp_user_id' => 8]);
assert_membership(is_wp_error($conflict), 'A different account must not claim an existing phone.');
assert_membership($wpdb->inserts === 1, 'A conflicting join must not insert a member.');

$GLOBALS['product_meta'] = [10 => ['_woocaplus_loyalty_product_points' => '12']];
$GLOBALS['product_categories'] = [];
$GLOBALS['term_meta'] = [];
$GLOBALS['options']['woocaplus_loyalty_point_rate'] = ['configured' => true, 'pointsUnit' => 1, 'amountPerUnit' => 1000, 'currency' => 'IRT', 'isActive' => true, 'earningEnabled' => true];
$GLOBALS['options']['woocaplus_loyalty_points_unit'] = 1;
$GLOBALS['options']['woocaplus_loyalty_amount_per_unit'] = 1000;
$loyalty = (new ReflectionClass('WoocaPlus_WooCommerce_Loyalty'))->newInstanceWithoutConstructor();
assert_membership($loyalty->get_product_earn_points(new WC_Product(10, 'simple', 0, ['_woocaplus_loyalty_product_points' => '12'])) === 12, 'Simple products must use their configured points.');
assert_membership($loyalty->get_product_earn_points(new WC_Product(11, 'variation', 10)) === 12, 'A blank variation must inherit parent points.');
assert_membership($loyalty->get_product_earn_points(new WC_Product(11, 'variation', 10, ['_woocaplus_loyalty_product_points' => '0'])) === 0, 'An explicit zero variation must not inherit points.');
$GLOBALS['term_meta'][7]['_woocaplus_loyalty_points_excluded'] = 'yes';
$GLOBALS['product_categories'][10] = [7];
assert_membership($loyalty->get_product_earn_points(new WC_Product(10)) === 0, 'Excluded categories must not award points.');
$GLOBALS['product_categories'] = [];
$GLOBALS['options']['woocaplus_loyalty_point_rate'] = ['configured' => true, 'pointsUnit' => 1, 'amountPerUnit' => 1000, 'currency' => 'IRT', 'isActive' => true, 'earningEnabled' => false];
assert_membership($loyalty->get_product_earn_points(new WC_Product(10, 'simple', 0, ['_woocaplus_loyalty_product_points' => '12'])) === 0, 'Disabled earning configuration must not award points.');
$GLOBALS['options']['woocaplus_loyalty_point_rate'] = ['isActive' => true, 'earningEnabled' => true];
assert_membership(WoocaPlus_Loyalty_Settings::calculate_points_money(8) === 0, 'A missing point rate must not fabricate a money value.');
assert_membership(WoocaPlus_Loyalty_Settings::money_to_points(8000) === 0, 'A missing point rate must not fabricate redeemable points.');
$GLOBALS['options']['woocaplus_loyalty_point_rate'] = ['configured' => true, 'pointsUnit' => 3, 'amountPerUnit' => 5000, 'currency' => 'IRT', 'isActive' => true, 'earningEnabled' => true];
$GLOBALS['options']['woocaplus_loyalty_points_unit'] = 3;
$GLOBALS['options']['woocaplus_loyalty_amount_per_unit'] = 5000;
assert_membership(WoocaPlus_Loyalty_Settings::calculate_points_money(8) == 10000, 'A valid rate must convert complete point units only.');

$coupon_owner = (object) ['wp_user_id' => 7, 'is_member' => 1, 'is_deleted' => 0, 'status' => 'active'];
assert_membership(WoocaPlus_Campaigns::campaign_coupon_is_owned_by_member(4, 7, $coupon_owner), 'Campaign coupon must be valid for its issued active member.');
assert_membership(!WoocaPlus_Campaigns::campaign_coupon_is_owned_by_member(4, 8, $coupon_owner), 'Campaign coupon must reject another WordPress user.');
assert_membership(!WoocaPlus_Campaigns::campaign_coupon_is_owned_by_member(4, 7, (object) ['wp_user_id' => 7, 'is_member' => 0, 'is_deleted' => 0, 'status' => 'active']), 'Campaign coupon must reject a non-member.');
assert_membership(!WoocaPlus_Campaigns::should_auto_apply_pending_coupon(['coupon' => 'WCP123']), 'Legacy pending coupons must default to manual application.');
assert_membership(WoocaPlus_Campaigns::should_auto_apply_pending_coupon(['coupon' => 'WCP123', 'auto_apply' => true]), 'Explicitly configured pending coupons may auto-apply.');

$campaigns = (new ReflectionClass('WoocaPlus_Campaigns'))->newInstanceWithoutConstructor();
$constraints = new ReflectionMethod('WoocaPlus_Campaigns', 'apply_coupon_cart_constraints');
$constraints->setAccessible(true);
$coupon = new Coupon_Constraint_Double();
$constraints->invoke($campaigns, $coupon, [
  'minimumPurchase' => '250000',
  'productIds' => [3, '3', 0, 8],
  'excludedProductIds' => [9],
  'includedCategoryIds' => [4, 4],
  'excludedCategoryIds' => [6],
  'excludeSaleItems' => true,
]);
assert_membership($coupon->values['minimum'] === '250000', 'Coupon minimum must be stored in WooCommerce currency units.');
assert_membership($coupon->values['products'] === [3, 8], 'Coupon product restrictions must be de-duplicated.');
assert_membership($coupon->values['exclude_sale'] === true, 'Coupon sale exclusion must be stored on the WooCommerce coupon.');

echo "Membership contract tests passed\n";
