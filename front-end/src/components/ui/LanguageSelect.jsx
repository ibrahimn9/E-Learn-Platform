import { useTranslation } from "react-i18next";
import { MdTranslate } from "react-icons/md";
import { LANGUAGES } from "../../i18n";

/** Picks the language of the interface; the choice is kept in this browser. */
const LanguageSelect = ({ className = "" }) => {
  const { t, i18n } = useTranslation();
  return (
    <label className={`flex items-center gap-1 text-primary ${className}`}>
      <MdTranslate aria-hidden="true" className="text-xl shrink-0" />
      <span className="sr-only">{t("Language")}</span>
      <select
        value={i18n.resolvedLanguage}
        onChange={(event) => i18n.changeLanguage(event.target.value)}
        className="bg-transparent text-sm font-medium rounded py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code} lang={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  );
};

export default LanguageSelect;
