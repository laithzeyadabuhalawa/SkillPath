(function () {
  "use strict";

  const root = document.documentElement;
  const scriptUrl = document.currentScript && document.currentScript.src;
  if (!scriptUrl) {
    throw new Error("SkillPath i18n must be loaded from a script element.");
  }

  function readStoredPreferences() {
    try {
      return JSON.parse(localStorage.getItem("sp-prefs")) || {};
    } catch (error) {
      console.error("Could not read SkillPath preferences.", error);
      return {};
    }
  }

  const initialPreferences = readStoredPreferences();
  root.classList.toggle("font-large", initialPreferences.fontSize === "large");
  root.classList.toggle("reduce-motion", initialPreferences.reduceMotion === true);
  root.classList.toggle("high-contrast", initialPreferences.highContrast === true);
  const initialLanguage =
    initialPreferences.lang === "ar" || initialPreferences.lang === "en"
      ? initialPreferences.lang
      : "en";
  const initialTheme =
    initialPreferences.theme === "dark" || initialPreferences.theme === "white"
      ? initialPreferences.theme
      : localStorage.getItem("sp-theme") === "dark"
        ? "dark"
        : "white";
  const localeBase = new URL("../../locales/", scriptUrl);
  // Increment this when locale catalogs change so browsers cannot reuse an older catalog.
  const localeCatalogVersion = "2026.11.24.1";
  const catalogs = new Map();
  const catalogLoads = new Map();
  let language = initialLanguage;

  function loadCatalog(locale) {
    if (catalogs.has(locale)) return catalogs.get(locale);
    if (catalogLoads.has(locale)) return catalogLoads.get(locale);

    const url = new URL(`${locale}/app.js`, localeBase);
    url.searchParams.set("v", localeCatalogVersion);
    const loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url.href;
      script.async = true;
      script.onload = () => {
        const catalog = window.SkillPathLocales && window.SkillPathLocales[locale];
        if (!catalog) {
          reject(new Error(`Translation script did not register the "${locale}" catalog.`));
          return;
        }
        catalogs.set(locale, catalog);
        resolve(catalog);
      };
      script.onerror = () => reject(new Error(`Could not load ${locale} translations from ${url.href}`));
      document.head.appendChild(script);
    });
    catalogLoads.set(locale, loading);
    return loading;
  }

  const ready = Promise.all([loadCatalog("en"), loadCatalog("ar")]).then(
    async () => {
      activateLanguage(initialLanguage);
      activateTheme(initialTheme);
    },
  );
  ready.catch((error) => {
    console.error("SkillPath localization could not be initialized.", error);
    root.dataset.localeError = "true";
  });

  function getValue(catalog, key) {
    return key.split(".").reduce((value, part) => {
      return value && Object.prototype.hasOwnProperty.call(value, part)
        ? value[part]
        : undefined;
    }, catalog);
  }

  function interpolate(value, params) {
    return value.replace(/\{(\w+)\}/g, (match, key) => {
      return Object.prototype.hasOwnProperty.call(params, key)
        ? String(params[key])
        : match;
    });
  }

  function t(key, params) {
    const catalog = catalogs.get(language);
    const values = params || {};
    // Callers may run while the async locale scripts are still loading.
    if (!catalog) return `[${key}]`;
    let value = catalog && getValue(catalog, key);

    if (value && typeof value === "object" && values.count !== undefined) {
      const category = new Intl.PluralRules(language).select(values.count);
      value = value[category] || value.other;
    }

    if (Array.isArray(value) || (value && typeof value === "object")) {
      return value;
    }

    if (typeof value !== "string") {
      console.error(`Missing ${language} translation: ${key}`);
      return `[${key}]`;
    }
    return interpolate(value, values);
  }

  function savePreferences(change) {
    const current = readStoredPreferences();
    const next = Object.assign({}, current, change);
    try {
      localStorage.setItem("sp-prefs", JSON.stringify(next));
      document.dispatchEvent(new CustomEvent("skillpath:prefschange", { detail: { preferences: next } }));
    } catch (error) {
      console.error("Could not save SkillPath preferences.", error);
    }
  }

  function dispatch(name, detail) {
    document.dispatchEvent(new CustomEvent(`skillpath:${name}`, { detail }));
  }

  function activateLanguage(locale) {
    if (!catalogs.has(locale)) {
      throw new Error(`No translations loaded for locale "${locale}".`);
    }
    language = locale;
    root.lang = locale;
    root.dir = locale === "ar" ? "rtl" : "ltr";
    root.dataset.locale = locale;
    document.body.dataset.language = locale;
    dispatch("languagechange", { language: locale, direction: root.dir });
  }

  function setLanguage(locale, options) {
    const settings = options || {};
    if (locale !== "en" && locale !== "ar") {
      return Promise.reject(new Error(`Unsupported SkillPath language: ${locale}`));
    }
    return ready.then(() => {
      if (settings.persist !== false) savePreferences({ lang: locale });
      activateLanguage(locale);
    });
  }

  function activateTheme(theme) {
    if (theme !== "dark" && theme !== "white") {
      throw new Error(`Unsupported SkillPath theme: ${theme}`);
    }
    root.dataset.theme = theme;
    root.dataset.colorScheme = theme === "dark" ? "dark" : "light";
    document.body.dataset.theme = theme;
    dispatch("themechange", { theme });
  }

  function setTheme(theme, options) {
    const settings = options || {};
    if (theme !== "dark" && theme !== "white") {
      return Promise.reject(new Error(`Unsupported SkillPath theme: ${theme}`));
    }
    return ready.then(() => {
      if (settings.persist !== false) {
        savePreferences({ theme });
        try {
          localStorage.setItem("sp-theme", theme);
        } catch (error) {
          console.error("Could not save SkillPath theme.", error);
        }
      }
      activateTheme(theme);
    });
  }

  window.SkillPathI18n = Object.freeze({
    ready,
    t,
    setLanguage,
    setTheme,
    get language() {
      return language;
    },
    get direction() {
      return root.dir;
    },
    get theme() {
      return root.dataset.theme || "white";
    },
  });
})();
