<?php
defined('ABSPATH') || exit;

$img = WOOCAPLUS_LOYALTY_IMG_URL;
$current_version = WOOCAPLUS_LOYALTY_VERSION;
$last_sync = WoocaPlus_Loyalty_Settings::get_last_sync();
$site_url = WoocaPlus_Loyalty_Settings::get_current_site_url();
$panel_url = WoocaPlus_Loyalty_Settings::get_panel_url();
$token_exists = !empty(WoocaPlus_Loyalty_Settings::get_api_token());
$sync_status = get_option('woocaplus_loyalty_sync_status', 'disconnected');
$show_join_cart_button = WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_JOIN_CART_BUTTON);
$show_cart_points_discount = WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_CART_POINTS_DISCOUNT);
$show_product_points = WoocaPlus_Loyalty_Settings::enabled(WoocaPlus_Loyalty_Settings::OPTION_SHOW_PRODUCT_POINTS);

$active_tab = isset($_GET['tab']) ? sanitize_key($_GET['tab']) : 'connection';
$allowed_tabs = ['connection', 'settings', 'home', 'notification', 'help', 'campaigns'];
if (!in_array($active_tab, $allowed_tabs, true)) {
  $active_tab = 'connection';
}

$connection_time = get_option('woocaplus_last_connection_time', '--');
$connection_date = get_option('woocaplus_last_connection_date', '--');

$status_label = 'عدم اتصال';
$status_class = 'color-red';
$connection_confirmed = $token_exists && $sync_status === 'connected';
if ($connection_confirmed) {
  $status_label = 'متصل';
  $status_class = 'color-green';
}

