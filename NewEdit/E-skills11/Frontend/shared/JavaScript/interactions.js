(() => {
  const supportsTilt = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cardSelector = ".sp-skill-card, .sp-map-node, .sp-level-card, .sp-metric, .sp-passport-skill";
  let tiltFrame = 0;

  function clearTilt(card) {
    card.style.setProperty("--tilt-x", "0deg");
    card.style.setProperty("--tilt-y", "0deg");
    card.classList.remove("is-tilted");
  }

  document.addEventListener("pointermove", (event) => {
    if (!supportsTilt.matches || reducedMotion.matches) return;
    const card = event.target.closest(cardSelector);
    if (!card) return;
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(() => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      card.style.setProperty("--tilt-x", `${Math.max(-1, Math.min(1, -y * 3.2))}deg`);
      card.style.setProperty("--tilt-y", `${Math.max(-1, Math.min(1, x * 3.2))}deg`);
      card.classList.add("is-tilted");
    });
  }, { passive: true });

  document.addEventListener("pointerout", (event) => {
    const card = event.target.closest(cardSelector);
    if (card && !card.contains(event.relatedTarget)) clearTilt(card);
  }, { passive: true });

  document.addEventListener("focusout", (event) => {
    const card = event.target.closest(cardSelector);
    if (card && !card.contains(event.relatedTarget)) clearTilt(card);
  });

  document.addEventListener("click", (event) => {
    const lockedItem = event.target.closest(
      ".sp-skill-card.is-locked, .sp-map-node.locked, .sp-level-card.locked, .skill.is-locked, .cat.is-locked, .node.lock",
    );
    if (lockedItem) {
      event.preventDefault();
      lockedItem.classList.remove("sp-locked-denied");
      void lockedItem.offsetWidth;
      lockedItem.classList.add("sp-locked-denied");
      clearTimeout(lockedItem._spDeniedTimer);
      lockedItem._spDeniedTimer = setTimeout(() => {
        lockedItem.classList.remove("sp-locked-denied");
      }, 1100);
    }

    const search = event.target.closest(".sp-global-search");
    const compact = window.matchMedia("(max-width: 840px)").matches;
    if (search && compact && !search.classList.contains("is-search-open")) {
      event.preventDefault();
      search.classList.add("is-search-open");
      search.querySelector("input")?.focus();
      return;
    }
    if (!search) document.querySelector(".sp-global-search.is-search-open")?.classList.remove("is-search-open");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") document.querySelector(".sp-global-search.is-search-open")?.classList.remove("is-search-open");
  });

  supportsTilt.addEventListener?.("change", () => {
    if (!supportsTilt.matches) document.querySelectorAll(".is-tilted").forEach(clearTilt);
  });
  reducedMotion.addEventListener?.("change", () => {
    if (reducedMotion.matches) document.querySelectorAll(".is-tilted").forEach(clearTilt);
  });

  const protectedPages = new Set([
    "skills", "path", "practice", "progress", "passport", "coach", "profile", "prefs",
  ]);
  const returnStorageKey = "skillpath-auth-return";
  const page = document.body.dataset.page || "home";
  let gateIsHard = false;
  let previousFocus = null;

  function authText(key, fallback) {
    const value = window.SkillPathI18n?.t(`authGate.${key}`);
    return value && !value.startsWith("[authGate.") ? value : fallback;
  }

  function pageUrl(name) {
    return new URL(`${name}.html`, window.location.href).href;
  }

  function saveReturnPath(url) {
    try {
      const destination = new URL(url, window.location.href);
      if (destination.origin === window.location.origin && destination.pathname.startsWith("/Pages/")) {
        sessionStorage.setItem(returnStorageKey, destination.href);
      }
    } catch (_) {}
  }

  function dismissGate() {
    const overlay = document.getElementById("sp-auth-gate");
    if (!overlay) return;
    if (gateIsHard) {
      try { sessionStorage.removeItem(returnStorageKey); } catch (_) {}
      window.location.assign(pageUrl("home"));
      return;
    }
    overlay.remove();
    document.body.classList.remove("sp-auth-gate-open");
    document.body.style.removeProperty("overflow");
    try { sessionStorage.removeItem(returnStorageKey); } catch (_) {}
    previousFocus?.focus?.();
  }

  async function showGate({ hard = false, returnTo = window.location.href } = {}) {
    await (window.SkillPathI18n?.ready || Promise.resolve());
    const existing = document.getElementById("sp-auth-gate");
    if (existing) {
      if (hard) gateIsHard = true;
      return;
    }
    gateIsHard = hard;
    saveReturnPath(returnTo);
    previousFocus = document.activeElement;

    const overlay = document.createElement("div");
    overlay.id = "sp-auth-gate";
    overlay.className = "sp-auth-gate-backdrop";
    overlay.setAttribute("role", "presentation");

    const panel = document.createElement("section");
    panel.className = "sp-auth-gate-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "sp-auth-gate-title");
    panel.setAttribute("aria-describedby", "sp-auth-gate-description");
    panel.innerHTML = `
      <button class="sp-auth-gate-close" type="button" aria-label="${authText("close", "Close sign-in prompt")}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      <div class="sp-auth-gate-mark" aria-hidden="true">
        <span class="sp-auth-gate-orbit"></span>
        <svg viewBox="0 0 24 24"><path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10M6 10h12v10H6z" /><path d="M12 14v2" /></svg>
      </div>
      <p class="sp-auth-gate-eyebrow">${authText("eyebrow", "Your SkillPath account")}</p>
      <h2 id="sp-auth-gate-title">${authText("title", "Continue your learning journey")}</h2>
      <p class="sp-auth-gate-description" id="sp-auth-gate-description">${authText("description", "Create an account or sign in to take skill assessments, save your progress, and continue learning across your devices.")}</p>
      <div class="sp-auth-gate-actions">
        <a class="sp-auth-gate-primary" href="${pageUrl("account")}?mode=register">${authText("signup", "Create an account")}</a>
        <a class="sp-auth-gate-secondary" href="${pageUrl("account")}?mode=login">${authText("login", "Sign in")}</a>
      </div>
      <p class="sp-auth-gate-secure"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 4.5-2.9 8-7 10-4.1-2-7-5.5-7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>${authText("secure", "Your learning progress stays with your account.")}</p>
      <button class="sp-auth-gate-continue" type="button">${authText("continue", "Continue exploring")}</button>`;

    overlay.append(panel);
    document.body.append(overlay);
    document.body.classList.add("sp-auth-gate-open");
    document.body.style.overflow = "hidden";
    panel.querySelector(".sp-auth-gate-close").addEventListener("click", dismissGate);
    panel.querySelector(".sp-auth-gate-continue").addEventListener("click", dismissGate);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) dismissGate();
    });
    panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissGate();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...panel.querySelectorAll("a[href], button:not([disabled])")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    panel.querySelector(".sp-auth-gate-primary")?.focus();
  }

  function protectedDestination(anchor) {
    if (!anchor?.href) return false;
    try {
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || !destination.pathname.startsWith("/Pages/")) return false;
      const match = destination.pathname.match(/\/([^/]+)\.html$/i);
      return Boolean(match && protectedPages.has(match[1]));
    } catch (_) {
      return false;
    }
  }

  function isSkillAction(target) {
    return Boolean(target.closest(
      "[data-sp-choice], [data-skill-index], [data-action], #sp-coach-form button, #sp-coach-form input[type=submit]",
    ));
  }

  function allowAuthUi(target) {
    return page === "account" || Boolean(target.closest(
      "#sp-auth-gate, .sp-theme-toggle, .sp-language-control, .sp-global-search, [data-x^='open-trainer-']",
    ));
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || allowAuthUi(event.target)) return;
    const anchor = event.target.closest("a[href]");
    const destinationIsProtected = protectedDestination(anchor);
    const skillAction = isSkillAction(event.target);
    if (!destinationIsProtected && !skillAction) return;
    if (window.SkillPathAuth?.isAuthenticated()) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    window.SkillPathAuth?.whenReady?.then((authenticated) => {
      if (authenticated && window.SkillPathAuth.isAuthenticated()) {
        if (destinationIsProtected) window.location.assign(anchor.href);
        else event.target.closest("button, a, input[type=submit]")?.click();
        return;
      }
      const requestedUrl = destinationIsProtected ? anchor.href : window.location.href;
      showGate({ returnTo: requestedUrl });
    });
  }, true);

  document.addEventListener("submit", (event) => {
    if (!(event.target instanceof HTMLFormElement) || allowAuthUi(event.target)) return;
    const isProtectedSubmission = event.target.matches("#ct, #sp-coach-form");
    if (!isProtectedSubmission || window.SkillPathAuth?.isAuthenticated()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.SkillPathAuth?.whenReady?.then((authenticated) => {
      if (authenticated && window.SkillPathAuth.isAuthenticated()) event.target.requestSubmit();
      else showGate({ returnTo: window.location.href });
    });
  }, true);

  window.SkillPathAuth?.whenReady?.then((authenticated) => {
    if (!authenticated && protectedPages.has(page)) showGate({ hard: true, returnTo: window.location.href });
  });

  window.addEventListener("skillpath:authstate", (event) => {
    if (!event.detail?.authenticated && protectedPages.has(page)) {
      showGate({ hard: true, returnTo: window.location.href });
    }
  });
})();
