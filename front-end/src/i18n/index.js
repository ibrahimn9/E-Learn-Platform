/*
 * Translations. The English text is the key: `t("Sign in")` shows
 * "Sign in" until a catalogue has a translation, so a missing one never
 * shows a raw key. Plurals use the suffixes of i18next (`_one`, `_other`,
 * and for Arabic `_zero`, `_two`, `_few`, `_many`): the English catalogue
 * holds only those.
 *
 * The language is the one picked last (localStorage), else the browser's,
 * else English.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./en.json";
import fr from "./fr.json";
import ar from "./ar.json";

export const LANGUAGE_KEY = "elearn-language";

/** The languages offered, with their writing direction. */
export const LANGUAGES = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, fr: { translation: fr }, ar: { translation: ar } },
    supportedLngs: LANGUAGES.map((language) => language.code),
    fallbackLng: "en",
    // "fr-FR" and "fr-CA" read the French catalogue
    load: "languageOnly",
    // keys are sentences: dots and colons are text, not paths
    keySeparator: false,
    nsSeparator: false,
    // React escapes what it renders
    interpolation: { escapeValue: false },
    returnEmptyString: false,
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: LANGUAGE_KEY,
      caches: ["localStorage"],
    },
    // the catalogues are bundled: ready before the first render
    initImmediate: false,
  });

/** The page's language and writing direction, for screen readers and right-to-left text. */
export const directionOf = (code) =>
  LANGUAGES.find((language) => language.code === code)?.dir ?? "ltr";

const markPage = (code) => {
  document.documentElement.lang = code;
  document.documentElement.dir = directionOf(code);
};
i18n.on("languageChanged", (code) => markPage(i18n.resolvedLanguage ?? code));
markPage(i18n.resolvedLanguage ?? "en");

export default i18n;
