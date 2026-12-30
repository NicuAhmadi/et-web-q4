/* ==========================================================
   Everyday 20 · launch site behavior
   ========================================================== */

/*
 * OFFER: change prices here and every price on the page updates.
 * Also update the price in the <title>, meta description and JSON-LD in
 * index.html so search engines see it before this script runs.
 * launch   = the regular price after the founding period
 * founding = the price for the first `spots` reservations
 */
const OFFER = { founding: 215, launch: 265, spots: 500 };

/*
 * FORM_ENDPOINT: where preorders and waitlist signups are sent (Formspree).
 * Leave empty for demo mode: nothing is sent; the payload is printed to
 * the browser console.
 */
const FORM_ENDPOINT = "https://formspree.io/f/moewroea";

(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Analytics ----------
     Google Analytics events: preorder_open, preorder_submit, waitlist_submit.
     Never pass names or emails here. */
  const track = (event, params) => { if (typeof window.gtag === "function") window.gtag("event", event, params); };
  const ctaLocation = (el) =>
    el.closest(".announce") ? "announcement"
      : el.closest(".stickybar") ? "sticky_bar"
      : el.closest(".footer") ? "footer"
      : el.closest(".hero") ? "hero"
      : el.closest("section[id]")?.id || (el.closest("header") ? "header" : "other");

  /* ---------- Offer values ---------- */
  const money = (n) => `$${n}`;
  const offerText = {
    founding: money(OFFER.founding),
    launch: money(OFFER.launch),
    save: money(OFFER.launch - OFFER.founding),
    pct: `${Math.round((1 - OFFER.founding / OFFER.launch) * 100)}%`,
    spots: String(OFFER.spots)
  };
  $$("[data-offer]").forEach((el) => { el.textContent = offerText[el.dataset.offer] ?? el.textContent; });

  // Keep search-engine price data in step with OFFER
  const ld = document.getElementById("ld-product");
  if (ld) {
    try {
      const data = JSON.parse(ld.textContent);
      data.offers.price = OFFER.founding.toFixed(2);
      ld.textContent = JSON.stringify(data);
    } catch (e) { /* leave the static block as is */ }
  }
  const priceMeta = document.querySelector('meta[property="product:price:amount"]');
  if (priceMeta) priceMeta.content = OFFER.founding.toFixed(2);

  /* ---------- Nav state ---------- */
  const nav = $("#nav");
  const navState = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const sibs = [...e.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
        e.target.style.transitionDelay = `${Math.min(sibs.indexOf(e.target), 5) * 80}ms`;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Statement: words light up as you scroll ---------- */
  const fill = $("[data-fill]");
  let words = [];
  if (fill) {
    const parts = fill.textContent.trim().split(/\s+/);
    fill.textContent = "";
    parts.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      fill.appendChild(s);
      if (i < parts.length - 1) fill.appendChild(document.createTextNode(" "));
    });
    words = $$(".w", fill);
  }

  /* ---------- Scroll-linked effects ---------- */
  const hero = $(".hero");
  const heroWord = $(".hero__word");
  const heroBag = $(".hero__bag");
  const art = $(".founding__art img");
  let ticking = false;

  function onFrame() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    navState();

    if (!reduced && hero) {
      const h = hero.offsetHeight;
      if (y < h) {
        const p = y / h;
        heroWord.style.setProperty("--word-y", `${y * 0.35}px`);
        heroBag.style.setProperty("--bag-y", `${y * -0.06}px`);
        heroBag.style.setProperty("--bag-s", (1 + p * 0.06).toFixed(4));
      }
    }

    if (words.length) {
      const r = fill.getBoundingClientRect();
      const start = vh * 0.85, end = vh * 0.3;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.5)));
      const lit = reduced ? words.length : Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
    }

    if (art && !reduced) {
      const r = art.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        art.style.setProperty("--art-y", `${(r.top + r.height / 2 - vh / 2) * -0.12}px`);
      }
    }
  }
  const requestFrame = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", requestFrame);
  onFrame();

  /* ---------- Story: sticky stage follows the active chapter ---------- */
  const stage = $("#stage");
  const chapters = $$(".chapter");
  if (stage && chapters.length) {
    const imgs = $$(".stage__img", stage);
    const num = $("#stage-num");
    const bar = $("#stage-bar");
    let front = 0, current = -1;
    // Preload stage images
    [...new Set(chapters.map((c) => c.dataset.src))].forEach((src) => { const i = new Image(); i.src = src; });

    const setChapter = (idx) => {
      if (idx === current) return;
      current = idx;
      const c = chapters[idx];
      chapters.forEach((ch, i) => ch.classList.toggle("is-active", i === idx));
      stage.style.setProperty("--stage-bg", c.dataset.bg);
      num.textContent = String(idx + 1).padStart(2, "0");
      bar.style.width = `${((idx + 1) / chapters.length) * 100}%`;

      const on = imgs[front];
      const apply = (img) => {
        img.style.setProperty("--z", c.dataset.zoom);
        img.style.setProperty("--ox", `${c.dataset.x}%`);
        img.style.setProperty("--oy", `${c.dataset.y}%`);
      };
      if (on.getAttribute("src") === c.dataset.src) {
        apply(on); // same image: glide the zoom
      } else {
        const next = imgs[1 - front];
        next.src = c.dataset.src;
        apply(next);
        next.classList.add("is-on");
        on.classList.remove("is-on");
        front = 1 - front;
      }
    };

    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setChapter(chapters.indexOf(e.target)); });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
    chapters.forEach((c) => cio.observe(c));
    setChapter(0);
  }

  /* ---------- Your day toggle + horizontal scroll ---------- */
  const toggle = $(".toggle");
  const dayBtns = $$(".toggle__btn");
  const activeTrack = () => $(".track.is-active");
  const setDay = (btn) => {
    toggle.dataset.active = btn.dataset.day;
    dayBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      const t = document.getElementById(b.getAttribute("aria-controls"));
      t.hidden = !on;
      t.classList.toggle("is-active", on);
      if (on) t.scrollLeft = 0;
    });
  };
  dayBtns.forEach((b, i) => {
    b.addEventListener("click", () => setDay(b));
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const n = dayBtns[(i + (e.key === "ArrowRight" ? 1 : -1) + dayBtns.length) % dayBtns.length];
        n.focus(); setDay(n);
      }
    });
  });
  $$("[data-scroll]").forEach((b) => b.addEventListener("click", () => {
    const t = activeTrack();
    const card = t.querySelector(".card");
    const step = card ? card.getBoundingClientRect().width + 16 : 360;
    t.scrollBy({ left: step * Number(b.dataset.scroll), behavior: reduced ? "auto" : "smooth" });
  }));

  /* ---------- PDP: color + version ---------- */
  const colorHint = $("#color-hint");
  const summaryMeta = $("#summary-meta");
  const buyCta = $("#buy-cta");
  const versionField = $("#f-version");
  const defaultHint = colorHint.textContent;

  // Future colors are shown but not selectable yet
  $$(".swatch.is-future").forEach((sw) => {
    const say = () => { colorHint.textContent = `${sw.dataset.color} is coming soon. Onyx ships first.`; };
    sw.addEventListener("click", say);
    sw.addEventListener("mouseenter", say);
    sw.addEventListener("mouseleave", () => { colorHint.textContent = defaultHint; });
  });

  $$('input[name="pdp-version"]').forEach((r) => r.addEventListener("change", () => {
    versionField.value = r.value;
    const waitlist = r.value === "18-22L";
    buyCta.firstChild.textContent = waitlist ? "Join the Expandable waitlist" : "Preorder · ";
    buyCta.querySelector("[data-offer]").hidden = waitlist;
    syncSummary();
  }));

  function syncSummary() {
    const waitlist = versionField.value === "18-22L";
    summaryMeta.textContent = waitlist ? "Expandable · 18 to 22 L · Waitlist" : "Onyx · 18 L · Founding price";
    $("#drawer").classList.toggle("is-waitlist", waitlist);
    $("#drawer-title").textContent = waitlist ? "Join the waitlist" : "Preorder the Everyday 20";
    if (!$("#submit-btn").disabled) {
      $("#submit-btn").textContent = waitlist ? "Join the waitlist" : `Preorder at ${offerText.founding}`;
    }
  }

  /* ---------- Sticky buy bar ---------- */
  const bar = $("#stickybar");
  const barBtn = bar.querySelector("button");
  const shop = $("#shop");
  const founding = $("#founding");
  const heroEl = $(".hero");
  const finePrint = $(".footer__fine");
  const visible = new Map();
  const updateBar = () => {
    const show = !visible.get(heroEl) && !visible.get(shop) && !visible.get(founding) && !visible.get(finePrint) && !$("#drawer").open;
    bar.classList.toggle("is-on", show);
    bar.setAttribute("aria-hidden", String(!show));
    barBtn.tabIndex = show ? 0 : -1;
  };
  const bio = new IntersectionObserver((entries) => {
    entries.forEach((e) => visible.set(e.target, e.isIntersecting));
    updateBar();
  }, { threshold: 0 });
  [heroEl, shop, founding, finePrint].forEach((el) => el && bio.observe(el));
  window.addEventListener("scroll", updateBar, { passive: true });

  /* ---------- Drawer ---------- */
  const drawer = $("#drawer");
  const openDrawer = (e) => {
    if (drawer.open) return;
    track("preorder_open", { link_location: ctaLocation(e.currentTarget), version: versionField.value });
    drawer.classList.remove("is-closing");
    syncSummary();
    drawer.showModal();
    document.documentElement.style.overflow = "hidden";
    bar.classList.remove("is-on");
    setTimeout(() => { const f = $("#f-name"); if (f && !$("#reserve-form").hidden) f.focus(); }, 250);
  };
  const closeDrawer = () => {
    if (!drawer.open) return;
    if (reduced) { drawer.close(); return; }
    drawer.classList.add("is-closing");
    setTimeout(() => { drawer.close(); drawer.classList.remove("is-closing"); }, 330);
  };
  drawer.addEventListener("close", () => { document.documentElement.style.overflow = ""; updateBar(); });
  drawer.addEventListener("cancel", (e) => { e.preventDefault(); closeDrawer(); });
  drawer.addEventListener("click", (e) => { if (e.target === drawer) closeDrawer(); });
  $("#drawer-close").addEventListener("click", closeDrawer);
  $("#success-close").addEventListener("click", closeDrawer);
  $$("[data-open-reserve]").forEach((b) => b.addEventListener("click", openDrawer));

  /* ---------- Gallery lightbox ---------- */
  const tiles = $$(".tile");
  const lb = $("#lightbox");
  const lbImg = $("#lb-img");
  const lbFrame = $("#lb-frame");
  let lbIndex = 0;
  const show = (i) => {
    lbIndex = (i + tiles.length) % tiles.length;
    const img = tiles[lbIndex].querySelector("img");
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbImg.classList.toggle("mul", img.classList.contains("mul"));
    lbFrame.style.backgroundColor = getComputedStyle(tiles[lbIndex]).backgroundColor;
  };
  tiles.forEach((t, i) => t.addEventListener("click", () => { show(i); lb.showModal(); }));
  $("#lb-close").addEventListener("click", () => lb.close());
  $("#lb-prev").addEventListener("click", () => show(lbIndex - 1));
  $("#lb-next").addEventListener("click", () => show(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(lbIndex + 1);
    if (e.key === "ArrowLeft") show(lbIndex - 1);
  });

  /* ---------- Preorder form ---------- */
  const form = $("#reserve-form");
  const status = $("#form-status");
  const submitBtn = $("#submit-btn");
  const success = $("#success");

  const setError = (input, msg) => {
    const field = input.closest(".field");
    field.classList.toggle("has-error", Boolean(msg));
    const out = field.querySelector(".field__error");
    if (out) out.textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  };
  const validate = () => {
    let ok = true;
    const { name, email } = form.elements;
    if (!name.value.trim()) { setError(name, "Add your first name."); ok = false; } else setError(name, "");
    if (!email.value.trim()) { setError(email, "We need an email to hold your spot."); ok = false; }
    else if (!email.checkValidity()) { setError(email, "That email doesn't look quite right."); ok = false; }
    else setError(email, "");
    return ok;
  };
  ["name", "email"].forEach((n) => form.elements[n].addEventListener("blur", () => { if (form.elements[n].value) validate(); }));

  const collect = () => {
    const fd = new FormData(form);
    const str = (k) => (fd.get(k) || "").toString().trim();
    return {
      name: str("name"),
      email: str("email"),
      version: str("version") || "18L",
      price: str("version") === "18-22L" ? null : OFFER.founding,
      submittedAt: new Date().toISOString()
    };
  };

  const showSuccess = (name) => {
    // textContent only: user input is never inserted as HTML
    $("#success-title").textContent = name ? `Thank you, ${name}.` : "Thank you.";
    if ($("#drawer").classList.contains("is-waitlist")) {
      $("#success-body").textContent = "You're on the Expandable waitlist. We'll email you the moment it's available.";
    }
    form.hidden = true;
    success.hidden = false;
    success.focus();
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    if (!validate()) { form.querySelector("[aria-invalid='true']")?.focus(); return; }
    if (form.elements.company.value) { showSuccess(""); return; }

    const payload = collect();
    submitBtn.disabled = true;
    submitBtn.textContent = "Reserving…";
    try {
      if (FORM_ENDPOINT) {
        const res = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (payload.version === "18-22L") track("waitlist_submit", { version: payload.version });
        else track("preorder_submit", { version: payload.version, value: OFFER.founding, currency: "USD" });
      } else {
        console.info("[Everyday 20] Demo mode: FORM_ENDPOINT is not set, so nothing was sent.", payload);
        await new Promise((r) => setTimeout(r, 700));
      }
      showSuccess(payload.name);
    } catch (err) {
      status.textContent = "Something went wrong on our end. Please try again in a moment.";
      submitBtn.disabled = false;
      syncSummary();
    }
  });
})();
