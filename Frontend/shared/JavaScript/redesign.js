(async function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const i18n = window.SkillPathI18n;
  await i18n.ready;
  const page = document.body.dataset.page || "home";
  if (page === "home") {
    const authReady = window.SkillPathAuth?.whenReady;
    if (authReady) {
      await authReady;
    } else {
      await new Promise((resolve) => window.addEventListener("skillpath:authstate", resolve, { once: true }));
    }
  }
  if (!Array.isArray(window.SkillPathAssessmentSkills)) {
    await new Promise((resolve) => {
      const onCurriculumReady = () => resolve();
      document.addEventListener("skillpath:curriculumready", onCurriculumReady, { once: true });
      if (Array.isArray(window.SkillPathAssessmentSkills)) {
        document.removeEventListener("skillpath:curriculumready", onCurriculumReady);
        resolve();
      }
    });
  }
  const t = (key, values) => i18n.t(key, values);
  let shellEventsController = null;
  let communityCompletions = null;
  let communityLoadState = "loading";
  let user = (() => {
    try {
      return JSON.parse(localStorage.getItem("sp-user")) || null;
    } catch (_) {
      return null;
    }
  })();
  const assessmentSkills = Array.isArray(window.SkillPathAssessmentSkills)
    ? window.SkillPathAssessmentSkills
    : [];
  let skills = t("skills.items");

  function readProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem("sp-prog"));
      if (!saved || !Number.isInteger(saved.si) || !assessmentSkills[saved.si]) return null;
      const levels = assessmentSkills[saved.si].L;
      if (!Number.isInteger(saved.start) || saved.start < 0 || saved.start >= levels.length) return null;
      const rawDone = saved.done && typeof saved.done === "object" && !Array.isArray(saved.done) ? saved.done : {};
      const done = Object.fromEntries(Object.entries(rawDone).filter(([key, value]) => {
        if (value !== true || !/^\d-\d$/.test(key)) return false;
        const [level, task] = key.split("-").map(Number);
        return Boolean(levels[level] && levels[level][1][task] !== undefined);
      }));
      const completedSkills = Array.isArray(saved.completedSkills)
        ? saved.completedSkills
          .filter((entry) => entry && Number.isInteger(entry.skillIndex) && assessmentSkills[entry.skillIndex])
          .map((entry) => ({
            skillIndex: entry.skillIndex,
            completedAt: typeof entry.completedAt === "string" ? entry.completedAt : "",
            completedTasks: Number.isInteger(entry.completedTasks) ? entry.completedTasks : 0,
            totalTasks: Number.isInteger(entry.totalTasks) ? entry.totalTasks : 0,
          }))
          .filter((entry, index, entries) => entries.findIndex((item) => item.skillIndex === entry.skillIndex) === index)
        : [];
      return {
        si: saved.si,
        start: saved.start,
        done,
        status: ["active", "paused", "completed"].includes(saved.status) ? saved.status : "active",
        completedSkills,
      };
    } catch (_) {
      return null;
    }
  }

  let progress;
  let currentIndex;
  let current;
  let currentLevels;
  let startLevel;
  let totalTasks;
  let completedTasks;
  let currentPercent;
  let activeStageIndex;
  let masteryLevel;

  function refreshProgress() {
    progress = page === "home" && !user ? null : readProgress();
    currentIndex = progress ? progress.si : 0;
    current = skills[currentIndex] || skills[0];
    currentLevels = assessmentSkills[currentIndex]?.L || [];
    startLevel = progress ? progress.start : 0;
    totalTasks = progress
      ? currentLevels.slice(startLevel).reduce((sum, level) => sum + level[1].length, 0)
      : 0;
    completedTasks = progress
      ? currentLevels.slice(startLevel).reduce((sum, level, offset) => {
          const levelIndex = startLevel + offset;
          return sum + level[1].filter((_, taskIndex) => progress.done[`${levelIndex}-${taskIndex}`]).length;
        }, 0)
      : 0;
    currentPercent = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const currentStageIndex = progress
      ? currentLevels.findIndex((level, index) => index >= startLevel && !level[1].every((_, taskIndex) => progress.done[`${index}-${taskIndex}`]))
      : -1;
    activeStageIndex = currentStageIndex < 0 ? Math.max(startLevel, currentLevels.length - 1) : currentStageIndex;
    masteryLevel = progress ? t(`path.levels.${activeStageIndex}.name`) : t("dashboard.assessmentNeeded");
  }

  function completedSkillIndexes() {
    const completed = new Set((progress?.completedSkills || []).map((entry) => entry.skillIndex));
    if (progress?.status === "completed") completed.add(progress.si);
    return completed;
  }

  function nextAvailableSkillIndex() {
    const completed = completedSkillIndexes();
    return skills.findIndex((_, index) => !completed.has(index));
  }

  function skillState(index) {
    const completed = completedSkillIndexes();
    if (completed.has(index)) return "completed";
    if (index !== nextAvailableSkillIndex()) return "locked";
    if (progress?.si === index && progress.status !== "completed") return progress.status === "paused" ? "paused" : "current";
    return "available";
  }

  function skillHref(index, state = skillState(index)) {
    if (state === "current" || state === "paused") return "skills.html?progress=1";
    if (state === "available") return `skills.html?skill=${index}`;
    return "";
  }

  function skillStateLabel(state) {
    if (state === "completed") return t("skills.completed");
    if (state === "current") return t("skills.active");
    if (state === "paused") return t("skills.paused");
    if (state === "locked") return t("skills.locked");
    return t("skills.available");
  }

  function mapNodeMarkup(skill, index) {
    const state = skillState(index);
    const href = skillHref(index, state);
    const classState = state === "completed" ? "done" : state === "paused" ? "current" : state;
    const element = href ? "a" : "div";
    const statusIcon = state === "locked" ? "lock" : state === "completed" ? "check" : "arrow";
    return `<${element} class="sp-map-node ${classState}" data-skill-index="${index}" data-skill-state="${state}" ${href ? `href="${href}"` : 'aria-disabled="true"'} ${state === "current" || state === "paused" ? 'aria-current="step"' : ""} aria-label="${escapeName(skill.name)}: ${skillStateLabel(state)}"><span class="sp-map-index">${skillCode(index)}</span><span class="sp-map-copy"><strong>${escapeName(skill.name)}</strong><small>${escapeName(skill.stage)} · ${skillStateLabel(state)}</small></span><svg class="icon sp-map-arrow ${statusIcon === "arrow" ? "sp-directional-icon" : ""}" aria-hidden="true"><use href="#icon-${statusIcon}"></use></svg></${element}>`;
  }

  refreshProgress();
  let userName = user && user.name ? user.name : t("shell.learner");
  let welcomeTypingTimer = null;

  const navGroups = [
    ["learning", [
      { target: "home", page: "home", label: "dashboard", icon: "home", quick: true },
      { target: "path", page: "path", label: "path", icon: "route", quick: true },
      { target: "catalog", page: "catalog", label: "skills", icon: "grid", quick: true },
      { target: "skills", page: "skills", label: "assessment", icon: "assessment" },
      { target: "practice", page: "practice", label: "practice", icon: "check" },
      { target: "progress", page: "progress", label: "progress", icon: "chart" },
      { target: "passport", page: "passport", label: "passport", icon: "award" },
    ]],
    ["guidance", [
      { target: "coach", page: "coach", label: "coach", icon: "brain" },
      { target: "trainers", page: "trainers", label: "trainers", icon: "people" },
    ]],
    ["accountGroup", [
      { target: "profile", page: "profile", label: "profile", icon: "user" },
      { target: "account", page: "account", label: "account", icon: "login" },
      { target: "prefs", page: "prefs", label: "prefs", icon: "settings", quick: true },
    ]],
    ["information", [
      { target: "how", page: "how", label: "how", icon: "workflow" },
      { target: "pricing", page: "pricing", label: "pricing", icon: "tag" },
      { target: "contact", page: "contact", label: "contact", icon: "mail" },
    ]],
  ];
  const navItems = navGroups.flatMap(([, items]) => items);
  const bottomItems = navItems.filter((item) => item.quick);

  document.documentElement.lang = i18n.language;
  document.documentElement.dir = i18n.direction;
  document.body.classList.add("sp-redesign");

  const isActive = (item) => page === item.page;

  function pageName() {
    return t(`titles.${page}`);
  }

  function updatePageMetadata() {
    document.title = `${pageName()} | SkillPath`;
    const description = document.querySelector('meta[name="description"]');
    const summary = t(`seo.${page}`);
    if (description && summary && !summary.startsWith("[seo.")) description.content = summary;
    const openGraphTitle = document.querySelector('meta[property="og:title"]');
    const openGraphDescription = document.querySelector('meta[property="og:description"]');
    if (openGraphTitle) openGraphTitle.content = document.title;
    if (openGraphDescription && description) openGraphDescription.content = description.content;
  }

  function profileImageUrl() {
    try {
      const image = new URL(user?.avatarUrl || "", window.location.origin);
      if (image.origin === window.location.origin && image.pathname.startsWith("/uploads/")) {
        return image.pathname;
      }
    } catch (_) {}
    return "";
  }

  function animateWelcomeBrand(topbar) {
    if (welcomeTypingTimer !== null) window.clearTimeout(welcomeTypingTimer);

    const parts = [...topbar.querySelectorAll("[data-welcome-text]")];
    const caret = topbar.querySelector(".sp-welcome-caret");
    const reduceMotion = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      || document.documentElement.classList.contains("reduce-motion");

    if (reduceMotion) {
      parts.forEach((part) => {
        part.textContent = part.dataset.welcomeText;
      });
      caret.remove();
      welcomeTypingTimer = null;
      return;
    }

    const textNodes = parts.map((part) => {
      const textNode = document.createTextNode("");
      part.appendChild(textNode);
      return textNode;
    });
    let partIndex = 0;
    let characterIndex = 0;
    parts[0].appendChild(caret);

    const typeNextCharacter = () => {
      while (partIndex < parts.length && characterIndex >= parts[partIndex].dataset.welcomeText.length) {
        partIndex += 1;
        characterIndex = 0;
      }

      if (partIndex >= parts.length) {
        welcomeTypingTimer = null;
        return;
      }

      const part = parts[partIndex];
      const character = part.dataset.welcomeText[characterIndex];
      textNodes[partIndex].appendData(character);
      part.appendChild(caret);
      characterIndex += 1;

      let delay = 72 + Math.random() * 90;
      if (characterIndex === 1 && /[A-Z]/.test(character)) delay += 75;
      if (characterIndex === part.dataset.welcomeText.length && partIndex < parts.length - 1) delay += 180;
      if (Math.random() < 0.08) delay += 120 + Math.random() * 160;
      welcomeTypingTimer = window.setTimeout(typeNextCharacter, delay);
    };

    welcomeTypingTimer = window.setTimeout(typeNextCharacter, 300);
  }

  function buildShell() {
    const wrap = document.querySelector(".wrap");
    if (!wrap) return;
    shellEventsController?.abort();
    shellEventsController = new AbortController();
    document.body.classList.remove("sp-menu-open");
    document.body.classList.remove("sp-sidebar-drawer-open");
    document
      .querySelectorAll(".sp-sidebar, .sp-sidebar-backdrop, .sp-topbar, .sp-bottom-nav, .sp-mobile-menu")
      .forEach((element) => element.remove());

    let sidebarCollapsed = false;
    try {
      sidebarCollapsed = localStorage.getItem("sp-sidebar-collapsed") === "true";
    } catch (_) {}
    document.body.classList.toggle("sp-sidebar-collapsed", sidebarCollapsed);

    const avatarUrl = profileImageUrl();
    const sidebar = document.createElement("aside");
    sidebar.className = "sp-sidebar";
    sidebar.innerHTML = `
      <div class="sp-sidebar-header">
        <a class="sp-brand" href="home.html" aria-label="SkillPath ${t("shell.dashboard")}">
          <img class="sp-brand-logo" src="../assets/images/SkillPath-nonTexts.png" alt="" width="42" height="42" decoding="async">
        </a>
        <button class="sp-icon-btn sp-sidebar-close" type="button" data-sp-sidebar-toggle aria-label="${t("shell.closeSidebar")}" title="${t("shell.closeSidebar")}" aria-expanded="true">
          <svg class="icon" aria-hidden="true"><use href="#icon-close"></use></svg>
        </button>
      </div>
      <nav class="sp-nav" aria-label="${t("shell.navLabel")}">
        ${navGroups.map(([group, items]) => `
          <div class="sp-nav-group">
            <span class="sp-nav-heading">${t(`shell.groups.${group}`)}</span>
            ${items.map((item) => `
              <a class="sp-nav-link ${isActive(item) ? "active" : ""}" href="${item.target}.html" ${isActive(item) ? 'aria-current="page"' : ""}>
                <svg class="icon" aria-hidden="true"><use href="#icon-${item.icon}"></use></svg>
                <span>${t(`shell.${item.label}`)}</span>
              </a>`).join("")}
          </div>`).join("")}
      </nav>
      <div class="sp-sidebar-foot">
        <a class="sp-profile-mini" href="prefs.html">
          <span class="sp-avatar${avatarUrl ? " has-image" : ""}">${avatarUrl ? `<img src="${avatarUrl}" alt="" width="38" height="38" decoding="async">` : escapeName(userName).slice(0, 1)}</span>
          <span><strong>${escapeName(userName)}</strong><small>${user ? t("shell.learner") : t("shell.startPath")}</small></span>
        </a>
      </div>`;

    const profileAvatar = sidebar.querySelector(".sp-avatar");
    profileAvatar?.querySelector("img")?.addEventListener("error", () => {
      profileAvatar.classList.remove("has-image");
      profileAvatar.textContent = escapeName(userName).slice(0, 1);
    }, { once: true });

    const topbar = document.createElement("header");
    topbar.className = "sp-topbar";
    topbar.innerHTML = `
      <button class="sp-icon-btn sp-sidebar-toggle" type="button" data-sp-sidebar-toggle aria-label="${sidebarCollapsed ? t("shell.openSidebar") : t("shell.closeSidebar")}" title="${sidebarCollapsed ? t("shell.openSidebar") : t("shell.closeSidebar")}" aria-expanded="${sidebarCollapsed ? "false" : "true"}">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
      </button>
      <div class="sp-topbar-copy">
        <img class="sp-header-logo" src="../assets/images/SkillPath-nonTexts.png" alt="SkillPath" width="40" height="40" decoding="async">
        <strong>${pageName()}</strong>
      </div>
      <form class="sp-global-search" role="search" action="catalog.html" method="get">
        <svg class="icon" aria-hidden="true"><use href="#icon-search"></use></svg>
        <input type="search" name="q" placeholder="${t("shell.search")}" aria-label="${t("shell.search")}" />
        <button class="sr-only" type="submit">${t("shell.searchSubmit")}</button>
      </form>
      <label class="sp-language-control">
        <span class="sr-only">${t("language.label")}</span>
        <select class="sp-language-select" aria-label="${t("language.switch")}">
          <option value="en" ${i18n.language === "en" ? "selected" : ""}>${t("language.english")}</option>
          <option value="ar" ${i18n.language === "ar" ? "selected" : ""}>${t("language.arabic")}</option>
        </select>
      </label>
      <button class="sp-icon-btn sp-theme-toggle" type="button" aria-label="${t("theme.toggle")}" title="${t("theme.toggle")}">
        <svg class="icon" aria-hidden="true"><use href="#icon-${i18n.theme === "dark" ? "sun" : "moon"}"></use></svg>
      </button>
      <a class="sp-profile-btn${avatarUrl ? " has-image" : ""}" href="profile.html" aria-label="${t("shell.profile")}" title="${t("shell.profile")}">
        <span class="sp-profile-initial" aria-hidden="true">${escapeName(userName).slice(0, 1)}</span>
        ${avatarUrl ? `<img class="sp-profile-photo" src="${avatarUrl}" alt="" width="42" height="42" decoding="async">` : ""}
      </a>
      <p class="sp-welcome-brand">
        <span class="sr-only">Welcome to SkillPath</span>
        <span class="sp-welcome-visual" aria-hidden="true">
          <span>Welcome to </span>
          <strong><span class="sp-welcome-skill" data-welcome-text="Skill"></span><span class="sp-welcome-path" data-welcome-text="Path"></span></strong>
          <span class="sp-welcome-caret"></span>
        </span>
      </p>`;
    animateWelcomeBrand(topbar);

    const bottom = document.createElement("nav");
    bottom.className = "sp-bottom-nav";
    bottom.setAttribute("aria-label", t("shell.quickNavLabel"));
    bottom.innerHTML = bottomItems
      .map((item) => `
          <a class="${isActive(item) ? "active" : ""}" href="${item.target}.html" ${isActive(item) ? 'aria-current="page"' : ""}>
            <svg class="icon" aria-hidden="true"><use href="#icon-${item.icon}"></use></svg>
            <span>${t(`shell.${item.label}`)}</span>
          </a>`,
      ).join("") + `
        <button class="sp-bottom-more ${bottomItems.some(isActive) ? "" : "active"}" type="button" data-sp-more aria-label="${t("shell.moreTitle")}" aria-haspopup="dialog" aria-expanded="false" aria-controls="sp-mobile-menu">
          <svg class="icon" aria-hidden="true"><use href="#icon-grid"></use></svg>
          <span>${t("shell.more")}</span>
        </button>`;

    const mobileMenu = document.createElement("div");
    mobileMenu.id = "sp-mobile-menu";
    mobileMenu.className = "sp-mobile-menu";
    mobileMenu.hidden = true;
    mobileMenu.setAttribute("role", "dialog");
    mobileMenu.setAttribute("aria-modal", "true");
    mobileMenu.setAttribute("aria-labelledby", "sp-mobile-menu-title");
    mobileMenu.dir = i18n.direction;
    mobileMenu.innerHTML = `
      <button class="sp-mobile-menu-backdrop" type="button" data-sp-menu-close tabindex="-1" aria-label="${t("shell.closeMenu")}"></button>
      <nav class="sp-mobile-menu-panel" aria-label="${t("shell.navLabel")}">
        <div class="sp-mobile-menu-header">
          <div class="sp-mobile-menu-heading">
            <span class="sp-mobile-menu-eyebrow">${t("shell.navLabel")}</span>
            <strong id="sp-mobile-menu-title">${t("shell.moreTitle")}</strong>
            <p>${t("shell.moreHint")}</p>
          </div>
          <button class="sp-mobile-menu-close" type="button" data-sp-menu-close aria-label="${t("shell.closeMenu")}">
            <svg class="icon" aria-hidden="true"><use href="#icon-close"></use></svg>
          </button>
        </div>
        <label class="sp-mobile-menu-search">
          <svg class="icon" aria-hidden="true"><use href="#icon-search"></use></svg>
          <input type="search" data-sp-menu-search placeholder="${t("shell.searchMore")}" aria-label="${t("shell.searchMore")}" autocomplete="off">
        </label>
        <p class="sp-mobile-menu-empty" data-sp-menu-empty role="status" aria-live="polite" hidden>${t("shell.noMoreResults")}</p>
        <div class="sp-mobile-menu-groups">
          ${navGroups.map(([group, items]) => `
            <section class="sp-mobile-menu-group">
              <h2>${t(`shell.groups.${group}`)}</h2>
              <div class="sp-mobile-menu-links">
                ${items.map((item) => `
                  <a class="${isActive(item) ? "active" : ""}" href="${item.target}.html" ${isActive(item) ? 'aria-current="page"' : ""}>
                    <span class="sp-mobile-menu-link-icon"><svg class="icon" aria-hidden="true"><use href="#icon-${item.icon}"></use></svg></span>
                    <span class="sp-mobile-menu-link-label">${t(`shell.${item.label}`)}</span>
                  </a>`).join("")}
              </div>
            </section>`).join("")}
        </div>
      </nav>`;

    const sidebarBackdrop = document.createElement("button");
    sidebarBackdrop.type = "button";
    sidebarBackdrop.className = "sp-sidebar-backdrop";
    sidebarBackdrop.setAttribute("aria-label", t("shell.closeSidebar"));
    sidebarBackdrop.hidden = true;

    document.body.insertBefore(sidebar, wrap);
    document.body.insertBefore(topbar, wrap);
    document.body.insertBefore(sidebarBackdrop, wrap);
    document.body.appendChild(bottom);
    document.body.appendChild(mobileMenu);

    const sidebarToggles = [...document.querySelectorAll("[data-sp-sidebar-toggle]")];
    const mobileSidebar = window.matchMedia("(max-width: 840px)");
    const sidebarLinks = sidebar.querySelectorAll(".sp-nav-link");
    const updateSidebarControls = () => {
      const isOpen = mobileSidebar.matches
        ? document.body.classList.contains("sp-sidebar-drawer-open")
        : !document.body.classList.contains("sp-sidebar-collapsed");
      const label = isOpen ? t("shell.closeSidebar") : t("shell.openSidebar");
      sidebarToggles.forEach((button) => {
        button.setAttribute("aria-label", label);
        button.setAttribute("title", label);
        button.setAttribute("aria-expanded", String(isOpen));
      });
      sidebar.setAttribute("aria-hidden", String(!isOpen));
      sidebar.inert = !isOpen;
      sidebarBackdrop.hidden = !(mobileSidebar.matches && isOpen);
    };
    const closeSidebarDrawer = (returnFocus = true) => {
      document.body.classList.remove("sp-sidebar-drawer-open");
      updateSidebarControls();
      if (returnFocus) topbar.querySelector("[data-sp-sidebar-toggle]")?.focus();
    };
    sidebarToggles.forEach((button) => button.addEventListener("click", () => {
      if (mobileSidebar.matches) {
        if (document.body.classList.contains("sp-sidebar-drawer-open")) {
          closeSidebarDrawer();
        } else {
          document.body.classList.add("sp-sidebar-drawer-open");
          updateSidebarControls();
          (sidebar.querySelector(".sp-nav-link.active") || sidebarLinks[0])?.focus();
        }
        return;
      }

      sidebarCollapsed = !sidebarCollapsed;
      document.body.classList.toggle("sp-sidebar-collapsed", sidebarCollapsed);
      try {
        localStorage.setItem("sp-sidebar-collapsed", String(sidebarCollapsed));
      } catch (_) {}
      updateSidebarControls();
      if (sidebarCollapsed && button.closest(".sp-sidebar")) {
        topbar.querySelector("[data-sp-sidebar-toggle]")?.focus();
      }
    }));
    sidebarBackdrop.addEventListener("click", () => closeSidebarDrawer());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && document.body.classList.contains("sp-sidebar-drawer-open")) {
        closeSidebarDrawer();
      }
    }, { signal: shellEventsController.signal });
    mobileSidebar.addEventListener("change", () => {
      document.body.classList.remove("sp-sidebar-drawer-open");
      updateSidebarControls();
    }, { signal: shellEventsController.signal });
    updateSidebarControls();

    topbar.querySelector(".sp-profile-photo")?.addEventListener("error", (event) => {
      event.currentTarget.remove();
      topbar.querySelector(".sp-profile-btn")?.classList.remove("has-image");
    }, { once: true });

    const moreButton = bottom.querySelector("[data-sp-more]");
    const menuSearch = mobileMenu.querySelector("[data-sp-menu-search]");
    const menuEmpty = mobileMenu.querySelector("[data-sp-menu-empty]");
    const filterMobileMenu = () => {
      const query = menuSearch.value.trim().toLocaleLowerCase(i18n.language);
      let visibleCount = 0;
      mobileMenu.querySelectorAll(".sp-mobile-menu-group").forEach((group) => {
        let groupCount = 0;
        group.querySelectorAll(".sp-mobile-menu-links a").forEach((link) => {
          const matches = !query || link.textContent.trim().toLocaleLowerCase(i18n.language).includes(query);
          link.hidden = !matches;
          if (matches) groupCount += 1;
        });
        group.hidden = groupCount === 0;
        visibleCount += groupCount;
      });
      menuEmpty.hidden = visibleCount > 0;
    };
    menuSearch.addEventListener("input", filterMobileMenu);
    const closeMobileMenu = () => {
      mobileMenu.hidden = true;
      document.body.classList.remove("sp-menu-open");
      moreButton.setAttribute("aria-expanded", "false");
      moreButton.focus();
    };
    moreButton.addEventListener("click", () => {
      if (!mobileMenu.hidden) {
        closeMobileMenu();
        return;
      }
      mobileMenu.hidden = false;
      document.body.classList.add("sp-menu-open");
      moreButton.setAttribute("aria-expanded", "true");
      menuSearch.value = "";
      filterMobileMenu();
      menuSearch.focus();
    });
    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("[data-sp-menu-close]")) closeMobileMenu();
    });
    mobileMenu.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = mobileMenu.querySelectorAll("input:not([disabled]):not([hidden]), a[href]:not([hidden]), button:not([disabled]):not([tabindex='-1']):not([hidden])");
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

    topbar.querySelector(".sp-language-select").addEventListener("change", (event) => {
      i18n.setLanguage(event.target.value).catch((error) => {
        console.error(t("errors.loadLocale"), error);
      });
    });
    topbar.querySelector(".sp-theme-toggle").addEventListener("click", () => {
      i18n.setTheme(i18n.theme === "dark" ? "white" : "dark").catch((error) => {
        console.error("Could not change SkillPath appearance.", error);
      });
    });
  }

  function escapeName(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function skillCode(index) {
    return `S${String(index + 1).padStart(2, "0")}`;
  }

  function dashboardTemplate() {
    const name = escapeName(userName);
    const next = nextAvailableSkillIndex();
    const hasActivePath = Boolean(progress && progress.status !== "completed");
    const dashboardIndex = hasActivePath ? progress.si : next >= 0 ? next : progress?.si || 0;
    const dashboardSkill = skills[dashboardIndex] || current;
    const practiceSummary = hasActivePath
      ? t("dashboard.currentLevel", { completed: completedTasks, total: totalTasks })
      : progress?.status === "completed"
        ? next >= 0 ? t("dashboard.nextSkillReady", { skill: dashboardSkill.name }) : t("dashboard.allSkillsCompleted")
        : t("dashboard.assessmentNeeded");
    const missionHref = hasActivePath ? "skills.html?progress=1" : next >= 0 ? `skills.html?skill=${next}` : "passport.html";
    const missionLabel = hasActivePath
      ? t("dashboard.continue")
      : next >= 0 ? t("dashboard.takeAssessment") : t("dashboard.allSkillsCompleted");
    return `
      <div class="sp-page">
        <div class="sp-page-header">
          <div>
            <div class="sp-eyebrow"><span class="sp-compass" style="width:18px;height:18px"></span>${t("dashboard.eyebrow")}</div>
            <h1>${t("dashboard.greeting", { name })}</h1>
            <p>${t("dashboard.intro")}</p>
          </div>
          <a class="sp-btn sp-page-action" href="catalog.html" aria-label="${t("dashboard.allSkills")}">
            <svg class="icon" aria-hidden="true"><use href="#icon-grid"></use></svg>
            <span>${t("dashboard.allSkills")}</span>
          </a>
        </div>

        <div class="sp-dashboard-feature-grid">
          <section class="sp-card sp-mission" aria-labelledby="mission-title">
            <div class="sp-mission-copy">
              <div>
                <span class="sp-eyebrow">${t("dashboard.mission")}</span>
                <h2 id="mission-title">${escapeName(dashboardSkill.name)}</h2>
              <p>${practiceSummary}</p>
              </div>
              <div>
                <a class="sp-btn sp-btn-light" href="${missionHref}">
                  <span>${missionLabel}</span>
                  <svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg>
                </a>
              </div>
            </div>
            <div class="sp-mission-side">
              <div class="sp-progress-ring" style="--value:${hasActivePath ? currentPercent : progress?.status === "completed" ? 100 : 0}">${hasActivePath ? currentPercent : progress?.status === "completed" ? 100 : 0}%</div>
              <span>${t("dashboard.pathProgress")}</span>
            </div>
          </section>

          <section class="sp-card sp-learning-summary" aria-labelledby="summary-title">
            <div class="sp-card-header">
              <div><span class="sp-eyebrow">${t("dashboard.progressSummary")}</span><h2 id="summary-title">${t("dashboard.practiceActions")}</h2></div>
              <span class="sp-summary-icon"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg></span>
            </div>
            <div class="sp-summary-number"><strong>${completedTasks}</strong><span>/ ${totalTasks}</span></div>
            <div class="sp-mini-progress sp-summary-progress" role="progressbar" aria-valuenow="${currentPercent}" aria-valuemin="0" aria-valuemax="100" aria-label="${currentPercent}%">
              <i style="width:${currentPercent}%"></i>
            </div>
            <div class="sp-summary-meta">
              <div><span>${t("dashboard.skillsInPath")}</span><strong>${skills.length}</strong></div>
              <div><span>${t(progress ? "dashboard.overallLevel" : "dashboard.assessment")}</span><strong>${masteryLevel}</strong></div>
            </div>
          </section>
        </div>

        <div class="sp-dashboard-grid">
          <section class="sp-card sp-challenge" aria-labelledby="challenge-title">
            <div class="sp-challenge-copy">
              <span class="sp-eyebrow"><span class="sp-live-dot" aria-hidden="true"></span>${t("dashboard.challengeEyebrow")}</span>
              <h2 id="challenge-title">${t("dashboard.challengeTitle")}</h2>
              <p>${t("dashboard.challengeDescription")}</p>
              <a class="sp-btn sp-btn-accent" href="practice.html?skill=${dashboardIndex}">${t("dashboard.startChallenge")}<svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a>
            </div>
            <div class="sp-challenge-mark" data-sp-three="identity" aria-hidden="true">
              <canvas class="sp-three-canvas"></canvas>
              <span class="sp-identity-fallback">
              <strong>${skillCode(dashboardIndex)}</strong>
              <svg class="icon"><use href="#icon-target"></use></svg>
              </span>
            </div>
          </section>
          <section class="sp-card sp-next-step" aria-labelledby="next-step-title">
            <div class="sp-card-header">
              <div><span class="sp-eyebrow">${t(hasActivePath ? "dashboard.currentSkill" : "dashboard.startingSkill")}</span><h2 id="next-step-title">${escapeName(dashboardSkill.short)}</h2></div>
              <span class="sp-next-step-icon"><svg class="icon" aria-hidden="true"><use href="#icon-route"></use></svg></span>
            </div>
            <p>${escapeName(dashboardSkill.description)}</p>
            <div class="sp-step-footer"><span>${practiceSummary}</span><a href="path.html" aria-label="${t("shell.path")}"><svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a></div>
          </section>
        </div>

        <section class="sp-section" aria-labelledby="map-title">
          <div class="sp-card-header">
            <div><h2 id="map-title">${t("dashboard.skillMap")}</h2></div>
            <a href="catalog.html">${t("dashboard.allSkills")}</a>
          </div>
          <div class="sp-card sp-skill-map">
            <div class="sp-map-grid">
              ${skills.map(mapNodeMarkup).join("")}
            </div>
          </div>
        </section>

        <section class="sp-section sp-community" aria-labelledby="sp-about-title">
          <div class="sp-card-header"><div><span class="sp-eyebrow">${t("community.eyebrow")}</span><h2 id="sp-about-title">${t("community.aboutTitle")}</h2></div></div>
          <div class="sp-community-grid">
            <article class="sp-card sp-community-about">
              <p>${t("community.aboutDescription")}</p>
              <h3>${t("community.ownersTitle")}</h3>
              <ul>${t("community.owners").map((owner) => `<li>${escapeName(owner)}</li>`).join("")}</ul>
            </article>
            <section class="sp-card sp-community-honors" aria-labelledby="sp-honors-title">
              <div class="sp-community-honors-head"><div><span class="sp-eyebrow">${t("community.honorsEyebrow")}</span><h3 id="sp-honors-title">${t("community.honorsTitle")}</h3></div><span class="sp-community-award" aria-hidden="true">✦</span></div>
              <p class="sp-community-note">${t("community.honorsDescription")}</p>
              <div id="sp-community-completions" class="sp-community-list" aria-live="polite" aria-busy="${communityLoadState === "loading"}">${communityCompletionsMarkup()}</div>
              <a class="sp-community-sharing-link" href="profile.html?tab=edit">${t("community.sharingSettings")}<svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a>
            </section>
          </div>
        </section>

      </div>`;
  }

  function communityCompletionsMarkup() {
    if (communityLoadState === "loading") return `<p class="sp-community-empty">${t("community.loading")}</p>`;
    if (communityLoadState === "unavailable") return `<p class="sp-community-empty">${t("community.unavailable")}</p>`;
    if (!communityCompletions?.length) return `<p class="sp-community-empty">${t("community.empty")}</p>`;
    return `<ul>${communityCompletions.map((learner) => {
      const completedSkills = [...new Set(Array.isArray(learner.skills) ? learner.skills : [])]
        .filter((index) => Number.isInteger(index) && skills[index])
        .map((index) => `<span class="sp-community-skill">${escapeName(skills[index].short || skills[index].name)}</span>`)
        .join("");
      return `<li><strong>${escapeName(learner.name)}</strong><div>${completedSkills}</div></li>`;
    }).join("")}</ul>`;
  }

  async function loadCommunityCompletions() {
    if (page !== "home" || communityLoadState !== "loading" || communityCompletions !== null) return;
    try {
      const response = await fetch("/api/community/completions", { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the completion showcase.");
      const payload = await response.json();
      communityCompletions = Array.isArray(payload.completions) ? payload.completions : [];
      communityLoadState = "ready";
    } catch (_) {
      communityLoadState = "unavailable";
    }
    const list = $("sp-community-completions");
    if (list) {
      list.innerHTML = communityCompletionsMarkup();
      list.setAttribute("aria-busy", "false");
    }
  }

  function skillsTemplate() {
    return `
      <div class="sp-page">
        <div class="sp-page-header">
          <div><div class="sp-eyebrow">${t("skills.eyebrow")}</div><h1>${t("skills.title")}</h1><p>${t("skills.intro")}</p></div>
        </div>
        <label class="catalog-search" style="max-width:520px">
          <svg class="icon" aria-hidden="true"><use href="#icon-search"></use></svg>
          <input type="search" id="cq" placeholder="${t("skills.search")}" aria-label="${t("skills.search")}" />
        </label>
        <p id="skills-empty-state" class="muted" role="status" hidden>${t("errors.noResults")}</p>
        <div class="sp-skills-grid" id="catgrid">
          ${skills
            .map((skill, index) => {
                const state = skillState(index);
                const href = skillHref(index, state);
                const selected = state === "current" || state === "paused";
                const percent = state === "completed" ? 100 : selected ? currentPercent : 0;
                const element = href ? "a" : "article";
                const next = nextAvailableSkillIndex();
                const message = state === "locked"
                  ? t("skills.unlock", { skill: skills[next]?.short || skills[next]?.name || "" })
                  : selected
                    ? t("skills.currentLevel", { level: masteryLevel })
                    : skill.description;
                const stateIcon = state === "locked" ? "lock" : state === "completed" ? "check" : selected ? "route" : "arrow";
                return `
                <${element} class="sp-card sp-skill-card ${state === "completed" ? "is-complete" : state === "locked" ? "is-locked" : state === "paused" ? "is-paused" : ""}" ${href ? `href="${href}"` : `aria-disabled="true"`} data-skill-name="${escapeName(skill.name)} ${escapeName(skill.short)}">
                  <div class="sp-skill-card-top">
                    <span class="sp-skill-index">${skillCode(index)}</span>
                  <span class="sp-status ${selected ? "" : state === "completed" ? "is-complete" : state === "locked" ? "is-locked" : "available"}">${skillStateLabel(state)}</span>
                  </div>
                  <h2>${escapeName(skill.name)}</h2>
                  <p>${escapeName(message)}</p>
                  <div class="sp-mini-progress" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="${t("skills.percentComplete", { percent })}"><i style="width:${percent}%"></i></div>
                  <span class="sp-skill-card-state-icon" aria-hidden="true"><svg class="icon"><use href="#icon-${stateIcon}"></use></svg></span>
                </${element}>`;
            })
            .join("")}
        </div>
      </div>`;
  }

  function stageCardsFor(skillIndex) {
    const stages = assessmentSkills[skillIndex]?.L || [];
    const skillProgress = progress?.si === skillIndex ? progress : null;
    const start = skillProgress ? skillProgress.start : 0;
    const activeStage = skillProgress
      ? stages.findIndex((stage, index) => index >= start && !stage[1].every((_, taskIndex) => skillProgress.done[`${index}-${taskIndex}`]))
      : -1;
    const labels = t("path.levels");
    return stages.map((level, index) => {
      const done = level[1].filter((_, taskIndex) => skillProgress?.done[`${index}-${taskIndex}`]).length;
      const assessedPast = Boolean(skillProgress && index < start);
      const complete = assessedPast || done === level[1].length;
      const isCurrent = Boolean(skillProgress && !assessedPast && !complete && index === activeStage);
      const state = assessedPast ? "assessed" : complete ? "completed" : isCurrent ? "current" : skillProgress ? "upcoming" : "notAssessed";
      const summary = assessedPast
        ? t("path.assessmentEntry")
        : skillProgress
          ? t("path.stageTasks", { done, total: level[1].length })
          : t("path.stageTaskCount", { count: level[1].length });
      return `<article class="sp-card sp-level-card ${state}"><span class="sp-level-dot">${index + 1}</span><div><h3>${labels[index].name}</h3><p>${labels[index].description}</p><div class="sp-level-meta"><span>${summary}</span><small>${t(`path.${state}`)}</small></div></div></article>`;
    }).join("");
  }

  function renderStageCards(skillIndex) {
    if (!Number.isInteger(skillIndex) || !skills[skillIndex]) return;
    const stageList = document.querySelector("[data-stage-list]");
    const stageHeading = document.querySelector("[data-stage-heading]");
    if (!stageList) return;
    stageList.innerHTML = stageCardsFor(skillIndex);
    if (stageHeading) stageHeading.textContent = t("path.journeyFor", { skill: skills[skillIndex].name });
  }
  window.SkillPathRenderStages = renderStageCards;

  function pathTemplate() {
    const next = nextAvailableSkillIndex();
    const status = progress?.status || "active";
    const pathCompleted = status === "completed";
    const sequenceBlocked = Boolean(progress && !pathCompleted && skillState(progress.si) === "locked");
    const focusIndex = next >= 0 && (pathCompleted || sequenceBlocked) ? next : currentIndex;
    const focusSkill = skills[focusIndex] || current;
    const focusState = skillState(focusIndex);
    const focusHref = skillHref(focusIndex, focusState);
    const selectedActionHref = focusHref || (pathCompleted && next < 0 ? "passport.html" : "");
    const selectedElement = selectedActionHref ? "a" : "span";
    const selectedAttributes = selectedActionHref ? `href="${selectedActionHref}"` : `aria-disabled="true"`;
    const resumeAttribute = focusState === "current" || focusState === "paused" ? "data-learning-resume" : "";
    const selectedLabel = sequenceBlocked ? t("path.startNextSkill") : pathCompleted ? next >= 0 ? t("path.chooseNextSkill") : t("path.viewPassport") : t("path.openSkill");
    const stageCards = stageCardsFor(focusIndex);
    const pathHref = pathCompleted ? next >= 0 ? `skills.html?skill=${next}` : "passport.html" : sequenceBlocked ? `skills.html?skill=${next}` : progress ? "skills.html?progress=1" : `skills.html?skill=${focusIndex}`;
    const canComplete = Boolean(progress && !sequenceBlocked && totalTasks > 0 && completedTasks === totalTasks);
    const statusMessage = progress ? t(`path.status.${status}`) : t("path.status.noPath");
    return `
      <div class="sp-page">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("path.eyebrow")}</div><h1>${t("path.title")}</h1><p>${t("path.intro")}</p></div>${!progress ? `<a class="sp-btn" href="${pathHref}">${t("path.startAssessment")}</a>` : ""}</div>
        ${progress && !sequenceBlocked ? `<section class="sp-card sp-learning-choice" aria-labelledby="sp-learning-choice-title">
          <div class="sp-learning-choice-copy"><span class="sp-eyebrow">${t("path.choiceEyebrow")}</span><h2 id="sp-learning-choice-title">${t("path.choiceTitle")}</h2><p>${t("path.choiceIntro")}</p></div>
          <div class="sp-learning-choice-state" role="status" aria-live="polite"><span>${t("path.currentStatus")}</span><strong>${statusMessage}</strong></div>
          <div class="sp-learning-choice-actions">
            ${status === "paused" ? `<button class="sp-btn" type="button" data-action="learning-status" data-learning-status="active">${t("path.resumeLearning")}</button>` : ""}
            ${status === "active" ? `<a class="sp-btn sp-btn-ghost" data-learning-resume="true" href="skills.html?progress=1">${t("path.continueLearning")}</a>` : ""}
            ${status === "active" ? `<button class="sp-btn sp-btn-ghost" type="button" data-action="learning-status" data-learning-status="paused">${t("path.pauseLearning")}</button>` : ""}
            ${!pathCompleted ? `<button class="sp-btn sp-btn-accent" type="button" data-action="learning-status" data-learning-status="completed" ${canComplete ? "" : "disabled"}>${t("path.finishLearning")}</button>` : `<a class="sp-btn" href="${next >= 0 ? "catalog.html" : "passport.html"}">${next >= 0 ? t("path.chooseNextSkill") : t("path.viewPassport")}</a>`}
          </div>
          ${!pathCompleted && !canComplete ? `<p class="sp-learning-choice-hint">${t("path.finishNeedsAll", { completed: completedTasks, total: totalTasks })}</p>` : ""}
        </section>` : ""}
        ${sequenceBlocked ? `<p class="sp-sequence-notice" role="status">${t("path.sequenceNotice", { skill: escapeName(skills[next]?.short || skills[next]?.name || "") })}</p>` : ""}
        <section class="sp-card sp-path-explorer" aria-labelledby="sp-path-explorer-title">
          <div class="sp-card-header"><div><span class="sp-eyebrow">${t("path.sceneEyebrow")}</span><h2 id="sp-path-explorer-title">${t("path.sceneTitle")}</h2></div><p class="sp-scene-hint">${t("path.sceneHint")}</p></div>
          <div class="sp-three-stage" data-sp-three="path" data-sp-active-index="${focusIndex}">
            <canvas class="sp-three-canvas" aria-hidden="true"></canvas>
            <div class="sp-three-fallback" aria-hidden="true"><span class="sp-fallback-orbit orbit-a"></span><span class="sp-fallback-orbit orbit-b"></span><span class="sp-fallback-core">${skillCode(focusIndex)}</span><i class="sp-fallback-dot dot-a"></i><i class="sp-fallback-dot dot-b"></i><i class="sp-fallback-dot dot-c"></i><i class="sp-fallback-dot dot-d"></i><i class="sp-fallback-dot dot-e"></i><i class="sp-fallback-dot dot-f"></i></div>
            <div class="sp-scene-controls" role="group" aria-label="${t("path.sceneControls")}">
              <button class="sp-scene-control" type="button" data-sp-scene-action="zoom-in" aria-label="${t("path.zoomIn")}">+</button>
              <button class="sp-scene-control" type="button" data-sp-scene-action="zoom-out" aria-label="${t("path.zoomOut")}">−</button>
              <button class="sp-scene-control sp-scene-reset" type="button" data-sp-scene-action="reset" aria-label="${t("path.resetView")}">${t("path.resetView")}</button>
            </div>
          </div>
          <div class="sp-path-selected" aria-live="polite"><div><span class="sp-eyebrow">${t("path.selectedSkill")}</span><strong data-sp-selected-name>${escapeName(focusSkill.name)}</strong><span data-sp-selected-stage>${escapeName(focusSkill.stage)} · ${skillStateLabel(focusState)}</span></div><${selectedElement} class="sp-btn sp-btn-ghost" ${selectedAttributes} ${resumeAttribute} data-sp-selected-link>${selectedLabel}</${selectedElement}></div>
          <p class="sp-scene-note">${t("path.sceneFallback")}</p>
        </section>
        <section class="sp-section sp-accessible-path" aria-labelledby="sp-accessible-path-title">
          <div class="sp-card-header"><div><h2 id="sp-accessible-path-title">${t("path.listTitle")}</h2><p class="muted">${t("path.listIntro")}</p></div></div>
          <div class="sp-card sp-skill-map" style="margin-bottom:18px"><div class="sp-map-grid">${skills.map(mapNodeMarkup).join("")}</div></div>
        </section>
        <section>
          <div class="sp-card-header"><div><h2 data-stage-heading aria-live="polite">${t("path.journeyFor", { skill: focusSkill.name })}</h2></div></div>
          <div class="sp-level-grid" data-stage-list>${stageCards}</div>
        </section>
      </div>`;
  }

  function progressTemplate() {
    return `
      <div class="sp-page">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("progress.eyebrow")}</div><h1>${t("progress.title")}</h1><p>${t("progress.intro")}</p></div></div>
        <div class="sp-metrics">
          <article class="sp-card sp-metric"><span>${t("progress.currentSkill")}</span><strong style="font-size:18px">${current.short}</strong></article>
          <article class="sp-card sp-metric"><span>${t("progress.tasksDone")}</span><strong>${progress ? `${completedTasks} / ${totalTasks}` : "—"}</strong></article>
          <article class="sp-card sp-metric"><span>${t("progress.practiceCompletion")}</span><strong>${currentPercent}%</strong></article>
          <article class="sp-card sp-metric"><span>${t("progress.practiceStage")}</span><strong style="font-size:18px">${masteryLevel}</strong></article>
        </div>
        <div class="sp-growth sp-progress-detail">
          <section class="sp-card">
            <div class="sp-progress-detail-head"><div><span class="sp-eyebrow">${t("progress.activityTitle")}</span><h2>${current.name}</h2></div><span class="sp-progress-total">${progress ? `${completedTasks} / ${totalTasks}` : t("dashboard.assessmentNeeded")}</span></div>
            <div class="sp-progress-track" role="progressbar" aria-valuenow="${currentPercent}" aria-valuemin="0" aria-valuemax="100" aria-label="${t("skills.percentComplete", { percent: currentPercent })}"><i style="width:${currentPercent}%"></i></div>
            <div class="sp-progress-scale"><span>${progress ? t("progress.tasksDone") : t("dashboard.assessmentNeeded")}</span><strong>${currentPercent}%</strong></div>
          </section>
          <section class="sp-card" style="padding:18px">
            <h2 style="margin:0 0 10px;font-size:18px">${t("progress.recordTitle")}</h2>
            <p class="muted">${t("progress.recordDescription")}</p>
            <a class="sp-btn sp-btn-ghost" href="practice.html?skill=${currentIndex}">${t("dashboard.continue")}</a>
          </section>
        </div>
      </div>`;
  }

  function passportTemplate() {
    const completed = [...(progress?.completedSkills || [])];
    if (progress?.status === "completed" && !completed.some((entry) => entry.skillIndex === currentIndex)) {
      completed.push({ skillIndex: currentIndex, completedTasks, totalTasks });
    }
    const archivedTasks = completed.reduce((sum, entry) => sum + entry.completedTasks, 0);
    const trackedTasks = archivedTasks + (progress && progress.status !== "completed" ? completedTasks : 0);
    const completedDates = completed
      .map((entry) => new Date(entry.completedAt))
      .filter((date) => Number.isFinite(date.getTime()))
      .sort((left, right) => right.getTime() - left.getTime());
    const latestCompletion = completedDates[0]
      ? new Intl.DateTimeFormat(i18n.language, { year: "numeric", month: "short", day: "numeric" }).format(completedDates[0])
      : t("passport.noRecordedDate");
    const currentIsCompleted = progress?.status === "completed";
    const learned = completed.map((entry) => {
      const skill = skills[entry.skillIndex];
      if (!skill) return "";
      const completedDate = entry.completedAt ? new Date(entry.completedAt) : null;
      const date = completedDate && Number.isFinite(completedDate.getTime())
        ? new Intl.DateTimeFormat(i18n.language, { year: "numeric", month: "short", day: "numeric" }).format(completedDate)
        : "";
      const details = [entry.totalTasks ? t("passport.tasksRecorded", { completed: entry.completedTasks, total: entry.totalTasks }) : "", date].filter(Boolean).join(" · ");
      return `<article class="sp-passport-skill"><span class="sp-passport-skill-status">${t("passport.earned")}</span><span class="sp-passport-skill-category">${escapeName(skill.stage || "")}</span><strong>${escapeName(skill.name)}</strong><small>${details || t("passport.noRecordedDate")}</small></article>`;
    }).filter(Boolean);
    const currentPath = progress && !currentIsCompleted
      ? `<section class="sp-passport-current" aria-labelledby="sp-passport-current-title">
          <div class="sp-passport-current-head">
            <div><span class="sp-passport-current-label">${t("passport.currentPath")}</span><h2 id="sp-passport-current-title">${escapeName(current.name)}</h2><p>${escapeName(masteryLevel)}</p></div>
            <span class="sp-passport-state">${t(progress.status === "paused" ? "passport.paused" : "passport.learning")}</span>
          </div>
          <div class="sp-passport-progress" role="progressbar" aria-valuenow="${currentPercent}" aria-valuemin="0" aria-valuemax="100" aria-label="${t("skills.percentComplete", { percent: currentPercent })}"><i style="width:${currentPercent}%"></i></div>
          <div class="sp-passport-progress-meta"><span>${t("passport.tasksRecorded", { completed: completedTasks, total: totalTasks })}</span><strong>${currentPercent}%</strong></div>
        </section>`
      : "";
    const avatarUrl = profileImageUrl();
    return `
      <div class="sp-page sp-passport-wrap">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("passport.eyebrow")}</div><h1>${t("passport.title")}</h1><p>${t("passport.intro")}</p></div><div class="sp-passport-actions"><a class="sp-btn sp-btn-ghost" href="prefs.html">${t("passport.editPhoto")}</a><button class="sp-btn" type="button" data-action="print-passport">${t("passport.share")}</button></div></div>
        <article class="sp-card sp-passport">
          <header class="sp-passport-head">
            <div class="sp-passport-brand"><span class="sp-passport-brand-mark" aria-hidden="true">${icon("award")}</span><span><strong>SkillPath</strong><small>${t("passport.recordLabel")}</small></span></div>
            <div class="sp-passport-person"><span class="sp-avatar${avatarUrl ? " has-image" : ""}" data-passport-avatar>${avatarUrl ? `<img src="${avatarUrl}" alt="" width="72" height="72" decoding="async">` : escapeName(userName).slice(0, 1)}</span><div class="sp-passport-person-copy"><span class="sp-passport-learner-label">${t("passport.learnerLabel")}</span><h2>${escapeName(userName)}</h2><p>${t("passport.learner", { count: completed.length })}</p></div></div>
          </header>
          <div class="sp-passport-stats" role="group" aria-label="${t("passport.recordSummary")}">
            <div class="sp-passport-stat"><span>${t("passport.skillsCompleted")}</span><strong>${completed.length}</strong></div>
            <div class="sp-passport-stat"><span>${t("passport.tasksCompleted")}</span><strong>${trackedTasks}</strong></div>
            <div class="sp-passport-stat"><span>${t("passport.latestAchievement")}</span><strong class="sp-passport-stat-date">${latestCompletion}</strong></div>
          </div>
          <div class="sp-passport-section-head"><div><h2>${t("passport.skillsLearned")}</h2></div><span>${completed.length}</span></div>
          <div class="sp-passport-skills">${learned.length ? learned.join("") : `<p class="sp-passport-empty">${t("passport.empty")}</p>`}</div>
          ${currentPath}
          <footer class="sp-passport-footer"><span class="sp-passport-footer-mark">${icon("check")}</span><span>${t("passport.localRecord")}</span></footer>
        </article>
      </div>`;
  }

  function handlePassportImageFallback() {
    const avatar = $("main-content")?.querySelector("[data-passport-avatar]");
    const image = avatar?.querySelector("img");
    image?.addEventListener("error", () => {
      avatar.classList.remove("has-image");
      avatar.textContent = escapeName(userName).slice(0, 1);
    }, { once: true });
  }

  let coachMessages = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sp-coach"));
      return Array.isArray(saved) ? saved.filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string").map((item) => ({ ...item, content: item.content.slice(0, 3000) })).slice(-12) : [];
    } catch (_) { return []; }
  })();

  function coachMessagesMarkup() {
    return coachMessages.map((item) => `<div class="sp-message ${item.role}">${escapeName(item.content)}</div>`).join("");
  }

  function coachTemplate() {
    const messages = coachMessagesMarkup();
    const suggestions = t("coach.suggestions");
    return `
      <div class="sp-page sp-coach-page">
        <div class="sp-page-header sp-coach-page-header"><div><div class="sp-eyebrow">${t("coach.eyebrow")}</div><h1>${t("coach.title")}</h1><p>${t("coach.intro")}</p></div></div>
        <div class="sp-coach-layout">
          <section class="sp-card sp-coach-thread" aria-labelledby="sp-coach-status-title">
            <div class="sp-coach-thread-head">
              <span class="sp-coach-avatar" aria-hidden="true"><img class="sp-coach-logo" src="../assets/images/AI-Logo.jpg" alt="" width="44" height="44" decoding="async" loading="lazy"></span>
              <div class="sp-coach-thread-title"><h2 id="sp-coach-status-title">${t("coach.notConnectedTitle")}</h2><p>${t("coach.notConnectedDescription")}</p></div>
              <span class="sp-status sp-status-neutral">${t("coach.status")}</span>
            </div>
            <div class="sp-coach-messages" id="sp-coach-messages" role="log" aria-live="polite" aria-label="${t("coach.title")}">
          ${messages || `<div class="sp-coach-welcome"><span class="sp-coach-welcome-mark" aria-hidden="true"><img class="sp-coach-logo" src="../assets/images/AI-Logo.jpg" alt="" width="44" height="44" decoding="async" loading="lazy"></span><h3>${t("coach.welcomeTitle")}</h3><p>${t("coach.welcomeDescription")}</p><div class="sp-coach-suggestions">${suggestions.map((suggestion, index) => `<button type="button" class="sp-coach-suggestion" data-coach-suggestion="${index}">${escapeName(suggestion)}</button>`).join("")}</div></div>`}
            </div>
            <p class="sp-coach-error" id="sp-coach-error" role="alert" hidden></p>
            <form class="sp-coach-input" id="sp-coach-form">
              <div class="sp-coach-composer">
                <textarea id="sp-coach-message" name="message" rows="1" maxlength="3000" autocomplete="off" placeholder="${t("coach.input")}" aria-label="${t("coach.input")}" required></textarea>
                <div class="sp-coach-composer-footer"><span>${t("coach.sendHint")}</span><button class="sp-btn" type="submit"><span>${t("coach.send")}</span><svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></button></div>
              </div>
            </form>
          </section>
          <aside class="sp-card sp-coach-context">
            <span class="sp-eyebrow">${t("coach.context")}</span>
            <span class="sp-coach-context-mark" aria-hidden="true"><svg class="icon"><use href="#icon-target"></use></svg></span>
            <p class="sp-coach-context-label">${t("coach.skillDescription")}</p>
            <h2>${current.name}</h2>
            <p class="sp-coach-context-description">${current.description}</p>
            <span class="sp-coach-level">${t("coach.level", { level: masteryLevel })}</span>
            <a class="sp-context-link" href="path.html">${t("coach.viewPath")}<svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a>
            <a class="sp-context-link" href="practice.html?skill=${currentIndex}">${t("coach.openPractice")}<svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a>
          </aside>
        </div>
      </div>`;
  }

  function trainersTemplate() {
    return `
      <div class="sp-page">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("trainers.eyebrow")}</div><h1>${t("trainers.title")}</h1><p>${t("trainers.intro")}</p></div></div>
        <section class="sp-card sp-trainers-empty"><span class="sp-summary-icon"><svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg></span><h2>${t("trainers.emptyTitle")}</h2><p>${t("trainers.emptyDescription")}</p><a class="sp-btn sp-btn-ghost" href="contact.html">${t("trainers.contact")}</a></section>
      </div>`;
  }

  function practiceTemplate() {
    return `
      <div class="sp-page">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("practice.eyebrow", { skill: current.name })}</div><h1>${t("practice.title")}</h1></div></div>
        <div class="sp-scenario">
          <section class="sp-card sp-situation">
            <p class="contact-local-note" role="note">${t("practice.notSaved")}</p>
            <span class="sp-eyebrow">${t("practice.situation")}</span>
            <blockquote>${t("practice.scenario")}</blockquote>
            <h2 style="font-size:18px;margin:0 0 10px">${t("practice.question")}</h2>
            <div class="sp-option-list">
              ${t("practice.options").map((option, index) => `<button class="sp-option" type="button" data-sp-choice="${index + 1}"><span>${index + 1}</span>${option}</button>`).join("")}
            </div>
          </section>
          <aside class="sp-card sp-ai-panel" id="sp-ai-feedback" aria-live="polite">
            <div class="sp-ai-head"><span class="sp-compass" aria-hidden="true"></span><div><strong>${t("practice.feedbackTitle")}</strong><p class="muted" style="margin:0;font-size:12px">${t("practice.feedbackWait")}</p></div></div>
            <div class="sp-feedback-list">
              <div class="sp-feedback-item"><strong>${t("practice.nextStep")}</strong><p>${t("practice.choose")}</p></div>
            </div>
          </aside>
        </div>
      </div>`;
  }

  function renderPage() {
    skills = t("skills.items");
    current = skills[currentIndex] || skills[0];
    masteryLevel = progress ? t(`path.levels.${activeStageIndex}.name`) : t("dashboard.assessmentNeeded");
    userName = user && user.name ? user.name : t("shell.learner");
    updatePageMetadata();
    buildShell();
    const homeSection = $("v-home");
    if (page === "home" && homeSection) homeSection.innerHTML = dashboardTemplate();
    const catalogSection = $("v-catalog");
    if (page === "catalog" && catalogSection) catalogSection.innerHTML = skillsTemplate();
    if (["path", "how", "progress", "passport", "coach", "trainers", "practice"].includes(page)) {
      const target = document.querySelector(".v") || document.querySelector("main");
      if (!target) return;
      if (page === "path") target.innerHTML = pathTemplate();
      if (page === "progress") target.innerHTML = progressTemplate();
      if (page === "passport") target.innerHTML = passportTemplate();
      if (page === "coach") target.innerHTML = coachTemplate();
      if (page === "trainers") target.innerHTML = trainersTemplate();
      if (page === "practice") target.innerHTML = practiceTemplate();
    }
    document.dispatchEvent(new CustomEvent("skillpath:contentrendered", { detail: { page } }));
    if (page === "passport") handlePassportImageFallback();
    if (page === "home") loadCommunityCompletions();
    if (page === "practice" && selectedChoice) {
      const option = document.querySelector(`[data-sp-choice="${selectedChoice}"]`);
      if (option) option.classList.add("selected");
      renderFeedback(selectedChoice);
    }
  }

  let selectedChoice = null;

  function renderFeedback(number) {
    const panel = $("sp-ai-feedback");
    if (!panel) return;
    const strongChoice = number === "2";
    panel.innerHTML = `
      <div class="sp-ai-head"><span class="sp-compass" aria-hidden="true"></span><div><strong>${t("practice.feedbackTitle")}</strong><p class="muted" style="margin:0;font-size:12px">${t(strongChoice ? "practice.goodDecision" : "practice.strongerChoice")}</p></div></div>
      <div class="sp-feedback-list">
        <div class="sp-feedback-item"><strong>${t("practice.wellDone")}</strong><p>${t(strongChoice ? "practice.goodAwareness" : "practice.goodInitiative")}</p></div>
        <div class="sp-feedback-item"><strong>${t("practice.improve")}</strong><p>${t(strongChoice ? "practice.improveGood" : "practice.improveOther")}</p></div>
        <div class="sp-feedback-item"><strong>${t("practice.tryNext")}</strong><p>${t("practice.prompt")}</p></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="sp-btn" type="button" data-action="try-again">${t("practice.tryAgain")}</button>
        <a class="sp-btn sp-btn-ghost" href="progress.html">${t("practice.viewProgress")}</a>
      </div>`;
  }

  renderPage();

  window.addEventListener("skillpath:auth", (event) => {
    user = event.detail?.user || null;
    userName = user?.name || t("shell.learner");
    try {
      const saved = JSON.parse(localStorage.getItem("sp-coach"));
      coachMessages = Array.isArray(saved) ? saved.filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string").map((item) => ({ ...item, content: item.content.slice(0, 3000) })).slice(-12) : [];
    } catch (_) { coachMessages = []; }
    refreshProgress();
    renderPage();
  });

  window.addEventListener("skillpath:profile", (event) => {
    user = event.detail?.user || user;
    userName = user?.name || t("shell.learner");
    renderPage();
  });

  window.addEventListener("skillpath:progresschange", () => {
    refreshProgress();
    renderPage();
  });

  document.addEventListener("skillpath:languagechange", () => {
    skills = t("skills.items");
    refreshProgress();
    renderPage();
    if (typeof applyLanguageTranslations === "function") {
      applyLanguageTranslations(i18n.language);
    }
  });
  document.addEventListener("skillpath:themechange", () => {
    const icon = document.querySelector(".sp-theme-toggle use");
    if (icon) icon.setAttribute("href", `#icon-${i18n.theme === "dark" ? "sun" : "moon"}`);
  });

  document.addEventListener("click", (event) => {
    const suggestion = event.target.closest("[data-coach-suggestion]");
    if (suggestion) {
      const input = $("sp-coach-message");
      input.value = t("coach.suggestions")[Number(suggestion.dataset.coachSuggestion)] || "";
      input.focus();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const target = event.target.closest("[data-action]");
    if (target && target.dataset.action === "print-passport") {
      window.print();
      return;
    }
    if (target && target.dataset.action === "try-again") {
      selectedChoice = null;
      renderPage();
      return;
    }
    if (target && target.dataset.action === "learning-status") {
      const result = window.SkillPathLearning?.updateStatus(target.dataset.learningStatus);
      if (!result?.ok) {
        const message = document.querySelector(".sp-learning-choice [role='status']");
        if (message) message.textContent = t(result?.reason === "INCOMPLETE" ? "path.finishNeedsAll" : "path.statusUpdateFailed", { completed: completedTasks, total: totalTasks });
      }
      return;
    }
    const resumeLink = event.target.closest("[data-learning-resume]");
    if (resumeLink && progress?.status === "paused") {
      window.SkillPathLearning?.updateStatus("active");
    }
    const choice = event.target.closest("[data-sp-choice]");
    if (!choice) return;
    document.querySelectorAll("[data-sp-choice]").forEach((option) => option.classList.remove("selected"));
    choice.classList.add("selected");
    selectedChoice = choice.dataset.spChoice;
    renderFeedback(selectedChoice);
  });

  document.addEventListener("input", (event) => {
    if (event.target.id !== "sp-coach-message") return;
    event.target.style.height = "auto";
    event.target.style.height = `${Math.min(event.target.scrollHeight, 160)}px`;
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.id !== "sp-coach-message" || event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    event.target.form.requestSubmit();
  });

  document.addEventListener("submit", async (event) => {
    const form = event.target.closest("#sp-coach-form");
    if (!form) return;
    event.preventDefault();
    const input = form.elements.message;
    const message = input.value.trim();
    const error = $("sp-coach-error");
    if (!message) return;
    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    input.disabled = true;
    error.hidden = true;
    coachMessages.push({ role: "user", content: message });
    coachMessages = coachMessages.slice(-12);
    const thread = $("sp-coach-messages");
    thread.setAttribute("aria-busy", "true");
    thread.innerHTML = `${coachMessagesMarkup()}<div class="sp-coach-typing" role="status"><span aria-hidden="true"><i></i><i></i><i></i></span>${t("coach.thinking")}</div>`;
    thread.scrollTop = thread.scrollHeight;
    input.value = "";
    input.style.height = "";
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = data.error;
        throw new Error(typeof error === "string" ? error : error?.message || t("coach.status"));
      }
      coachMessages.push({ role: "assistant", content: data.reply.slice(0, 3000) });
      coachMessages = coachMessages.slice(-12);
    } catch (requestError) {
      error.textContent = requestError.message;
      error.hidden = false;
    }
    try {
      localStorage.setItem("sp-coach", JSON.stringify(coachMessages));
      await fetch("/api/me/data", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "sp-coach", value: coachMessages }),
      });
    } catch (_) {}
    thread.innerHTML = coachMessagesMarkup();
    thread.removeAttribute("aria-busy");
    thread.scrollTop = thread.scrollHeight;
    input.disabled = false;
    submit.disabled = false;
    input.focus();
  });

  if (page === "catalog") {
    document.addEventListener("input", (event) => {
      if (event.target.id !== "cq") return;
      const query = event.target.value.trim();
      const normalizedQuery = query.toLocaleLowerCase(i18n.language);
      const cards = [...document.querySelectorAll("[data-skill-name]")];
      cards.forEach((card) => {
        card.hidden = !card.dataset.skillName.toLocaleLowerCase(i18n.language).includes(normalizedQuery);
      });
      const emptyState = $("skills-empty-state");
      if (emptyState) emptyState.hidden = cards.some((card) => !card.hidden);
    });
  }
})();
