(async function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const i18n = window.SkillPathI18n;
  await i18n.ready;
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
  const page = document.body.dataset.page || "home";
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
  const progress = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sp-prog"));
      if (!saved || !Number.isInteger(saved.si) || !assessmentSkills[saved.si]) return null;
      const normalizeDone = (skillIdx, rawDone) => {
        const levels = assessmentSkills[skillIdx]?.L || [];
        const safeRaw = rawDone && typeof rawDone === "object" && !Array.isArray(rawDone) ? rawDone : {};
        return Object.fromEntries(Object.entries(safeRaw).filter(([key, value]) => {
          if (value !== true || !/^\d-\d$/.test(key)) return false;
          const [level, task] = key.split("-").map(Number);
          return Boolean(levels[level] && levels[level][1][task] !== undefined);
        }));
      };
      const done = normalizeDone(saved.si, saved.done);
      const bySkill = {};
      if (saved.bySkill && typeof saved.bySkill === "object" && !Array.isArray(saved.bySkill)) {
        for (const [key, entry] of Object.entries(saved.bySkill)) {
          const idx = Number(key);
          if (!Number.isInteger(idx) || !assessmentSkills[idx] || !entry || typeof entry !== "object") continue;
          bySkill[idx] = { si: idx, start: 0, done: normalizeDone(idx, entry.done) };
        }
      }
      bySkill[saved.si] = { si: saved.si, start: 0, done };
      return { si: saved.si, start: 0, done, bySkill };
    } catch (_) {
      return null;
    }
  })();

  function isSkillCompleted(skillIndex) {
    const skillProgress = progress?.bySkill?.[skillIndex] || (progress?.si === skillIndex ? progress : null);
    if (!skillProgress) return false;
    const levels = assessmentSkills[skillIndex]?.L || [];
    return levels.length > 0 && levels.every((level, levelIdx) =>
      level[1].every((_, taskIdx) => skillProgress.done[`${levelIdx}-${taskIdx}`] === true),
    );
  }

  function isSkillUnlocked(skillIndex) {
    if (!Number.isInteger(skillIndex) || skillIndex < 0 || skillIndex >= assessmentSkills.length) return false;
    for (let i = 0; i < skillIndex; i++) {
      if (!isSkillCompleted(i)) return false;
    }
    return true;
  }

  function skillPercentFor(skillIndex) {
    const skillProgress = progress?.bySkill?.[skillIndex] || (progress?.si === skillIndex ? progress : null);
    if (!skillProgress) return 0;
    const levels = assessmentSkills[skillIndex]?.L || [];
    const total = levels.reduce((sum, level) => sum + level[1].length, 0);
    if (!total) return 0;
    let doneCount = 0;
    let prevComplete = true;
    levels.forEach((level, levelIdx) => {
      if (!prevComplete) return;
      const stageDoneCount = level[1].filter((_, taskIdx) => skillProgress.done[`${levelIdx}-${taskIdx}`] === true).length;
      doneCount += stageDoneCount;
      prevComplete = stageDoneCount === level[1].length;
    });
    return Math.round((doneCount / total) * 100);
  }

  const lockIconSvg = `<svg class="icon" aria-hidden="true"><use href="#icon-lock"></use></svg>`;

  let skills = t("skills.items");
  const currentIndex = progress ? progress.si : 0;
  let current = skills[currentIndex] || skills[0];
  const currentAssessmentSkill = assessmentSkills[currentIndex];
  const currentLevels = currentAssessmentSkill?.L || [];
  const startLevel = progress ? progress.start : 0;
  const totalTasks = progress
    ? currentLevels.slice(startLevel).reduce((sum, level) => sum + level[1].length, 0)
    : 0;
  const completedTasks = progress
    ? currentLevels.slice(startLevel).reduce((sum, level, offset) => {
        const levelIndex = startLevel + offset;
        return sum + level[1].filter((_, taskIndex) => progress.done[`${levelIndex}-${taskIndex}`]).length;
      }, 0)
    : 0;
  const currentPercent = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const currentStageIndex = progress
    ? currentLevels.findIndex((level, index) => index >= startLevel && !level[1].every((_, taskIndex) => progress.done[`${index}-${taskIndex}`]))
    : -1;
  const activeStageIndex = currentStageIndex < 0 ? Math.max(startLevel, currentLevels.length - 1) : currentStageIndex;
  let masteryLevel = progress ? t(`path.levels.${activeStageIndex}.name`) : t("dashboard.assessmentNeeded");
  let userName = user && user.name ? user.name : t("shell.learner");

  const navGroups = [
    ["learning", [
      { target: "home", page: "home", label: "dashboard", icon: "home", quick: true },
      { target: "path", page: "path", label: "path", icon: "route", quick: true },
      { target: "catalog", page: "catalog", label: "skills", icon: "grid", quick: true },
      { target: "skills", page: "skills", label: "assessment", icon: "assessment" },
      { target: "practice", page: "practice", label: "practice", icon: "check" , quick: true },
      { target: "progress", page: "progress", label: "progress", icon: "chart", quick: true },
      { target: "passport", page: "passport", label: "passport", icon: "award" },
    ]],
    ["guidance", [
      { target: "coach", page: "coach", label: "coach", icon: "brain" },
      { target: "trainers", page: "trainers", label: "trainers", icon: "people" },
    ]],
    ["accountGroup", [
      { target: "profile", page: "profile", label: "profile", icon: "user" },
      { target: "account", page: "account", label: "account", icon: "login" },
      { target: "prefs", page: "prefs", label: "prefs", icon: "settings" },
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

  function buildShell() {
    const wrap = document.querySelector(".wrap");
    if (!wrap) return;
    document
      .querySelectorAll(".sp-sidebar, .sp-topbar, .sp-bottom-nav")
      .forEach((element) => element.remove());

    const avatarUrl = profileImageUrl();
    const sidebar = document.createElement("aside");
    sidebar.className = "sp-sidebar";
    sidebar.innerHTML = `
      <a class="sp-brand" href="home.html" aria-label="SkillPath ${t("shell.dashboard")}">
        <span class="sp-compass" aria-hidden="true"></span>
        <span class="sp-brand-copy"><strong>SkillPath</strong><small>${t("shell.tagline")}</small></span>
      </a>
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
      <div class="sp-topbar-copy">
        <small>${page === "home" ? t("shell.tagline") : "SkillPath"}</small>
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
      <a class="sp-profile-btn" href="profile.html" aria-label="${t("shell.profile")}">${escapeName(userName).slice(0, 1)}</a>`;

    const bottom = document.createElement("nav");
    bottom.className = "sp-bottom-nav";
    bottom.setAttribute("aria-label", t("shell.quickNavLabel"));
    bottom.innerHTML = bottomItems
      .map((item) => `
          <a class="${isActive(item) ? "active" : ""}" href="${item.target}.html" ${isActive(item) ? 'aria-current="page"' : ""}>
            <svg class="icon" aria-hidden="true"><use href="#icon-${item.icon}"></use></svg>
            <span>${t(`shell.${item.label}`)}</span>
          </a>`,
      ).join("");

    document.body.insertBefore(sidebar, wrap);
    document.body.insertBefore(topbar, wrap);
    document.body.appendChild(bottom);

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
    const practiceSummary = progress
      ? t("dashboard.currentLevel", { completed: completedTasks, total: totalTasks })
      : t("dashboard.assessmentNeeded");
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
                <h2 id="mission-title">${current.name}</h2>
              <p>${practiceSummary}</p>
              </div>
              <div>
                <a class="sp-btn sp-btn-light" href="${progress ? "skills.html?progress=1" : `skills.html?skill=${currentIndex}`}">
                  <span>${t(progress ? "dashboard.continue" : "dashboard.takeAssessment")}</span>
                  <svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg>
                </a>
              </div>
            </div>
            <div class="sp-mission-side">
              <div class="sp-progress-ring" style="--value:${currentPercent}">${currentPercent}%</div>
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
              <a class="sp-btn sp-btn-accent" href="practice.html?skill=${currentIndex}">${t("dashboard.startChallenge")}<svg class="icon sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a>
            </div>
            <div class="sp-challenge-mark" data-sp-three="identity" aria-hidden="true">
              <canvas class="sp-three-canvas"></canvas>
              <span class="sp-identity-fallback">
              <strong>${skillCode(currentIndex)}</strong>
              <svg class="icon"><use href="#icon-target"></use></svg>
              </span>
            </div>
          </section>
          <section class="sp-card sp-next-step" aria-labelledby="next-step-title">
            <div class="sp-card-header">
              <div><span class="sp-eyebrow">${t(progress ? "dashboard.currentSkill" : "dashboard.startingSkill")}</span><h2 id="next-step-title">${current.short}</h2></div>
              <span class="sp-next-step-icon"><svg class="icon" aria-hidden="true"><use href="#icon-route"></use></svg></span>
            </div>
            <p>${current.description}</p>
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
              ${skills
                .map((skill, index) => {
                  const completed = isSkillCompleted(index);
                  const unlocked = isSkillUnlocked(index);
                  if (!unlocked) {
                    return `
                    <div class="sp-map-node locked" data-skill-index="${index}" data-skill-locked="true" aria-disabled="true" title="${t("skills.unlock")}">
                      <span class="sp-map-index">${lockIconSvg}</span>
                      <span class="sp-map-copy"><strong>${skill.name}</strong><small>${skill.stage} · ${t("skills.locked")}</small></span>
                      <span class="sp-map-arrow">${lockIconSvg}</span>
                    </div>`;
                  }
                  const state = completed ? "done" : progress && index === currentIndex ? "current" : "available";
                  const stateLabel = completed ? t("path.completed") : t(`path.${state === "current" ? "current" : "upcoming"}`);
                  return `
                    <a class="sp-map-node ${state}" data-skill-index="${index}" href="skills.html?skill=${index}" aria-label="${skill.name}: ${stateLabel}">
                      <span class="sp-map-index">${skillCode(index)}</span>
                      <span class="sp-map-copy"><strong>${skill.name}</strong><small>${skill.stage} · ${stateLabel}</small></span>
                      <svg class="icon sp-map-arrow sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg>
                    </a>`;
                })
                .join("")}
            </div>
          </div>
        </section>

      </div>`;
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
              const completed = isSkillCompleted(index);
              const unlocked = isSkillUnlocked(index);
              const skillProg = progress?.bySkill?.[index] || (progress?.si === index ? progress : null);
              const selected = Boolean(skillProg);
              const percent = skillPercentFor(index);
              if (!unlocked) {
                return `
                <div class="sp-card sp-skill-card is-locked" aria-disabled="true" data-skill-name="${skill.name} ${skill.short}">
                  <div class="sp-skill-card-top">
                    <span class="sp-skill-index">${skillCode(index)}</span>
                    <span class="sp-status locked">${lockIconSvg} ${t("skills.locked")}</span>
                  </div>
                  <h2>${skill.name}</h2>
                  <p>${t("skills.unlock")}</p>
                  <div class="sp-mini-progress" role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" aria-label="${t("skills.percentComplete", { percent: 0 })}"><i style="width:0%"></i></div>
                </div>`;
              }
              const statusClass = completed ? "done" : selected ? "" : "available";
              const statusLabel = completed ? t("skills.completed") : selected ? t("skills.active") : t("skills.available");
              return `
                <a class="sp-card sp-skill-card" href="${selected && index === currentIndex ? "skills.html?progress=1" : `skills.html?skill=${index}`}" data-skill-name="${skill.name} ${skill.short}">
                  <div class="sp-skill-card-top">
                    <span class="sp-skill-index">${skillCode(index)}</span>
                    <span class="sp-status ${statusClass}">${statusLabel}</span>
                  </div>
                  <h2>${skill.name}</h2>
                  <p>${selected ? (completed ? t("skills.evidence") : t("skills.currentLevel", { level: masteryLevel })) : skill.description}</p>
                  <div class="sp-mini-progress" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="${t("skills.percentComplete", { percent })}"><i style="width:${percent}%"></i></div>
                </a>`;
            })
            .join("")}
        </div>
      </div>`;
  }

  function stageCardsFor(skillIndex) {
    const stages = assessmentSkills[skillIndex]?.L || [];
    const skillProgress = progress?.bySkill?.[skillIndex] || (progress?.si === skillIndex ? progress : null);
    const activeStage = skillProgress
      ? stages.findIndex((stage, index) => !stage[1].every((_, taskIndex) => skillProgress.done[`${index}-${taskIndex}`]))
      : -1;
    const labels = t("path.levels");
    let prevComplete = Boolean(skillProgress);
    return stages.map((level, index) => {
      const done = level[1].filter((_, taskIndex) => skillProgress?.done[`${index}-${taskIndex}`]).length;
      const stageDone = Boolean(skillProgress && prevComplete && done === level[1].length);
      const isCurrent = Boolean(skillProgress && prevComplete && !stageDone && index === activeStage);
      const isLocked = index > 0 && !prevComplete;
      const state = stageDone ? "completed" : isCurrent ? "current" : isLocked ? "locked" : "notAssessed";
      prevComplete = stageDone;
      const dotContent = isLocked
        ? `<svg class="icon" aria-hidden="true"><use href="#icon-lock"></use></svg>`
        : stageDone
          ? `<svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>`
          : index + 1;
      const summary = isLocked
        ? t("path.lockedHint")
        : skillProgress
          ? t("path.stageTasks", { done, total: level[1].length })
          : t("path.stageTaskCount", { count: level[1].length });
      return `<article class="sp-card sp-level-card ${state}"><span class="sp-level-dot">${dotContent}</span><div><h3>${labels[index].name}</h3><p>${labels[index].description}</p><div class="sp-level-meta"><span>${summary}</span><small>${t(`path.${state}`)}</small></div></div></article>`;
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
    const stageCards = stageCardsFor(currentIndex);
    const pathHref = progress ? "skills.html?progress=1" : `skills.html?skill=${currentIndex}`;
    return `
      <div class="sp-page">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("path.eyebrow")}</div><h1>${t("path.title")}</h1><p>${t("path.intro")}</p></div><a class="sp-btn" href="${pathHref}">${t(progress ? "path.continue" : "path.startAssessment")}</a></div>
        <section class="sp-card sp-path-explorer" aria-labelledby="sp-path-explorer-title">
          <div class="sp-card-header"><div><span class="sp-eyebrow">${t("path.sceneEyebrow")}</span><h2 id="sp-path-explorer-title">${t("path.sceneTitle")}</h2></div><p class="sp-scene-hint">${t("path.sceneHint")}</p></div>
          <div class="sp-three-stage" data-sp-three="path">
            <canvas class="sp-three-canvas" aria-hidden="true"></canvas>
            <div class="sp-three-fallback" aria-hidden="true"><span class="sp-fallback-orbit orbit-a"></span><span class="sp-fallback-orbit orbit-b"></span><span class="sp-fallback-core">${skillCode(currentIndex)}</span><i class="sp-fallback-dot dot-a"></i><i class="sp-fallback-dot dot-b"></i><i class="sp-fallback-dot dot-c"></i><i class="sp-fallback-dot dot-d"></i><i class="sp-fallback-dot dot-e"></i><i class="sp-fallback-dot dot-f"></i></div>
            <div class="sp-scene-controls" role="group" aria-label="${t("path.sceneControls")}">
              <button class="sp-scene-control" type="button" data-sp-scene-action="zoom-in" aria-label="${t("path.zoomIn")}">+</button>
              <button class="sp-scene-control" type="button" data-sp-scene-action="zoom-out" aria-label="${t("path.zoomOut")}">−</button>
              <button class="sp-scene-control sp-scene-reset" type="button" data-sp-scene-action="reset" aria-label="${t("path.resetView")}">${t("path.resetView")}</button>
            </div>
          </div>
          <div class="sp-path-selected" aria-live="polite"><div><span class="sp-eyebrow">${t("path.selectedSkill")}</span><strong data-sp-selected-name>${current.name}</strong><span data-sp-selected-stage>${current.stage} · ${t(progress ? "path.current" : "path.upcoming")}</span></div><a class="sp-btn sp-btn-ghost" data-sp-selected-link href="${pathHref}">${t("path.openSkill")}</a></div>
          <p class="sp-scene-note">${t("path.sceneFallback")}</p>
        </section>
        <section class="sp-section sp-accessible-path" aria-labelledby="sp-accessible-path-title">
          <div class="sp-card-header"><div><h2 id="sp-accessible-path-title">${t("path.listTitle")}</h2><p class="muted">${t("path.listIntro")}</p></div></div>
          <div class="sp-card sp-skill-map" style="margin-bottom:18px">
          <div class="sp-map-grid">${skills
            .map((skill, index) => {
              const completed = isSkillCompleted(index);
              const unlocked = isSkillUnlocked(index);
              if (!unlocked) {
                return `<div class="sp-map-node locked" data-skill-index="${index}" data-skill-locked="true" aria-disabled="true" title="${t("skills.unlock")}"><span class="sp-map-index">${lockIconSvg}</span><span class="sp-map-copy"><strong>${skill.name}</strong><small>${skill.stage} · ${t("skills.locked")}</small></span><span class="sp-map-arrow">${lockIconSvg}</span></div>`;
              }
              const state = completed ? "done" : progress && index === currentIndex ? "current" : "available";
              const stateLabel = completed ? t("path.completed") : t(`path.${state === "current" ? "current" : "upcoming"}`);
              return `<a class="sp-map-node ${state}" data-skill-index="${index}" href="skills.html?skill=${index}" aria-label="${skill.name}: ${stateLabel}"><span class="sp-map-index">${skillCode(index)}</span><span class="sp-map-copy"><strong>${skill.name}</strong><small>${skill.stage} · ${stateLabel}</small></span><svg class="icon sp-map-arrow sp-directional-icon" aria-hidden="true"><use href="#icon-arrow"></use></svg></a>`;
            })
            .join("")}</div>
          </div>
        </section>
        <section>
          <div class="sp-card-header"><div><h2 data-stage-heading aria-live="polite">${t("path.journeyFor", { skill: current.name })}</h2></div></div>
          <div class="sp-level-grid" data-stage-list>
            ${stageCards}
          </div>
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
    return `
      <div class="sp-page sp-passport-wrap">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("passport.eyebrow")}</div><h1>${t("passport.title")}</h1><p>${t("passport.intro")}</p></div><button class="sp-btn sp-btn-ghost" type="button" data-action="print-passport">${t("passport.share")}</button></div>
        <article class="sp-card sp-passport">
          <div class="sp-passport-head"><div><strong>SKILLPATH</strong><br><small>${t("passport.recordLabel")}</small></div><span class="sp-passport-id">${t("passport.localRecord")}</span></div>
          <div class="sp-passport-person"><span class="sp-avatar">${escapeName(userName).slice(0, 1)}</span><div><h2>${escapeName(userName)}</h2><p>${t("passport.learner", { count: completedTasks })}</p></div></div>
          <div class="sp-passport-skills">
            ${skills
              .slice(0)
              .map(
                (skill, index) =>
                  `<div class="sp-passport-skill"><span>${index === currentIndex ? t("passport.current") : t("path.upcoming")}</span><strong>${skill.name}</strong><small>${index === currentIndex ? t("passport.skillLevel", { level: masteryLevel, percent: currentPercent }) : t("passport.notTracked")}</small></div>`,
              )
              .join("")}
          </div>
        </article>
      </div>`;
  }

  let coachMessages = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sp-coach"));
      return Array.isArray(saved) ? saved.filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string").map((item) => ({ ...item, content: item.content.slice(0, 3000) })).slice(-12) : [];
    } catch (_) { return []; }
  })();

  function coachTemplate() {
    const messages = coachMessages.map((item) => `<div class="sp-message ${item.role}">${escapeName(item.content)}</div>`).join("");
    return `
      <div class="sp-page">
        <div class="sp-page-header"><div><div class="sp-eyebrow">${t("coach.eyebrow")}</div><h1>${t("coach.title")}</h1><p>${t("coach.intro")}</p></div></div>
        <div class="sp-coach-layout">
          <section class="sp-card sp-coach-thread" aria-labelledby="sp-coach-status-title">
            <span class="sp-status sp-status-neutral">${t("coach.status")}</span>
            <h2 id="sp-coach-status-title">${t("coach.notConnectedTitle")}</h2>
            <p>${t("coach.notConnectedDescription")}</p>
            <div class="sp-coach-messages" id="sp-coach-messages" aria-live="polite">${messages || `<div class="sp-message assistant">${t("coach.practiceCta")}</div>`}</div>
            <p class="sp-coach-error" id="sp-coach-error" role="alert" hidden></p>
            <form class="sp-coach-input" id="sp-coach-form">
              <input name="message" maxlength="3000" autocomplete="off" placeholder="${t("coach.input")}" aria-label="${t("coach.input")}" required>
              <button class="sp-btn" type="submit">${t("coach.send")}</button>
            </form>
          </section>
          <aside class="sp-card sp-coach-context">
            <span class="sp-eyebrow">${t("coach.context")}</span>
            <h2 style="font-size:17px;margin:8px 0 4px">${current.name}</h2>
            <p class="muted" style="font-size:12px">${t("coach.level", { level: masteryLevel })}</p>
            <a class="sp-context-link" href="path.html">${t("coach.viewPath")}</a>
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
    renderPage();
  });

  window.addEventListener("skillpath:profile", (event) => {
    user = event.detail?.user || user;
    userName = user?.name || t("shell.learner");
    renderPage();
  });

  document.addEventListener("skillpath:languagechange", () => {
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
    const choice = event.target.closest("[data-sp-choice]");
    if (!choice) return;
    document.querySelectorAll("[data-sp-choice]").forEach((option) => option.classList.remove("selected"));
    choice.classList.add("selected");
    selectedChoice = choice.dataset.spChoice;
    renderFeedback(selectedChoice);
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
    thread.innerHTML = coachMessages.map((item) => `<div class="sp-message ${item.role}">${escapeName(item.content)}</div>`).join("");
    thread.scrollTop = thread.scrollHeight;
    input.value = "";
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
    thread.innerHTML = coachMessages.map((item) => `<div class="sp-message ${item.role}">${escapeName(item.content)}</div>`).join("");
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
