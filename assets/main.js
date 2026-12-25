/* The Ax Edge Barbershop — preview site interactions (no dependencies) */
(function () {
  "use strict";

  /* ---------- Hours (Central Time) ---------- */
  var HOURS = [
    { day: 0, name: "Sunday", open: null, close: null, label: "Closed" },
    { day: 1, name: "Monday", open: 720, close: 1020, label: "12:00 PM – 5:00 PM" },
    { day: 2, name: "Tuesday", open: 720, close: 1020, label: "12:00 PM – 5:00 PM" },
    { day: 3, name: "Wednesday", open: null, close: null, label: "Closed" },
    { day: 4, name: "Thursday", open: 720, close: 1020, label: "12:00 PM – 5:00 PM" },
    { day: 5, name: "Friday", open: 720, close: 1020, label: "12:00 PM – 5:00 PM" },
    { day: 6, name: "Saturday", open: 600, close: 840, label: "10:00 AM – 2:00 PM" }
  ];
  var DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function centralNow(date) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date || new Date());
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    var day = DAY_INDEX[map.weekday];
    var hour = Number(map.hour) % 24;
    var minute = Number(map.minute);
    return { day: day, minutes: hour * 60 + minute };
  }

  function formatTime(mins) {
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ":" + (m === 0 ? "00" : String(m).padStart(2, "0")) + " " + suffix;
  }

  function isOpen(now) {
    var h = HOURS[now.day];
    return h.open != null && now.minutes >= h.open && now.minutes < h.close;
  }

  function nextOpening(now) {
    var today = HOURS[now.day];
    if (today.open != null && now.minutes < today.open) return { when: "today", open: today.open };
    for (var i = 1; i <= 7; i++) {
      var h = HOURS[(now.day + i) % 7];
      if (h.open != null) return { when: i === 1 ? "tomorrow" : h.name, open: h.open };
    }
    return null;
  }

  function statusFor(now) {
    if (isOpen(now)) {
      return { open: true, label: "Open now", detail: "Until " + formatTime(HOURS[now.day].close) + " · Central Time" };
    }
    var next = nextOpening(now);
    return {
      open: false,
      label: "Closed now",
      detail: next ? "Opens " + next.when + " at " + formatTime(next.open) + " · Central Time" : "See weekly hours · Central Time"
    };
  }

  function renderStatus(el, status) {
    if (!el) return;
    el.dataset.state = status.open ? "open" : "closed";
    el.replaceChildren();
    var dot = document.createElement("span");
    dot.className = "status-dot";
    dot.setAttribute("aria-hidden", "true");
    var label = document.createElement("span");
    label.textContent = status.label;
    var detail = document.createElement("span");
    detail.className = "status-detail";
    detail.textContent = status.detail;
    el.append(dot, label, detail);
  }

  function updateHours() {
    var now;
    try { now = centralNow(); } catch (e) { return; }
    var status = statusFor(now);
    renderStatus(document.getElementById("hero-status"), status);
    renderStatus(document.getElementById("hours-status"), status);
    document.querySelectorAll(".hours-table tr[data-day]").forEach(function (row) {
      var today = Number(row.getAttribute("data-day")) === now.day;
      row.classList.toggle("is-today", today);
      if (today) row.setAttribute("aria-current", "date");
      else row.removeAttribute("aria-current");
    });
    var card = document.getElementById("hero-card-hours");
    if (card) card.textContent = status.label + " · " + HOURS[now.day].name + " " + HOURS[now.day].label;
  }

  /* ---------- Preview banner ---------- */
  var BANNER_KEY = "ax-edge-preview-banner";

  function syncBannerHeight() {
    var banner = document.getElementById("preview-banner");
    var h = banner && !banner.hidden ? banner.offsetHeight : 0;
    document.documentElement.style.setProperty("--banner-h", h + "px");
  }

  function initBanner() {
    var banner = document.getElementById("preview-banner");
    var btn = document.getElementById("banner-dismiss");
    if (!banner || !btn) return;
    var dismissed = false;
    try { dismissed = sessionStorage.getItem(BANNER_KEY) === "dismissed"; } catch (e) {}
    if (dismissed) {
      banner.hidden = true;
      document.body.classList.add("banner-dismissed");
    }
    btn.addEventListener("click", function () {
      banner.hidden = true;
      document.body.classList.add("banner-dismissed");
      try { sessionStorage.setItem(BANNER_KEY, "dismissed"); } catch (e) {}
      syncBannerHeight();
    });
  }

  /* ---------- Services ---------- */
  var SERVICES = [
    { id: "straight-razor-shaves", name: "Straight Razor Shaves", description: "Straight razor shaves are one of the specialties of this upscale country barbershop.", photos: [] },
    { id: "straight-razor-edge-ups", name: "Straight Razor Edge Ups", description: "Straight razor edge ups are offered for a clean, finished edge.", photos: [] },
    { id: "beard-detailing", name: "Beard Detailing", description: "Beard detailing is available alongside the shop’s cuts and shaves.", photos: [] },
    { id: "tapers-clean-fades", name: "Tapers & Clean Fades", description: "Tapers and clean fades are part of the cuts offered in the chair.", photos: [] },
    { id: "high-and-tights", name: "High & Tights", description: "High and tights are one of the classic cuts offered here.", photos: [] },
    { id: "gentlemens-cuts", name: "Gentlemen's Cuts", description: "Gentlemen's cuts are available for a classic barbershop finish.", photos: [] }
  ];

  function safePhoto(src) {
    if (typeof src !== "string") return false;
    var s = src.trim();
    if (!s) return false;
    if (s.indexOf("./") === 0 || s.indexOf("photos/") === 0) return true;
    try {
      var u = new URL(s, "https://example.invalid");
      return u.protocol === "https:" || u.protocol === "http:";
    } catch (e) { return false; }
  }

  function buildPhotos(list) {
    var wrap = document.createElement("div");
    wrap.className = "service-photos";
    var photos = (Array.isArray(list) ? list : []).filter(safePhoto);
    if (!photos.length) {
      var ph = document.createElement("div");
      ph.className = "photo-placeholder";
      var inner = document.createElement("span");
      inner.className = "photo-placeholder-text";
      inner.textContent = "Real shop photos coming soon — ask us about adding your cuts here";
      ph.append(inner);
      wrap.append(ph);
      return wrap;
    }
    var grid = document.createElement("div");
    grid.className = "photo-grid";
    photos.forEach(function (src, i) {
      var img = document.createElement("img");
      img.src = src;
      img.alt = "Shop photo " + (i + 1);
      img.loading = "lazy";
      grid.append(img);
    });
    wrap.append(grid);
    return wrap;
  }

  function setExpanded(card, toggle, panel, open) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    card.classList.toggle("is-open", open);
    if (open) panel.removeAttribute("inert");
    else panel.setAttribute("inert", "");
    panel.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function initServices() {
    var grid = document.getElementById("service-grid");
    if (!grid) return;
    SERVICES.forEach(function (svc) {
      var card = document.createElement("li");
      card.className = "service-card";

      var panelId = "service-panel-" + svc.id;
      var toggleId = "service-toggle-" + svc.id;

      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "service-toggle";
      toggle.id = toggleId;
      toggle.setAttribute("aria-controls", panelId);

      var name = document.createElement("span");
      name.className = "service-name";
      name.textContent = svc.name;

      var icon = document.createElement("span");
      icon.className = "service-icon";
      icon.setAttribute("aria-hidden", "true");
      var chevron = document.createElement("span");
      chevron.className = "service-chevron";
      icon.append(chevron);
      toggle.append(name, icon);

      var panel = document.createElement("div");
      panel.className = "service-panel";
      panel.id = panelId;
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-labelledby", toggleId);

      var inner = document.createElement("div");
      inner.className = "service-panel-inner";
      var body = document.createElement("div");
      body.className = "service-panel-body";
      var desc = document.createElement("p");
      desc.className = "service-description";
      desc.textContent = svc.description;
      body.append(desc, buildPhotos(svc.photos));
      inner.append(body);
      panel.append(inner);

      setExpanded(card, toggle, panel, false);
      toggle.addEventListener("click", function () {
        setExpanded(card, toggle, panel, toggle.getAttribute("aria-expanded") !== "true");
      });

      card.append(toggle, panel);
      grid.append(card);
    });
  }

  /* ---------- Reviews ---------- */
  var FALLBACK_REVIEWS = null;

  function normalizeReviews(data) {
    var list = Array.isArray(data) ? data : data && data.reviews;
    if (!Array.isArray(list) || !list.length) return null;
    var out = list.map(function (r) {
      return {
        quote: typeof (r && r.quote) === "string" ? r.quote.trim() : "",
        rating: Number(r && r.rating),
        source: typeof (r && r.source) === "string" ? r.source.trim() : ""
      };
    }).filter(function (r) { return r.quote && r.source && Number.isFinite(r.rating); });
    return out.length ? out : null;
  }

  function readFallback() {
    var el = document.getElementById("reviews-fallback");
    if (!el) return null;
    try { return normalizeReviews(JSON.parse(el.textContent)); } catch (e) { return null; }
  }

  function stars(n) {
    var full = Math.max(0, Math.min(5, Math.round(n)));
    var s = "";
    for (var i = 0; i < 5; i++) s += i < full ? "★" : "☆";
    return s;
  }

  function initReviews() {
    var carousel = document.getElementById("review-carousel");
    var stage = document.getElementById("review-stage");
    var counter = document.getElementById("review-counter");
    var dots = document.getElementById("review-dots");
    var prev = document.getElementById("review-prev");
    var next = document.getElementById("review-next");
    if (!carousel || !stage || !counter || !dots || !prev || !next) return;

    var reviews = readFallback() || [];
    var index = 0;
    var timer = null;
    var stopped = false; // user interacted: stop auto-rotation for the session
    var hovering = false;
    var focused = false;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var INTERVAL = 6500;

    function buildSlides() {
      stage.replaceChildren();
      reviews.forEach(function (r, i) {
        var slide = document.createElement("blockquote");
        slide.className = "review-slide";
        slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", (i + 1) + " of " + reviews.length);

        var rating = document.createElement("p");
        rating.className = "review-rating";
        var glyphs = document.createElement("span");
        glyphs.setAttribute("aria-hidden", "true");
        glyphs.textContent = stars(r.rating);
        var sr = document.createElement("span");
        sr.className = "visually-hidden";
        sr.textContent = r.rating + " out of 5 stars";
        rating.append(glyphs, sr);

        var quote = document.createElement("p");
        quote.className = "review-quote";
        quote.textContent = "“" + r.quote + "”";

        var source = document.createElement("footer");
        source.className = "review-source";
        source.textContent = r.source;

        slide.append(rating, quote, source);
        stage.append(slide);
      });

      dots.replaceChildren();
      reviews.forEach(function (_, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "review-dot";
        dot.setAttribute("aria-label", "Show review " + (i + 1) + " of " + reviews.length);
        dot.addEventListener("click", function () {
          userAction();
          show(i, i < index ? -1 : 1, true);
        });
        dots.append(dot);
      });
    }

    function show(i, dir, announce) {
      if (!reviews.length) return;
      var slides = stage.children;
      var target = (i + reviews.length) % reviews.length;
      var previous = index;
      index = target;
      for (var k = 0; k < slides.length; k++) {
        var s = slides[k];
        s.classList.remove("is-leaving", "to-prev", "from-prev");
        if (k === index) {
          if (dir < 0) s.classList.add("from-prev");
          s.classList.add("is-active");
          s.removeAttribute("aria-hidden");
        } else {
          if (k === previous && previous !== index) {
            s.classList.add("is-leaving");
            if (dir < 0) s.classList.add("to-prev");
          }
          s.classList.remove("is-active");
          s.setAttribute("aria-hidden", "true");
        }
      }
      counter.textContent = (index + 1) + " / " + reviews.length;
      Array.prototype.forEach.call(dots.children, function (d, k) {
        var active = k === index;
        d.classList.toggle("is-active", active);
        if (active) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
      stage.setAttribute("aria-live", announce ? "polite" : "off");
    }

    function stop() {
      if (timer) { window.clearInterval(timer); timer = null; }
    }

    function start() {
      stop();
      if (reduceMotion.matches || stopped || hovering || focused || reviews.length < 2) return;
      if (document.hidden) return;
      timer = window.setInterval(function () { show(index + 1, 1, false); }, INTERVAL);
    }

    function userAction() {
      stopped = true;
      stop();
    }

    prev.addEventListener("click", function () { userAction(); show(index - 1, -1, true); });
    next.addEventListener("click", function () { userAction(); show(index + 1, 1, true); });

    carousel.addEventListener("mouseenter", function () { hovering = true; stop(); });
    carousel.addEventListener("mouseleave", function () { hovering = false; start(); });
    carousel.addEventListener("focusin", function () { focused = true; stop(); });
    carousel.addEventListener("focusout", function (e) {
      if (carousel.contains(e.relatedTarget)) return;
      focused = false;
      start();
    });
    carousel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); userAction(); show(index - 1, -1, true); }
      else if (e.key === "ArrowRight") { e.preventDefault(); userAction(); show(index + 1, 1, true); }
    });

    /* Touch / pointer swipe */
    var startX = 0, startY = 0, tracking = false, pointerId = null;
    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      tracking = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      stop();
    });
    function endSwipe(e) {
      if (!tracking || (pointerId !== null && e.pointerId !== pointerId)) return;
      tracking = false;
      pointerId = null;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        userAction();
        if (dx < 0) show(index + 1, 1, true);
        else show(index - 1, -1, true);
      } else {
        start();
      }
    }
    stage.addEventListener("pointerup", endSwipe);
    stage.addEventListener("pointercancel", function () { tracking = false; pointerId = null; start(); });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", start);

    function apply(list) {
      reviews = list;
      if (index >= reviews.length) index = 0;
      buildSlides();
      show(index, 1, false);
      start();
    }

    if (reviews.length) apply(reviews);

    fetch("./reviews.json")
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var list = normalizeReviews(data);
        if (list) apply(list);
      })
      .catch(function () {});
  }

  initBanner();
  syncBannerHeight();
  updateHours();
  initServices();
  initReviews();
  window.addEventListener("resize", syncBannerHeight);
  window.setInterval(updateHours, 30000);
})();
