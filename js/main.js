/* ==========================================================
   CONTACT DETAILS: fill these in and the buttons appear.
   Leave a value as "" to keep that button hidden.
   ========================================================== */
const CONTACT = {
  phone: "+94741560248",     // shown as a Call button
  whatsapp: "94741560248",   // country code + number, digits only
  email: "",                 // e.g. "dulshan@example.com"
  fiverr: "",                // full profile URL, e.g. "https://www.fiverr.com/yourname"
};

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in window;

  /* ---------- Contact buttons ---------- */
  const hrefs = {
    phone: CONTACT.phone && `tel:${CONTACT.phone.replace(/[^\d+]/g, "")}`,
    email: CONTACT.email && `mailto:${CONTACT.email}`,
    whatsapp: CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`,
    fiverr: CONTACT.fiverr,
  };
  $$("[data-contact]").forEach((el) => {
    const href = hrefs[el.dataset.contact];
    if (href) { el.href = href; el.hidden = false; }
  });
  const setOffer = (el, href, label, icon) => {
    el.href = href;
    const span = el.querySelector("span");
    if (span) span.textContent = label; else el.textContent = label;
    const use = el.querySelector("use");
    if (use && icon) use.setAttribute("href", icon);
  };
  const fiverrOffer = $('[data-offer="fiverr"]');
  if (fiverrOffer && hrefs.fiverr) setOffer(fiverrOffer, hrefs.fiverr, "See my Fiverr gigs", "#i-fv");
  const vezelOffer = $('[data-offer="vezel"]');
  if (vezelOffer) {
    if (hrefs.whatsapp) {
      setOffer(vezelOffer, `${hrefs.whatsapp}?text=${encodeURIComponent("Hi Dulshan, I'd like to ask about the Honda Vezel for an event.")}`, "Book on WhatsApp", "#i-wa");
    } else {
      setOffer(vezelOffer, vezelOffer.href, "Ask on Instagram", "#i-ig");
    }
  }

  /* ---------- Theme: dark / light ---------- */
  const root = document.documentElement;
  const themeBtn = $(".theme-btn");
  const themeMeta = $('meta[name="theme-color"]');
  const lightQuery = matchMedia("(prefers-color-scheme: light)");
  const savedTheme = () => { try { return localStorage.getItem("theme"); } catch (e) { return null; } };
  const applyTheme = (t) => {
    root.dataset.theme = t;
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (themeMeta) themeMeta.content = t === "dark" ? "#1B1C1A" : "#F4F2ED";
    window.dispatchEvent(new CustomEvent("themechange", { detail: t }));
  };
  applyTheme(root.dataset.theme === "light" ? "light" : "dark");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", next); } catch (e) {}
      if (!document.startViewTransition || reduceMotion) { applyTheme(next); return; }
      // circle wipe that grows out of the button
      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      root.style.setProperty("--tx", `${x}px`);
      root.style.setProperty("--ty", `${y}px`);
      root.style.setProperty("--tr", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
      document.startViewTransition(() => applyTheme(next));
    });
  }
  lightQuery.addEventListener("change", (e) => { if (!savedTheme()) applyTheme(e.matches ? "light" : "dark"); });

  /* ---------- Back to top ---------- */
  $$('a[href="#top"]').forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname + location.search);
  }));

  /* ---------- Hero load sequence ---------- */
  const heroImg = $(".hero .drawing img");
  let started = false;
  const start = () => { if (started) return; started = true; requestAnimationFrame(() => document.body.classList.add("is-loaded")); };
  if (!heroImg || heroImg.complete) start();
  else {
    heroImg.addEventListener("load", start, { once: true });
    heroImg.addEventListener("error", start, { once: true });
    setTimeout(start, 2500);
  }

  /* ---------- Tag elements for scroll animations ---------- */
  const tag = (selector, kind) => {
    const groups = new Map();
    $$(selector).forEach((el) => {
      if (kind) el.dataset.rv = kind;
      const parent = el.parentElement;
      const i = groups.get(parent) || 0;
      groups.set(parent, i + 1);
      el.style.setProperty("--i", Math.min(i, 6));
    });
    return $$(selector);
  };

  const revealTargets = [
    ...tag(".about .lead, .about-text, .facts, .method .sub, .pairs tbody tr, .fit-lead .lead, .pillars li, .ig-bar, .job, .school, .schools + .sub, .certs li, .skills tr, .badge, .body-p, .ticks li, .caption, .svc, .howto li, .game-stats, .game, .contact-sub, .contact-links", "rise"),
    ...tag(".sh-photo img, .gallery img, .event-photos img", "wipe"),
    ...tag(".chips li", "pop"),
    ...$$(".sh, .contact"),
  ];
  $$(".sh-photo, .fit-photo").forEach((f) => { f.classList.add("frame"); revealTargets.push(f); });

  const showAll = () => revealTargets.forEach((el) => el.classList.add("is-in"));

  if (reduceMotion || !hasIO) {
    showAll();
  } else {
    // A fully clipped element never counts as visible, so clipped photos are
    // watched through their container and revealed together with it.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const t = e.target;
        if (t.dataset.rv) t.classList.add("is-in");
        else if (t.matches(".sh, .contact, .frame")) t.classList.add("is-in");
        t.querySelectorAll(':scope > [data-rv="wipe"]').forEach((img) => img.classList.add("is-in"));
        io.unobserve(t);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    const watched = new Set();
    revealTargets.forEach((el) => watched.add(el.dataset.rv === "wipe" ? el.parentElement : el));
    watched.forEach((el) => io.observe(el));
  }

  /* ---------- Marked-up drawings: lines draw once on screen ---------- */
  const drawings = $$(".drawing");
  if (reduceMotion || !hasIO) drawings.forEach((d) => d.classList.add("is-drawn"));
  else {
    const dio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const d = e.target;
        const isHero = !!d.closest(".hero");
        setTimeout(() => d.classList.add("is-drawn"), isHero ? 700 : 250);
        dio.unobserve(d);
      });
    }, { threshold: 0.4 });
    drawings.forEach((d) => dio.observe(d));
  }

  /* ---------- Count-up figures ---------- */
  const counters = $$("[data-count]");
  const runCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = (el.dataset.count.split(".")[1] || "").length;
    const t0 = performance.now();
    const dur = 1400;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = el.dataset.count;
    };
    requestAnimationFrame(step);
  };
  if (!reduceMotion && hasIO) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  }

  /* ---------- Scroll-linked: nav state, progress bar, timeline fill ---------- */
  const nav = $(".nav");
  const timeline = $(".timeline");
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle("is-scrolled", y > 24);
    nav.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
    if (timeline && !reduceMotion) {
      const r = timeline.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.65 - r.top) / r.height));
      timeline.style.setProperty("--tl", p.toFixed(4));
    }
  };
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  onScroll();
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll);

  /* ---------- Mobile menu ---------- */
  const toggle = $(".nav-toggle");
  const links = $("#nav-links");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    links.classList.toggle("is-open", open);
    nav.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  links.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  matchMedia("(min-width: 1241px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  /* ---------- Active section in nav ---------- */
  const navMap = new Map($$('.nav-links > a:not(.btn)[href^="#"]').map((a) => [a.getAttribute("href").slice(1), a]));
  if (hasIO) {
    const sio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navMap.forEach((a) => a.classList.remove("is-active"));
        const link = navMap.get(e.target.id);
        if (link) link.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section[id]").forEach((s) => sio.observe(s));
  }

  /* ---------- Grid sections: heights snap to the 32px drafting grid ---------- */
  const CELL = 32;
  const gridSecs = $$(".sec-light, .sec-light2");
  const snapGrid = () => {
    gridSecs.forEach((sec) => {
      const cur = parseFloat(sec.style.getPropertyValue("--snap")) || 0;
      const h = sec.getBoundingClientRect().height - cur;
      const extra = (CELL - (h % CELL)) % CELL;
      if (Math.abs(extra - cur) > 0.01) sec.style.setProperty("--snap", `${extra.toFixed(3)}px`);
    });
  };
  snapGrid();
  if ("ResizeObserver" in window) new ResizeObserver(() => requestAnimationFrame(snapGrid)).observe(document.body);
  else window.addEventListener("resize", snapGrid);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snapGrid);

  /* ---------- Year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
