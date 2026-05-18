const header = document.querySelector("[data-header]");
const navToggle = document.querySelector("[data-nav-toggle]");
const navMenu = document.querySelector("[data-nav-menu]");
const navLinks = document.querySelectorAll("[data-nav-menu] a, .nav-cta");
const hashLinks = document.querySelectorAll('a[href^="#"]');
const successBanner = document.querySelector("[data-success-banner]");
const authBanner = document.querySelector("[data-auth-banner]");
const authTitle = document.querySelector("[data-auth-title]");
const authMessage = document.querySelector("[data-auth-message]");
const revealItems = document.querySelectorAll(".reveal");
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

function setHeaderState() {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 8);
}

function closeMenu() {
  if (!navMenu || !navToggle) return;
  navMenu.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
  document.body.classList.remove("nav-open");
}

function targetFromHash(hash) {
  if (!hash || hash === "#") return null;
  const id = decodeURIComponent(hash.slice(1));
  return document.getElementById(id);
}

function scrollOffset() {
  const headerHeight = header?.getBoundingClientRect().height || 0;
  const visibleBanner = [successBanner, authBanner].find((banner) => banner && !banner.hidden);
  const bannerHeight = visibleBanner ? visibleBanner.getBoundingClientRect().height : 0;
  return headerHeight + bannerHeight + 14;
}

function scrollToHash(hash, options = {}) {
  const target = targetFromHash(hash);
  if (!target) return false;
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - scrollOffset());
  window.scrollTo({
    top,
    behavior: options.instant || motionQuery.matches ? "auto" : "smooth"
  });
  if (options.updateHash !== false && window.location.hash !== hash) {
    window.history.pushState(null, "", hash);
  }
  return true;
}

function scheduleHashScroll(hash) {
  const scroll = () => scrollToHash(hash, { instant: true, updateHash: false });
  scroll();
  window.requestAnimationFrame(scroll);
  [80, 260, 700, 1400, 2200].forEach((delay) => {
    window.setTimeout(scroll, delay);
  });
  document.fonts?.ready?.then(scroll).catch(() => {});
}

function showCheckoutSuccess() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("checkout") !== "success" || !successBanner) return;
  document.body.classList.add("checkout-success");
  successBanner.hidden = false;
  successBanner.setAttribute("aria-live", "polite");
  if (window.location.hash !== "#sync-plan") {
    window.history.replaceState(null, "", "#sync-plan");
  }
  scheduleHashScroll("#sync-plan");
  window.addEventListener("load", () => scheduleHashScroll("#sync-plan"), { once: true });
}

function authHashParams() {
  const rawHash = window.location.hash.replace(/^#/, "");
  if (!rawHash || /^[A-Za-z][\w-]*$/.test(rawHash)) return new URLSearchParams();
  return new URLSearchParams(rawHash);
}

function cleanAuthUrl(hashTarget = "#install") {
  const url = new URL(window.location.href);
  url.searchParams.delete("auth");
  url.searchParams.delete("type");
  url.hash = hashTarget;
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

function showAuthStatus() {
  if (!authBanner) return;
  const params = new URLSearchParams(window.location.search);
  const hash = authHashParams();
  const auth = params.get("auth");
  const hashError = hash.get("error") || "";
  const errorDescription = hash.get("error_description") || "";
  const hasToken = hash.has("access_token") || hash.has("refresh_token");

  if (hashError || errorDescription) {
    document.body.classList.add("auth-status");
    authBanner.hidden = false;
    authBanner.classList.add("is-error");
    authBanner.setAttribute("aria-live", "polite");
    if (authTitle) authTitle.textContent = "Email link expired";
    if (authMessage) authMessage.textContent = "Request a fresh confirmation or password reset email from Voxlit, then use the newest link.";
    cleanAuthUrl("#install");
    scheduleHashScroll("#install");
    return;
  }

  if (auth !== "confirmed" && !hasToken) return;
  document.body.classList.add("auth-status");
  authBanner.hidden = false;
  authBanner.classList.remove("is-error");
  authBanner.setAttribute("aria-live", "polite");
  if (authTitle) authTitle.textContent = "Email confirmed";
  if (authMessage) authMessage.textContent = "Open Voxlit and sign in with the account you just confirmed.";
  cleanAuthUrl("#install");
  scheduleHashScroll("#install");
  window.addEventListener("load", () => scheduleHashScroll("#install"), { once: true });
}

function handleHashLinkClick(event) {
  const link = event.currentTarget;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search) return;
  if (!targetFromHash(url.hash)) return;
  event.preventDefault();
  closeMenu();
  scrollToHash(url.hash);
}

function setupReveals() {
  if (!revealItems.length) return;
  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  revealItems.forEach((item) => observer.observe(item));
}

setHeaderState();
showCheckoutSuccess();
showAuthStatus();
setupReveals();

window.addEventListener("scroll", setHeaderState, { passive: true });

if (navToggle && navMenu) {
  navToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    document.body.classList.toggle("nav-open", isOpen);
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", closeMenu);
});

hashLinks.forEach((link) => {
  link.addEventListener("click", handleHashLinkClick);
});

window.addEventListener("load", () => {
  if (window.location.hash) {
    scrollToHash(window.location.hash, { instant: true, updateHash: false });
    window.setTimeout(() => {
      scrollToHash(window.location.hash, { instant: true, updateHash: false });
    }, 0);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});
