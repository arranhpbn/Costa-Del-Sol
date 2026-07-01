/* ============================================================
   COSTA DEL SOL — interactions
   Vanilla JS. Progressive, dependency-free, motion-safe.
   ============================================================ */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  /* ---------- Year ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header scroll state ---------- */
  const header = $("#header");
  const mobileCta = $("#mobileCta");
  const heroSection = $("#hero");
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 40);

    // Show sticky mobile CTA once past the hero
    if (mobileCta && heroSection) {
      const past = y > heroSection.offsetHeight * 0.6;
      mobileCta.classList.toggle("is-visible", past);
    }
    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Mobile nav ---------- */
  const navToggle = $("#navToggle");
  const mobileNav = $("#mobileNav");
  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    if (navToggle) navToggle.setAttribute("aria-expanded", String(open));
    if (mobileNav) mobileNav.setAttribute("aria-hidden", String(!open));
  }
  if (navToggle) navToggle.addEventListener("click", () => setNav(!document.body.classList.contains("nav-open")));
  if (mobileNav) $$("a", mobileNav).forEach((a) => a.addEventListener("click", () => setNav(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$("[data-reveal]");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Hero parallax ---------- */
  const heroImg = $("#heroImg");
  if (heroImg && !prefersReduced) {
    let pTicking = false;
    window.addEventListener("scroll", () => {
      if (pTicking) return;
      pTicking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          heroImg.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(1.05)`;
        }
        pTicking = false;
      });
    }, { passive: true });
  }

  /* ---------- Menu tabs ---------- */
  const tabs = $$(".menu__tab");
  const panels = $$(".menu__panel");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.dataset.tab;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      panels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === key));
    });
  });

  /* ---------- Animated counters ---------- */
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  }
  function animateCount(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    if (prefersReduced) { el.textContent = target.toFixed(decimals) + suffix; return; }
    const dur = 1500;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(decimals) + suffix;
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Booking form ---------- */
  const form = $("#bookForm");
  const note = $("#bookNote");
  const dateInput = $("#bdate");
  if (dateInput) {
    const today = new Date().toISOString().split("T")[0];
    dateInput.min = today;
  }
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const required = $$("[required]", form);
      let ok = true;
      required.forEach((f) => {
        const valid = f.value && f.value.trim() !== "";
        f.classList.toggle("invalid", !valid);
        if (!valid && ok) { f.focus(); ok = false; }
      });
      if (!ok) {
        if (note) { note.textContent = "Please fill in the highlighted fields."; note.classList.remove("success"); }
        return;
      }
      const name = $("#bname").value.trim().split(" ")[0];
      const guests = $("#bguests").value;
      const date = $("#bdate").value;
      const time = $("#btime").value;
      if (note) {
        note.textContent = `¡Gracias, ${name}! Your request for ${guests} on ${formatDate(date)} at ${time} is in — we'll text to confirm shortly.`;
        note.classList.add("success");
      }
      form.querySelector('button[type="submit"]').textContent = "Request Sent ✓";
      // In production: POST to a booking endpoint / OpenTable / ResDiary here.
    });
    // clear invalid state on input
    $$("[required]", form).forEach((f) =>
      f.addEventListener("input", () => f.classList.remove("invalid"))
    );
  }
  function formatDate(iso) {
    try {
      return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    } catch (_) { return iso; }
  }

  /* ---------- Smooth-scroll offset for sticky header ---------- */
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      if (id === "#" || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    });
  });
})();
