import { I18N } from "./app-config.js";

export const LANGUAGES = ["en", "fr"];

export function detectLanguage(languageTag = globalThis.navigator?.language || "") {
  return languageTag.toLowerCase().startsWith("fr") ? "fr" : "en";
}

// Falls back to English, then to the key itself, so a missing translation is
// visible but never crashes the page.
export function translate(lang, key) {
  return I18N[lang]?.[key] ?? I18N.en[key] ?? key;
}

export function speechLocale(lang) {
  return lang === "fr" ? "fr-FR" : "en-US";
}
