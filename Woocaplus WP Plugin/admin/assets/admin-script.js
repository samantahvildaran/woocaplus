jQuery(document).ready(function ($) {
  const ltrFieldHints = /email|mail|password|pass|phone|mobile|tel|national.?id|national.?code|card|sheba|iban|account|postal|zip|amount|price|number|code|token|username|url|domain|ایمیل|رمز|گذرواژه|تلفن|موبایل|شماره|کد ملی|کارت|شبا|حساب|پستی|مبلغ|قیمت|دامنه|توکن/i;
  const rtlFieldHints = /name|first.?name|last.?name|full.?name|title|description|address|city|province|نام|نام خانوادگی|عنوان|توضیح|آدرس|شهر|استان/i;
  const searchFieldHints = /search|query|filter|جست|فیلتر/i;

  function setAutomaticFieldDirection(field) {
    if (!field || field.dataset.directionLock === "true") return;
    const type = String(field.type || "text").toLowerCase();
    const inputMode = field.getAttribute("inputmode") || "";
    const hints = [field.name, field.id, field.placeholder, field.autocomplete, field.getAttribute("aria-label")].filter(Boolean).join(" ");
    const isSearch = type === "search" || searchFieldHints.test(hints);
    const firstCharacter = String(field.value || "").match(/[\u0600-\u06FFA-Za-z0-9]/)?.[0] || "";
    let direction = "rtl";

    if (isSearch) {
      direction = /[A-Za-z0-9]/.test(firstCharacter) ? "ltr" : "rtl";
    } else if (["number", "password", "email", "tel", "url"].includes(type) || /numeric|decimal|tel|email|url/.test(inputMode) || ltrFieldHints.test(hints)) {
      direction = "ltr";
    } else if (rtlFieldHints.test(hints) || field.tagName === "TEXTAREA") {
      direction = "rtl";
    } else if (/[A-Za-z0-9]/.test(firstCharacter)) {
      direction = "ltr";
    }

    field.setAttribute("dir", direction);
    field.style.textAlign = direction === "ltr" ? "left" : "right";
  }

  const directionalFieldSelector = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="file"]), textarea';
  $(directionalFieldSelector).each(function () { setAutomaticFieldDirection(this); });
  $(document).on("input focusin", directionalFieldSelector, function () { setAutomaticFieldDirection(this); });

  function showAdminNotice(message, type = "success") {
    const safeMessage = $("<div>").text(String(message || "")).html();
    $("#woocaplus-admin-feedback").remove();
    $("#woocaplus-crm-root").prepend(
      `<div id="woocaplus-admin-feedback" class="notice notice-${type} is-dismissible" role="alert"><p>${safeMessage}</p></div>`,
    );
  }

  $(document).on("click", ".license__accordion-title", function () {
    const $accordion = $(this).closest(".license__accordion");
    const $content = $accordion.find(".license__accordion-content");
    const isOpen = $content.is(":visible");

    $(".license__accordion-content").slideUp(200);
    $(".license__accordion-title").removeClass("open");

    if (!isOpen) {
      $content.slideDown(200);
      $(this).addClass("open");
    }
  });

  $("#woocaplus-connect").on("click", function () {
    if ($(this).prop("disabled")) return;
    startAllTests();
  });

  $("#woocaplus-disconnect").on("click", function () {
    if ($(this).prop("disabled")) return;
    if (!$(this).data("confirm")) {
      $(this).data("confirm", true).text("برای تأیید دوباره کلیک کنید");
      showAdminNotice("برای قطع اتصال، یک‌بار دیگر روی دکمه کلیک کنید.", "warning");
      setTimeout(() => $(this).removeData("confirm").text("قطع دسترسی"), 5000);
      return;
    }

    $.post(
      woocaplus_loyalty.ajax_url,
      {
        action: "woocaplus_loyalty_disconnect",
        nonce: woocaplus_loyalty.nonce_sync,
      },
      function (r) {
        if (r.success) {
          setConnectionStatus("disconnected");
          $("#info-status")
            .text("عدم اتصال")
            .removeClass("color-green color-orange")
            .addClass("color-red");
          showAdminNotice("دسترسی قطع شد.");
          location.reload();
        } else {
          showAdminNotice(r?.data?.message || "خطا در قطع دسترسی", "error");
        }
      },
    ).fail(function () {
      showAdminNotice("خطای شبکه در قطع دسترسی", "error");
    });
  });

  $("#woocaplus-save-settings").on("click", function () {
    const $btn = $(this);
    const originalText = $btn.text();
    $btn.prop("disabled", true).text("در حال ذخیره...");

    $.post(
      woocaplus_loyalty.ajax_url,
      {
        action: "woocaplus_loyalty_save_settings",
        nonce: woocaplus_loyalty.nonce_save,
        show_join_cart_button: $("#show_join_cart_button").is(":checked")
          ? 1
          : 0,
        show_cart_points_discount: $("#show_cart_points_discount").is(
          ":checked",
        )
          ? 1
          : 0,
        show_product_points: $("#show_product_points").is(":checked") ? 1 : 0,
      },
      function (r) {
        if (r.success) {
          showAdminNotice(r?.data?.message || "تنظیمات ذخیره شد.");
        } else {
          showAdminNotice(r?.data?.message || "خطا در ذخیره تنظیمات", "error");
        }
        $btn.prop("disabled", false).text(originalText);
      },
    ).fail(function () {
      showAdminNotice("خطا در ارتباط با سرور", "error");
      $btn.prop("disabled", false).text(originalText);
    });
  });

  let isRunning = false;
  $(document).on("click", ".woocaplus-test-row", function () {
    const $button = $(this);
    const $details = $button.next(".woocaplus-test-details");
    const shouldOpen = $button.attr("aria-expanded") !== "true";

    $(".woocaplus-test-row[aria-expanded=\"true\"]")
      .not($button)
      .attr("aria-expanded", "false")
      .next(".woocaplus-test-details")
      .stop(true, true)
      .slideUp(180, function () {
        $(this).attr("hidden", "hidden");
      });

    $button.attr("aria-expanded", shouldOpen ? "true" : "false");
    if (shouldOpen) {
      $details.removeAttr("hidden").hide().stop(true, true).slideDown(180);
    } else {
      $details.stop(true, true).slideUp(180, function () {
        $(this).attr("hidden", "hidden");
      });
    }
  });

  function setTestStatus(id, status, label, output) {
    const $item = $(`.woocaplus-test-item[data-test="${id}"]`);
    const $row = $item.find(".woocaplus-test-row");
    $item.removeClass("is-loading is-success is-error").addClass(`is-${status}`);
    const icon = status === "success" ? "fa-circle-check" : status === "error" ? "fa-circle-xmark" : "fa-spinner woocaplus-test-spinner";
    $row.find(".woocaplus-test-status-icon").attr("class", `fa-solid ${icon} woocaplus-test-status-icon`);
    $row.find("strong").text(label);
    if (output) {
      $item.find(".woocaplus-test-details p").text(output);
    }
  }

  function runAjaxTest(action) {
    return $.ajax({
      url: woocaplus_loyalty.ajax_url,
      method: "POST",
      data: { action, nonce: woocaplus_loyalty.nonce_test },
    });
  }

  function startAllTests() {
    if (isRunning) return;
    isRunning = true;
    const $btn = $("#woocaplus-connect");
    $btn.prop("disabled", true).text("در حال بررسی اتصال...");

    setTestStatus("endpoint", "loading", "در حال بررسی", "در حال بررسی دسترسی به API افزونه...");
    setTestStatus("auth", "loading", "در حال بررسی", "در انتظار پاسخ اعتبارسنجی سرور...");
    setTestStatus("sync", "loading", "در انتظار", "پس از تأیید اتصال اجرا می‌شود.");

    runAjaxTest("woocaplus_loyalty_test_secure_connection").then((secure) => {
      if (secure.success) {
        const secureMessage = secure?.data?.message || "اعتبار اتصال با پاسخ سرور تأیید شد.";
        setTestStatus("endpoint", "success", "در دسترس", "API افزونه با موفقیت پاسخ داد.");
        setTestStatus("auth", "success", "معتبر", secureMessage);
        setTestStatus("sync", "loading", "در حال همگام‌سازی", "در حال دریافت آمار و تنظیمات واقعی باشگاه...");
        return runAjaxTest("woocaplus_loyalty_test_sync");
      }
      const secureError = secure?.data?.message || "اعتبار اتصال تأیید نشد";
      setTestStatus("endpoint", "error", "ناموفق", secureError);
      setTestStatus("auth", "error", "نامعتبر", secureError);
      throw new Error(secureError);
    }).then((sync) => {
      const res = { success: !!sync.success, message: sync?.data?.message || "" };
      if (res.success) {
        setTestStatus("sync", "success", "موفق", res.message || "داده‌های واقعی با موفقیت همگام‌سازی شدند.");
        const now = new Date();
        const timeText = now.toLocaleTimeString("fa-IR");
        const dateText = now.toLocaleDateString("fa-IR");
        $("#info-connection-time").text(timeText);
        $("#info-connection-date").text(dateText);
        $("#info-status")
          .text("متصل")
          .removeClass("color-orange color-red")
          .addClass("color-green");

        $.post(woocaplus_loyalty.ajax_url, {
          action: "woocaplus_loyalty_update_connection_info",
          nonce: woocaplus_loyalty.nonce_save,
          time: timeText,
          date: dateText,
        });
        setConnectionStatus("success");
        $("#woocaplus-connection-message").text(res.message || "اتصال با پاسخ معتبر سرور تأیید شد.");
        showAdminNotice(res.message || "اتصال با پاسخ معتبر سرور تأیید شد.");
      } else {
        setTestStatus("sync", "error", "ناموفق", res.message || "همگام‌سازی داده‌های واقعی ناموفق بود.");
        $("#info-status")
          .text("خطا")
          .removeClass("color-green color-orange")
          .addClass("color-red");
        setConnectionStatus("error");
        $("#woocaplus-connection-message").text(res.message || "اتصال تأیید نشد.");
        showAdminNotice(res.message || "اتصال تأیید نشد.", "error");
      }
    }).catch((error) => {
      $(".woocaplus-test-row.is-loading").each(function () {
        const id = $(this).data("test");
        setTestStatus(id, "error", "ناموفق", error?.message || "اجرای این تست ناموفق بود.");
      });
      setConnectionStatus("error");
      const message = error?.message || "ارتباط با سرور ناموفق بود.";
      $("#woocaplus-connection-message").text(message);
      showAdminNotice(message, "error");
    }).always(() => {
      $btn.prop("disabled", false).text("بررسی اتصال");
      isRunning = false;
    });
  }

  function setConnectionStatus(status) {
    const $icon = $("#connection-status-icon");
    const $card = $("#connection-status-card");
    const $text = $("#woocaplus-sync-box-text");
    $icon.removeClass("is-connected is-pending is-error");
    $card.removeClass("is-connected is-pending is-error");
    $text.removeClass("color-green color-orange color-red");

    switch (status) {
      case "success":
        $icon.addClass("is-connected");
        $card.addClass("is-connected");
        $icon.html(
          '<i class="fa-solid fa-circle-check" aria-hidden="true"></i>',
        );
        $text.text("اتصال تأیید شده").addClass("color-green");
        break;
      case "error":
        $icon.addClass("is-error");
        $card.addClass("is-error");
        $icon.html(
          '<i class="fa-solid fa-circle-xmark" aria-hidden="true"></i>',
        );
        $text.text("خطا در اتصال").addClass("color-red");
        break;
      default:
        $icon.addClass("is-pending");
        $card.addClass("is-pending");
        $icon.html(
          '<i class="fa-solid fa-circle-xmark" aria-hidden="true"></i>',
        );
        $text.text("عدم اتصال به سرور").addClass("color-red");
    }
  }


  // ═══════════════════════════════════════════════════════════════
  // 🆕 کدهای جدید برای تب کمپین‌ها
  // ═══════════════════════════════════════════════════════════════

  const kindLabels = {
    welcome: "خوش‌آمدگویی",
    birthday: "تولد",
    winback: "بازگشت مشتری",
    abandoned_cart: "سبد رهاشده",
    referral: "دعوت دوستان",
    profile_completion: "تکمیل پروفایل",
  };

  const kindIcons = {
    welcome: "fa-hand-wave",
    birthday: "fa-cake-candles",
    winback: "fa-rotate-left",
    abandoned_cart: "fa-cart-arrow-down",
    referral: "fa-user-plus",
    profile_completion: "fa-user-pen",
  };

  const kindColors = {
    welcome: "#73c04f",
    birthday: "#ec4899",
    winback: "#f59e0b",
    abandoned_cart: "#8b5cf6",
    referral: "#3b82f6",
    profile_completion: "#06b6d4",
  };

  const rewardTypeLabels = {
    fixed_points: "امتیاز ثابت",
    bonus_points: "امتیاز جایزه",
    percent_discount: "تخفیف درصدی",
    exclusive_percent: "تخفیف ویژه",
    fixed_discount_code: "کد تخفیف",
    wallet_credit: "اعتبار کیف پول",
    double_points: "امتیاز دوبل",
  };

  // بارگذاری خودکار وقتی تب کمپین‌ها فعال است
  if ($("#campaigns-list").length > 0) {
    loadCampaignsOverview();
    loadRecentGrants();
  }

  // دکمه سینک مجدد
  $("#campaigns-sync-btn").on("click", function () {
    const $btn = $(this);
    $btn
      .prop("disabled", true)
      .html('<i class="fa-solid fa-spinner fa-spin"></i> در حال سینک...');

    $.post(
      woocaplus_loyalty.ajax_url,
      {
        action: "woocaplus_sync_campaigns_now",
        nonce: woocaplus_loyalty.nonce_save,
      },
      function (r) {
        if (r.success) {
          loadCampaignsOverview();
          loadRecentGrants();
          showAdminNotice("کمپین‌ها با موفقیت سینک شدند.");
        } else {
          showAdminNotice("خطا: " + (r?.data?.message || r?.message || "خطای نامشخص"), "error");
        }
        $btn
          .prop("disabled", false)
          .html('<i class="fa-solid fa-arrows-rotate"></i> سینک مجدد کمپین‌ها');
      },
    ).fail(function () {
      showAdminNotice("خطای شبکه در سینک کمپین‌ها", "error");
      $btn
        .prop("disabled", false)
        .html('<i class="fa-solid fa-arrows-rotate"></i> سینک مجدد کمپین‌ها');
    });
  });

  function loadCampaignsOverview() {
    $.post(
      woocaplus_loyalty.ajax_url,
      {
        action: "woocaplus_get_campaigns_overview",
        nonce: woocaplus_loyalty.nonce_save,
      },
      function (response) {
        if (response.success && response.campaigns) {
          renderCampaigns(response);
        } else {
          $("#campaigns-list").html(
            '<div class="campaigns-empty"><i class="fa-solid fa-inbox"></i><p>خطا در بارگذاری کمپین‌ها</p></div>',
          );
        }
      },
    ).fail(function () {
      $("#campaigns-list").html(
        '<div class="campaigns-empty"><i class="fa-solid fa-exclamation-triangle"></i><p>خطای شبکه در بارگذاری</p></div>',
      );
    });
  }

  function renderCampaigns(data) {
    const campaigns = data.campaigns || [];
    const lastSync = data.last_sync || "هنوز سینک نشده";
    const syncError = data.sync_error || "";

    // نمایش زمان آخرین سینک
    $("#campaigns-last-sync").text(lastSync);

    // Global unique customers cannot be calculated by summing individual cards:
    // the same customer may receive rewards from multiple campaigns.
    const totals = data.global_stats || {};
    const totalGrants = Number(totals.total_grants || 0);
    const totalPoints = Number(totals.total_points || 0);
    const uniqueCustomers = Number(totals.unique_customers || 0);

    // به‌روزرسانی کارت‌های آمار
    $("#stat-total-campaigns").text(campaigns.length.toLocaleString("fa-IR"));
    $("#stat-total-grants").text(totalGrants.toLocaleString("fa-IR"));
    $("#stat-total-points").text(totalPoints.toLocaleString("fa-IR"));
    $("#stat-unique-customers").text(
      uniqueCustomers.toLocaleString("fa-IR"),
    );

    // نمایش خطای سینک در صورت وجود
    $(".campaigns-sync-error").remove();
    if (syncError) {
      $(".campaigns-sync-header").after(
        '<div class="campaigns-sync-error"><i class="fa-solid fa-exclamation-triangle"></i> خطای آخرین سینک: ' +
          escapeHtml(syncError) +
          "</div>",
      );
    }

    // نمایش لیست کمپین‌ها
    if (campaigns.length === 0) {
      $("#campaigns-list").html(
        '<div class="campaigns-empty">' +
          '<i class="fa-solid fa-inbox"></i>' +
          "<p>هیچ کمپین فعالی یافت نشد.</p>" +
          "<span>کمپین‌ها از پنل ووکاپلاس سینک می‌شوند.</span>" +
          "</div>",
      );
      return;
    }

    let html = "";
    campaigns.forEach(function (campaign) {
      const color = kindColors[campaign.kind] || "#6b7280";
      const icon = kindIcons[campaign.kind] || "fa-bullhorn";
      const kindLabel =
        kindLabels[campaign.kind] || campaign.kind_label || campaign.kind;
      const rewardLabel =
        rewardTypeLabels[campaign.reward_type] || campaign.reward_type;

      html +=
        '<div class="campaign-card" data-campaign-id="' +
        escapeAttr(campaign.id) +
        '">';
      html += '<div class="campaign-card-header">';
      html +=
        '<div class="campaign-card-icon" style="background: ' +
        color +
        "20; color: " +
        color +
        ';">';
      html += '<i class="fa-solid ' + icon + '"></i>';
      html += "</div>";
      html += '<div class="campaign-card-info">';
      html +=
        '<h4 class="campaign-card-title">' +
        escapeHtml(campaign.title) +
        "</h4>";
      html +=
        '<span class="campaign-card-kind" style="background: ' +
        color +
        "20; color: " +
        color +
        ';">' +
        escapeHtml(kindLabel) +
        "</span>";
      html += "</div>";
      html += '<div class="campaign-card-action">';
      html +=
        '<button class="btn btn--sm btn--outline view-grants-btn" data-campaign-id="' +
        escapeAttr(campaign.id) +
        '" data-campaign-title="' +
        escapeAttr(campaign.title) +
        '">';
      html += '<i class="fa-solid fa-eye"></i> جزئیات';
      html += "</button>";
      html += "</div>";
      html += "</div>";

      html += '<div class="campaign-card-stats">';
      html += '<div class="campaign-stat">';
      html +=
        '<span class="campaign-stat-value">' +
        (campaign.total_grants || 0).toLocaleString("fa-IR") +
        "</span>";
      html += '<span class="campaign-stat-label">پاداش</span>';
      html += "</div>";
      html += '<div class="campaign-stat">';
      html +=
        '<span class="campaign-stat-value">' +
        (campaign.unique_customers || 0).toLocaleString("fa-IR") +
        "</span>";
      html += '<span class="campaign-stat-label">مشتری</span>';
      html += "</div>";
      html += '<div class="campaign-stat">';
      html +=
        '<span class="campaign-stat-value">' +
        (campaign.total_points || 0).toLocaleString("fa-IR") +
        "</span>";
      html += '<span class="campaign-stat-label">امتیاز</span>';
      html += "</div>";
      html += '<div class="campaign-stat">';
      html +=
        '<span class="campaign-stat-value">' +
        formatReward(campaign) +
        "</span>";
      html += '<span class="campaign-stat-label">نوع پاداش</span>';
      html += "</div>";
      html += "</div>";

      if (campaign.last_grant_at) {
        html += '<div class="campaign-card-footer">';
        html +=
          '<i class="fa-solid fa-clock"></i> آخرین پاداش: ' +
          formatDate(campaign.last_grant_at);
        html += "</div>";
      }

      html += "</div>";
    });

    $("#campaigns-list").html(html);
  }

  function formatReward(campaign) {
    const type = campaign.reward_type;
    const amount = campaign.reward_amount;

    if (!type) return "-";

    switch (type) {
      case "fixed_points":
      case "bonus_points":
        return (parseInt(amount) || 0).toLocaleString("fa-IR") + " امتیاز";
      case "percent_discount":
      case "exclusive_percent":
        return (parseFloat(amount) || 0).toLocaleString("fa-IR") + "%";
      case "fixed_discount_code":
      case "wallet_credit":
        return (parseFloat(amount) || 0).toLocaleString("fa-IR") + " تومان";
      case "double_points":
        return (parseFloat(amount) || 2).toLocaleString("fa-IR") + " برابر";
      default:
        return rewardTypeLabels[type] || type;
    }
  }

  function loadRecentGrants() {
    $.post(
      woocaplus_loyalty.ajax_url,
      {
        action: "woocaplus_get_recent_grants",
        nonce: woocaplus_loyalty.nonce_save,
      },
      function (response) {
        if (response.success && response.grants) {
          renderRecentGrants(response.grants);
        } else {
          $("#recent-grants-list").html(
            '<div class="campaigns-empty"><p>پاداشی ثبت نشده است.</p></div>',
          );
        }
      },
    ).fail(function () {
      $("#recent-grants-list").html(
        '<div class="campaigns-empty"><p>خطا در بارگذاری</p></div>',
      );
    });
  }

  function renderRecentGrants(grants) {
    if (!grants || grants.length === 0) {
      $("#recent-grants-list").html(
        '<div class="campaigns-empty"><i class="fa-solid fa-inbox"></i><p>هنوز پاداشی اعطا نشده است.</p></div>',
      );
      return;
    }

    let html = '<div class="grants-table-wrap"><table class="grants-table">';
    html += "<thead><tr>";
    html += "<th>کمپین</th>";
    html += "<th>مشتری</th>";
    html += "<th>نوع پاداش</th>";
    html += "<th>مقدار</th>";
    html += "<th>زمان</th>";
    html += "</tr></thead>";
    html += "<tbody>";

    grants.forEach(function (grant) {
      const color = kindColors[grant.campaign_kind] || "#6b7280";

      html += "<tr>";
      html +=
        '<td><span class="grant-kind-badge" style="background: ' +
        color +
        "20; color: " +
        color +
        ';">' +
        escapeHtml(grant.kind_label || grant.campaign_kind) +
        "</span></td>";
      html += "<td>";
      html += '<div class="grant-customer">';
      html +=
        '<span class="grant-customer-name">' +
        escapeHtml(grant.customer_name || "نامشخص") +
        "</span>";
      if (grant.customer_phone) {
        html +=
          '<span class="grant-customer-phone">' +
          escapeHtml(grant.customer_phone) +
          "</span>";
      }
      html += "</div>";
      html += "</td>";
      html +=
        "<td>" +
        escapeHtml(rewardTypeLabels[grant.reward_type] || grant.reward_type) +
        "</td>";
      html += "<td>" + formatGrantValue(grant) + "</td>";
      html += "<td>" + formatDate(grant.created_at) + "</td>";
      html += "</tr>";
    });

    html += "</tbody></table></div>";
    $("#recent-grants-list").html(html);
  }

  function formatGrantValue(grant) {
    if (grant.points > 0) {
      return (
        '<span class="grant-value grant-value-points"><i class="fa-solid fa-star"></i> ' +
        grant.points.toLocaleString("fa-IR") +
        " امتیاز</span>"
      );
    }
    if (grant.amount > 0) {
      return (
        '<span class="grant-value grant-value-amount"><i class="fa-solid fa-coins"></i> ' +
        grant.amount.toLocaleString("fa-IR") +
        " تومان</span>"
      );
    }
    if (grant.coupon_code) {
      return (
        '<span class="grant-value grant-value-coupon"><i class="fa-solid fa-ticket"></i> ' +
        escapeHtml(grant.coupon_code) +
        "</span>"
      );
    }
    return "-";
  }

  // کلیک روی دکمه جزئیات
  $(document).on("click", ".view-grants-btn", function () {
    const campaignId = $(this).data("campaign-id");
    const campaignTitle = $(this).data("campaign-title");
    loadCampaignGrants(campaignId, campaignTitle);
  });

  function loadCampaignGrants(campaignId, campaignTitle) {
    $("#modal-campaign-title").text("جزئیات: " + campaignTitle);
    $("#modal-grants-list").html(
      '<div class="campaigns-loading"><i class="fa-solid fa-spinner fa-spin"></i> در حال بارگذاری...</div>',
    );
    $("#campaign-grants-modal").fadeIn(200);

    $.post(
      woocaplus_loyalty.ajax_url,
      {
        action: "woocaplus_get_campaign_grants",
        nonce: woocaplus_loyalty.nonce_save,
        campaign_id: campaignId,
      },
      function (response) {
        if (response.success && response.grants) {
          renderModalGrants(response.grants, response.total);
        } else {
          $("#modal-grants-list").html(
            '<div class="campaigns-empty"><p>پاداشی یافت نشد.</p></div>',
          );
        }
      },
    ).fail(function () {
      $("#modal-grants-list").html(
        '<div class="campaigns-empty"><p>خطا در بارگذاری</p></div>',
      );
    });
  }

  function renderModalGrants(grants, total) {
    if (!grants || grants.length === 0) {
      $("#modal-grants-list").html(
        '<div class="campaigns-empty"><i class="fa-solid fa-inbox"></i><p>هنوز پاداشی برای این کمپین اعطا نشده است.</p></div>',
      );
      return;
    }

    let html = '<div class="modal-grants-summary">';
    html +=
      '<span><i class="fa-solid fa-gift"></i> مجموع پاداش‌ها: <strong>' +
      total.toLocaleString("fa-IR") +
      "</strong></span>";
    html += "</div>";

    html +=
      '<div class="grants-table-wrap"><table class="grants-table grants-table--modal">';
    html += "<thead><tr>";
    html += "<th>مشتری</th>";
    html += "<th>موبایل</th>";
    html += "<th>نوع پاداش</th>";
    html += "<th>مقدار</th>";
    html += "<th>کد کوپن</th>";
    html += "<th>تریگر</th>";
    html += "<th>زمان</th>";
    html += "</tr></thead>";
    html += "<tbody>";

    grants.forEach(function (grant) {
      html += "<tr>";
      html += "<td>" + escapeHtml(grant.customer_name || "-") + "</td>";
      html += "<td>" + escapeHtml(grant.customer_phone || "-") + "</td>";
      html +=
        "<td>" +
        escapeHtml(rewardTypeLabels[grant.reward_type] || grant.reward_type) +
        "</td>";
      html += "<td>" + formatGrantValue(grant) + "</td>";
      html +=
        "<td>" +
        (grant.coupon_code
          ? "<code>" + escapeHtml(grant.coupon_code) + "</code>"
          : "-") +
        "</td>";
      html += "<td>" + escapeHtml(formatTrigger(grant.trigger)) + "</td>";
      html += "<td>" + formatDate(grant.created_at) + "</td>";
      html += "</tr>";
    });

    html += "</tbody></table></div>";
    $("#modal-grants-list").html(html);
  }

  function formatTrigger(trigger) {
    const triggers = {
      join: "عضویت",
      backfill: "تکمیل گذشته",
      birthday_window: "بازه تولد",
      inactive: "غیرفعال",
      profile_complete: "تکمیل پروفایل",
      abandoned_complete: "تکمیل سبد",
    };
    return triggers[trigger] || trigger || "-";
  }

  // بستن مودال
  $(document).on(
    "click",
    "#modal-close-btn, .campaigns-modal-overlay",
    function () {
      $("#campaign-grants-modal").fadeOut(200);
    },
  );

  // توابع کمکی
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function formatDate(dateStr) {
    if (!dateStr) return "-";
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;

      const now = new Date();
      const diff = now - date;
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);

      if (minutes < 1) return "همین الان";
      if (minutes < 60) return minutes + " دقیقه پیش";
      if (hours < 24) return hours + " ساعت پیش";
      if (days < 7) return days + " روز پیش";

      return (
        date.toLocaleDateString("fa-IR") +
        " " +
        date.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })
      );
    } catch (e) {
      return dateStr;
    }
  }
});
