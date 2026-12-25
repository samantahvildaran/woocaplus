(function () {
  if (!window.woocaplusClubTracker) return;
  var cfg = window.woocaplusClubTracker;
  var KEY = "woocaplus_visitor_key";
  var visitor = localStorage.getItem(KEY);
  if (!visitor) {
    visitor = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(KEY, visitor);
  }
  var startedAt = new Date().toISOString();
  var pageViews = 1;
  var lastBeat = Date.now();
  var accumulated = 0;

  function flush(force) {
    var now = Date.now();
    accumulated += Math.max(0, Math.floor((now - lastBeat) / 1000));
    lastBeat = now;
    if (!force && accumulated < 5) return;
    var payload = {
      action: "woocaplus_club_flush_session",
      nonce: cfg.nonce,
      visitorKey: visitor,
      customerId: cfg.customer_id || "",
      isMember: cfg.is_member ? "1" : "0",
      durationSeconds: accumulated,
      pageViews: pageViews,
      startedAt: startedAt,
      lastSeenAt: new Date().toISOString(),
    };
    accumulated = 0;
    pageViews = 0;
    if (navigator.sendBeacon) {
      var fd = new FormData();
      Object.keys(payload).forEach(function (k) {
        fd.append(k, payload[k]);
      });
      navigator.sendBeacon(cfg.ajax_url, fd);
    } else {
      var xhr = new XMLHttpRequest();
      xhr.open("POST", cfg.ajax_url, true);
      xhr.setRequestHeader(
        "Content-Type",
        "application/x-www-form-urlencoded",
      );
      xhr.send(
        Object.keys(payload)
          .map(function (k) {
            return (
              encodeURIComponent(k) + "=" + encodeURIComponent(payload[k])
            );
          })
          .join("&"),
      );
    }
  }

  setInterval(function () {
    flush(false);
  }, cfg.interval_ms || 30000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush(true);
  });
  window.addEventListener("pagehide", function () {
    flush(true);
  });
})();