function woocaplus_loyalty_tab_url($tab)
{
  return admin_url('admin.php?page=woocaplus-loyalty&tab=' . $tab);
}
?>
<div id="woocaplus-crm-root" class="woocaplus-admin-page" data-panel-url="<?= esc_url($panel_url) ?>"
  data-site-url="<?= esc_url($site_url) ?>">
  <div class="woocaplus-admin-shell">
    <aside class="woocaplus-sidebar-wrap">
      <div class="woocaplus-sidebar-card">
        <div class="closeMenu-btn">
          <i class="fa-solid fa-circle-xmark" aria-hidden="true" title="بستن"></i>
        </div>
        <a href="https://woocaplus.ir" target="_blank" class="sidebar__banner" rel="noopener noreferrer">
          <img src="<?= esc_url($img . 'icontext.webp') ?>" alt="ووکاپلاس">
        </a>
        <div class="sidebar__content">
          <ul class="sidebar__list">
            <li class="sidebar__list-area <?= $active_tab === 'home' ? 'active' : '' ?>">
              <a href="<?= esc_url(woocaplus_loyalty_tab_url('home')) ?>" class="sidebar__list-item">
                <span class="sidebar__list-item-icon"><i class="fa-solid fa-house" aria-hidden="true"></i></span>
                <span class="sidebar__list-item-text">خانه</span>
              </a>
            </li>
            <li class="sidebar__list-area <?= $active_tab === 'connection' ? 'active' : '' ?>">
              <a href="<?= esc_url(woocaplus_loyalty_tab_url('connection')) ?>" class="sidebar__list-item">
                <span class="sidebar__list-item-icon"><i class="fa-solid fa-link" aria-hidden="true"></i></span>
                <span class="sidebar__list-item-text">مدیریت اتصال</span>
              </a>
            </li>
            <li class="sidebar__list-area <?= $active_tab === 'campaigns' ? 'active' : '' ?>">
              <a href="<?= esc_url(woocaplus_loyalty_tab_url('campaigns')) ?>" class="sidebar__list-item">
                <span class="sidebar__list-item-icon"><i class="fa-solid fa-bullhorn" aria-hidden="true"></i></span>
                <span class="sidebar__list-item-text">کمپین‌ها</span>
              </a>
            </li>
            <li class="sidebar__list-area <?= $active_tab === 'notification' ? 'active' : '' ?>">
              <a href="<?= esc_url(woocaplus_loyalty_tab_url('notification')) ?>" class="sidebar__list-item">
                <span class="sidebar__list-item-icon"><i class="fa-solid fa-bell" aria-hidden="true"></i></span>
                <span class="sidebar__list-item-text">اعلان ها</span>
                <span class="sidebar__list-badge">3</span>
              </a>
            </li>
            <li class="sidebar__list-area <?= $active_tab === 'help' ? 'active' : '' ?>">
              <a href="<?= esc_url(woocaplus_loyalty_tab_url('help')) ?>" class="sidebar__list-item">
                <span class="sidebar__list-item-icon"><i class="fa-solid fa-circle-question"
                    aria-hidden="true"></i></span>
                <span class="sidebar__list-item-text">راهنما</span>
              </a>
            </li>
            <li class="sidebar__list-area <?= $active_tab === 'settings' ? 'active' : '' ?>">
              <a href="<?= esc_url(woocaplus_loyalty_tab_url('settings')) ?>" class="sidebar__list-item">
                <span class="sidebar__list-item-icon"><i class="fa-solid fa-gear" aria-hidden="true"></i></span>
                <span class="sidebar__list-item-text">تنظیمات</span>
              </a>
            </li>
          </ul>
        </div>
        <div class="sidebar__copyright">
          <div class="sidebar__copyright-text">
            کلیه حقوق مادی و معنوی متعلق به
            <a href="https://woocaplus.ir" target="_blank" rel="noopener noreferrer">woocaplus.ir</a>
            است.
          </div>
          <div class="installer-sidebar__version">نگارش <?= esc_html($current_version) ?></div>
        </div>
      </div>
    </aside>

    <section class="woocaplus-main-wrap">
      <div class="woocaplus-main-card">
        <div class="woocaplus-main-scroll">
          <?php if ($active_tab === 'connection') : ?>
          <!-- محتوای قبلی connection -->
          <div class="license">
            <div class="rsm__title">
              <div class="rsm__title-content">
                <i class="fa-solid fa-arrows-rotate rsm__title-icon" aria-hidden="true"></i>
                <div class="rsm__title-text">همگام سازی با سرور</div>
              </div>
              <div class="rsm__title-description">
                مدیریت اتصال دامنه، بررسی اعتبار ارتباط و تست همگام‌سازی بین وردپرس و پنل ووکاپلاس
              </div>
            </div>
            <div class="token-row">
              <div class="token-row__inner token-row__inner--status">
                <div class="token-row__brand">
                  <img src="<?= esc_url($img . 'icon.webp') ?>" alt="WoocaPlus" class="token-logo">
                  <div class="token-row__brand-text">
                    <strong>وضعیت ارتباط افزونه</strong>
                  </div>
                </div>
                <div class="token-row__status-badge <?= esc_attr($connection_confirmed ? 'is-connected' : 'is-pending') ?>" role="status" aria-live="polite">
                  <i class="fa-solid <?= esc_attr($connection_confirmed ? 'fa-circle-check' : 'fa-circle-info') ?>" aria-hidden="true"></i>
                  <?= esc_html($connection_confirmed ? 'اتصال تأیید شده' : 'در انتظار تکمیل اتصال') ?>
                </div>
              </div>
              <div class="token-row__hint">
                برای اتصال خودکار، لطفاً ابتدا دامنه خود را در
                <a href="<?= esc_url($panel_url) ?>/server-connection" target="_blank">پنل مدیریت ووکاپلاس</a>
                ثبت کنید. اتصال بدون کد و بدون ورود کاربر به‌صورت خودکار انجام می‌شود.
              </div>
            </div>
            <div class="license-area__inner">
              <div class="license-area license-area--right">
                <div class="license-steps">
                  <div class="license-step">
                    <div class="license-step__num">۱</div>
                    <div class="license-step__content">
                      <button id="woocaplus-connect" class="btn btn--green btn--lg">
                        <i class="fa-solid <?= $connection_confirmed ? 'fa-link' : 'fa-rocket' ?>" aria-hidden="true"></i>
                        بررسی اتصال
                      </button>
                      <p class="license-step__hint">
                        <?= $connection_confirmed
                            ? 'اتصال تأیید شده است. در صورت نیاز می‌توانید آن را دوباره بررسی کنید.'
                            : 'ابتدا دامنه را در پنل ثبت کنید؛ سپس نتیجه اتصال خودکار را از اینجا بررسی کنید.' ?>
                      </p>
                    </div>
                  </div>
                  <div class="license-steps__arrow">
                    <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
                  </div>
                  <div class="license-step <?= $connection_confirmed ? 'is-connected' : 'is-pending' ?>" id="connection-status-card">
                    <div class="license-step__icon <?= $connection_confirmed ? 'is-connected' : 'is-pending' ?>" id="connection-status-icon">
                      <i class="fa-solid <?= $connection_confirmed ? 'fa-circle-check' : 'fa-circle-info' ?>"
                        aria-hidden="true"></i>
                    </div>
                    <div class="license-step__status-text" id="woocaplus-sync-box-text">
                      <?= $connection_confirmed ? 'اتصال تأیید شده' : 'اتصال هنوز کامل نشده است' ?>
                    </div>
                  </div>
                </div>
                <p class="token-row__hint" id="woocaplus-connection-message" aria-live="polite">
                  <?= esc_html($connection_confirmed ? 'وضعیت اتصال پس از تأیید سرور نمایش داده می‌شود.' : 'تا تکمیل تأیید سرور، وضعیت اتصال برقرارشده نمایش داده نمی‌شود.') ?>
                </p>
                <div class="woocaplus-connection-tests" id="woocaplus-connection-tests">
                  <?php
                  $connection_tests = [
                      'endpoint' => ['دسترسی سرور به افزونه وردپرس', 'در این تست دسترسی شبکه به API افزونه بررسی می‌شود.'],
                      'auth' => ['اعتبارسنجی توکن و دامنه', 'در این تست اعتبار توکن و انطباق آن با دامنه ثبت‌شده بررسی می‌شود.'],
                      'sync' => ['دریافت و همگام‌سازی داده واقعی', 'در این تست آمار و تنظیمات واقعی باشگاه از سرور دریافت می‌شود.'],
                  ];
                  foreach ($connection_tests as $test_id => [$test_title, $test_description]):
                      $details_id = 'woocaplus-test-details-' . $test_id;
                  ?>
                    <div class="woocaplus-test-item" data-test="<?= esc_attr($test_id) ?>">
                      <button type="button" class="woocaplus-test-row" aria-expanded="false" aria-controls="<?= esc_attr($details_id) ?>">
                        <i class="fa-solid fa-circle-info woocaplus-test-status-icon" aria-hidden="true"></i>
                        <span><?= esc_html($test_title) ?></span>
                        <strong>آماده تست</strong>
                        <i class="fa-solid fa-chevron-down woocaplus-test-chevron" aria-hidden="true"></i>
                      </button>
                      <div class="woocaplus-test-details" id="<?= esc_attr($details_id) ?>" hidden>
                        <p><?= esc_html($test_description) ?></p>
                      </div>
                    </div>
                  <?php endforeach; ?>
                </div>
              </div>
              <div class="license-area license-area--left">
                <div class="license__information">
                  <div class="license__information-item">
                    <span class="license__information-label">دامین سایت</span>
                    <span class="license__information-value" id="info-domain"><?= esc_html($site_url) ?></span>
                  </div>
                  <div class="license__information-item">
                    <span class="license__information-label">زمان اتصال</span>
                    <span class="license__information-value"
                      id="info-connection-time"><?= esc_html($connection_time) ?></span>
                  </div>
                  <div class="license__information-item">
                    <span class="license__information-label">تاریخ اتصال</span>
                    <span class="license__information-value"
                      id="info-connection-date"><?= esc_html($connection_date) ?></span>
                  </div>
                  <div class="license__information-item">
                    <span class="license__information-label">آخرین همگام سازی</span>
                    <span class="license__information-value"><?= esc_html($last_sync) ?></span>
                  </div>
                  <div class="license__information-item">
                    <span class="license__information-label">وضعیت</span>
                    <span class="license__information-value <?= esc_attr($status_class) ?>" id="info-status">
                      <?= esc_html($status_label) ?>
                    </span>
                  </div>
                </div>
                <button id="woocaplus-disconnect" class="btn btn--danger btn--block"
                  <?= !$token_exists ? 'disabled' : '' ?>>
                  قطع دسترسی
                </button>
              </div>
            </div>
          </div>

          <?php elseif ($active_tab === 'campaigns') : ?>
          <!-- 🆕 صفحه کمپین‌ها -->
          <div class="license">
            <div class="rsm__title">
              <div class="rsm__title-content">
                <i class="fa-solid fa-bullhorn rsm__title-icon" aria-hidden="true"></i>
                <div class="rsm__title-text">کمپین‌های باشگاه مشتریان</div>
              </div>
              <div class="rsm__title-description">
                مشاهده کمپین‌های فعال، آمار پاداش‌های اعطا شده و لاگ فعالیت‌ها
              </div>
            </div>

            <!-- هدر وضعیت سینک -->
            <div class="campaigns-sync-header">
              <div class="campaigns-sync-info">
                <span class="campaigns-sync-label">آخرین سینک:</span>
                <span class="campaigns-sync-value" id="campaigns-last-sync">در حال بارگذاری...</span>
              </div>
              <button id="campaigns-sync-btn" class="btn btn--green btn--sm">
                <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
                سینک مجدد کمپین‌ها
              </button>
            </div>

            <!-- کارت‌های آمار کلی -->
            <div class="campaigns-stats-grid" id="campaigns-stats-grid">
              <div class="campaigns-stat-card">
                <div class="campaigns-stat-icon" style="background: linear-gradient(135deg, #73c04f 0%, #5cab39 100%);">
                  <i class="fa-solid fa-bullhorn" aria-hidden="true"></i>
                </div>
                <div class="campaigns-stat-content">
                  <span class="campaigns-stat-value" id="stat-total-campaigns">-</span>
                  <span class="campaigns-stat-label">کمپین فعال</span>
                </div>
              </div>
              <div class="campaigns-stat-card">
                <div class="campaigns-stat-icon" style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
                  <i class="fa-solid fa-gift" aria-hidden="true"></i>
                </div>
                <div class="campaigns-stat-content">
                  <span class="campaigns-stat-value" id="stat-total-grants">-</span>
                  <span class="campaigns-stat-label">پاداش اعطا شده</span>
                </div>
              </div>
              <div class="campaigns-stat-card">
                <div class="campaigns-stat-icon" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);">
                  <i class="fa-solid fa-star" aria-hidden="true"></i>
                </div>
                <div class="campaigns-stat-content">
                  <span class="campaigns-stat-value" id="stat-total-points">-</span>
                  <span class="campaigns-stat-label">مجموع امتیاز</span>
                </div>
              </div>
              <div class="campaigns-stat-card">
                <div class="campaigns-stat-icon" style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);">
                  <i class="fa-solid fa-users" aria-hidden="true"></i>
                </div>
                <div class="campaigns-stat-content">
                  <span class="campaigns-stat-value" id="stat-unique-customers">-</span>
                  <span class="campaigns-stat-label">مشتریان یکتا</span>
                </div>
              </div>
            </div>

            <!-- لیست کمپین‌ها -->
            <div class="campaigns-list-container">
              <h3 class="campaigns-section-title">
                <i class="fa-solid fa-list" aria-hidden="true"></i>
                کمپین‌های فعال
              </h3>
              <div id="campaigns-list" class="campaigns-list">
                <div class="campaigns-loading">
                  <i class="fa-solid fa-spinner fa-spin"></i>
                  در حال بارگذاری کمپین‌ها...
                </div>
              </div>
            </div>

            <!-- آخرین پاداش‌ها -->
            <div class="campaigns-recent-container">
              <h3 class="campaigns-section-title">
                <i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>
                آخرین پاداش‌های اعطا شده
              </h3>
              <div id="recent-grants-list" class="campaigns-recent-list">
                <div class="campaigns-loading">
                  <i class="fa-solid fa-spinner fa-spin"></i>
                  در حال بارگذاری...
                </div>
              </div>
            </div>

            <!-- مودال جزئیات -->
            <div id="campaign-grants-modal" class="campaigns-modal" style="display: none;">
              <div class="campaigns-modal-overlay"></div>
              <div class="campaigns-modal-content">
                <div class="campaigns-modal-header">
                  <h3 id="modal-campaign-title">جزئیات کمپین</h3>
                  <button class="campaigns-modal-close" id="modal-close-btn">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                  </button>
                </div>
                <div class="campaigns-modal-body" id="modal-grants-list">
                  <!-- محتوا با JS پر می‌شود -->
                </div>
              </div>
            </div>
          </div>

          <?php elseif ($active_tab === 'settings') : ?>
          <div class="license">
            <div class="rsm__title">
              <div class="rsm__title-content">
                <i class="fa-solid fa-gear rsm__title-icon" aria-hidden="true"></i>
                <div class="rsm__title-text">تنظیمات باشگاه مشتریان</div>
              </div>
              <div class="rsm__title-description">
                فقط تنظیمات نمایش از وردپرس کنترل می‌شود. باقی تنظیمات امتیاز از سمت پنل ووکاپلاس مدیریت می‌شوند.
              </div>
            </div>
            <div class="settings-card settings-card--full">
              <div class="settings-card__head">
                <h3>تنظیمات نمایش</h3>
                <p>کنترل نمایش بخش‌های باشگاه مشتریان در فروشگاه</p>
              </div>
              <div class="settings-card__body">
                <label class="setting-toggle">
                  <div class="setting-toggle__content">
                    <strong>نمایش دکمه عضویت در سبد خرید</strong>
                    <span>اگر مشتری عضو باشگاه نباشد، دکمه عضویت در سبد خرید نمایش داده شود.</span>
                  </div>
                  <div class="setting-toggle__action">
                    <input type="checkbox" id="show_join_cart_button"
                      <?= checked($show_join_cart_button, true, false) ?>>
                    <span class="setting-toggle__switch"></span>
                  </div>
                </label>
                <label class="setting-toggle">
                  <div class="setting-toggle__content">
                    <strong>نمایش اعتبار و تخفیف در سبد خرید</strong>
                    <span>مقدار امتیاز، اعتبار قابل استفاده و تخفیف در سبد خرید نمایش داده شود.</span>
                  </div>
                  <div class="setting-toggle__action">
                    <input type="checkbox" id="show_cart_points_discount"
                      <?= checked($show_cart_points_discount, true, false) ?>>
                    <span class="setting-toggle__switch"></span>
                  </div>
                </label>
                <label class="setting-toggle">
                  <div class="setting-toggle__content">
                    <strong>نمایش امتیاز در صفحه محصول</strong>
                    <span>در صفحه محصول مشخص شود که با خرید آن چند امتیاز دریافت می‌شود.</span>
                  </div>
                  <div class="setting-toggle__action">
                    <input type="checkbox" id="show_product_points" <?= checked($show_product_points, true, false) ?>>
                    <span class="setting-toggle__switch"></span>
                  </div>
                </label>
                <div class="settings-actions">
                  <button id="woocaplus-save-settings" class="btn btn--green">ذخیره تنظیمات</button>
                </div>
              </div>
            </div>
            <div class="settings-note-card">
              <div class="settings-note-card__icon"><i class="fa-solid fa-circle-info" aria-hidden="true"></i></div>
              <div class="settings-note-card__content">
                <strong>نکته</strong>
                <p>
                  نرخ امتیاز، قوانین باشگاه، سطح‌ها و پاداش‌ها از سمت پنل ووکاپلاس مدیریت می‌شوند و در وردپرس فقط همین
                  سه تنظیم نمایش قابل کنترل هستند.
                </p>
                <a href="<?= esc_url($panel_url) ?>" target="_blank" class="settings-note-card__link">ورود به پنل
                  ووکاپلاس</a>
              </div>
            </div>
          </div>

          <?php else : ?>
          <div class="license license--placeholder">
            <div class="rsm__title">
              <div class="rsm__title-content">
                <i class="fa-solid fa-gear rsm__title-icon" aria-hidden="true"></i>
                <div class="rsm__title-text">این بخش در حال توسعه است</div>
              </div>
              <div class="rsm__title-description">تب انتخاب شده هنوز تکمیل نشده است.</div>
            </div>
          </div>
          <?php endif; ?>
        </div>
      </div>
    </section>
  </div>
</div>
