import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import formatDate from 'date-fns/format';
import parseDate from 'date-fns/parse';
import { registerLocale, setDefaultLocale } from 'react-datepicker';

import MOSA_LANGUAGES from './constants/MosaLanguages';
import locales, { embeddedLocales, languages } from './locales';

i18n.dateFns = {
  locales: {},
  addLocale(language, locale) {
    this.locales[language] = locale;

    registerLocale(language, locale);
  },
  getLocale(language = i18n.resolvedLanguage) {
    return this.locales[language];
  },
  format(date, format, { language, ...options } = {}) {
    return formatDate(date, format, {
      locale: this.getLocale(language),
      ...options,
    });
  },
  parse(dateString, format, backupDate, { language, ...options } = {}) {
    return parseDate(dateString, format, backupDate, {
      locale: this.getLocale(language),
      ...options,
    });
  },
};

i18n.on('languageChanged', () => {
  // will update `lang` attribute on `<html>` since `index.html` is a static public file
  document.documentElement.lang = new Intl.Locale(i18n.resolvedLanguage).language;

  setDefaultLocale(i18n.resolvedLanguage);
});

const formatDatePostProcessor = {
  type: 'postProcessor',
  name: 'formatDate',
  process(value, _, options) {
    return i18n.dateFns.format(options.value, value);
  },
};

const parseDatePostProcessor = {
  type: 'postProcessor',
  name: 'parseDate',
  process(value, _, options) {
    return i18n.dateFns.parse(options.value, value, new Date());
  },
};

i18n
  .use(LanguageDetector)
  .use(formatDatePostProcessor)
  .use(parseDatePostProcessor)
  .use(initReactI18next)
  .init({
    resources: embeddedLocales,
    fallbackLng: 'en-US',
    supportedLngs: MOSA_LANGUAGES.map(({ value }) => value),
    load: 'currentOnly',
    interpolation: {
      escapeValue: false,
      format(value, format, language) {
        if (value instanceof Date) {
          return i18n.dateFns.format(value, format, {
            language,
          });
        }

        return value;
      },
    },
    react: {
      useSuspense: true,
    },
    debug: process.env.NODE_ENV !== 'production',
  });

// Resolve short or non-canonical language codes (e.g. "nl" as provided by
// DEFAULT_LANGUAGE) to the matching supported locale (e.g. "nl-NL").
export const resolveLanguage = (language) => {
  if (!language) {
    return language;
  }

  const code = String(language).trim();
  const exactMatch = languages.find(
    (languageCode) => languageCode.toLowerCase() === code.toLowerCase(),
  );

  if (exactMatch) {
    return exactMatch;
  }

  const languagePart = code.split('-')[0].toLowerCase();
  const matches = languages.filter(
    (languageCode) => languageCode.split('-')[0].toLowerCase() === languagePart,
  );

  // Only map unambiguous codes: "nl" -> "nl-NL", while "en" is left untouched
  // because it could be either "en-GB" or "en-US".
  return matches.length === 1 ? matches[0] : code;
};

// The language in `available` that best matches `language`: the same language first, then the
// same language with another region ("en-GB" -> "en-US", a bare "en" -> "en-US"). Undefined when
// there is none, e.g. "de-DE" when only en/nl/fr are offered.
export const getClosestLanguage = (available, language) => {
  const resolved = resolveLanguage(language);

  if (!resolved) {
    return undefined;
  }

  const lowerCased = resolved.toLowerCase();
  const exactMatch = available.find((code) => code.toLowerCase() === lowerCased);

  if (exactMatch) {
    return exactMatch;
  }

  const languagePart = lowerCased.split('-')[0];

  return available.find((code) => code.split('-')[0].toLowerCase() === languagePart);
};

// The locales a user may pick: the Mosa languages, limited to `supportedLanguages` (server
// config) when that is set.
export const getEnabledLocales = (supportedLanguages) => {
  const mosaLocales = locales.filter((locale) =>
    MOSA_LANGUAGES.some(({ value }) => value === locale.language),
  );

  if (!supportedLanguages) {
    return mosaLocales;
  }

  const mosaCodes = mosaLocales.map(({ language }) => language);
  const enabledLanguages = supportedLanguages.map((language) =>
    getClosestLanguage(mosaCodes, language),
  );

  return mosaLocales.filter((locale) => enabledLanguages.includes(locale.language));
};

i18n.loadCoreLocale = async (language = i18n.resolvedLanguage) => {
  const resolvedLanguage = resolveLanguage(language);

  if (resolvedLanguage === i18n.options.fallbackLng[0]) {
    return;
  }

  const { default: locale } = await import(`./locales/${resolvedLanguage}/core`);

  Object.keys(locale).forEach((namespace) => {
    if (namespace === 'dateFns') {
      i18n.dateFns.addLocale(resolvedLanguage, locale[namespace]);
    } else {
      i18n.addResourceBundle(resolvedLanguage, namespace, locale[namespace], true, true);
    }
  });
};

i18n.detectLanguage = () => {
  const {
    services: { languageDetector, languageUtils },
  } = i18n;

  localStorage.removeItem(languageDetector.options.lookupLocalStorage);

  const detectedLanguages = languageDetector.detect();

  i18n.language = languageUtils.getBestMatchFromCodes(detectedLanguages);
  i18n.languages = languageUtils.toResolveHierarchy(i18n.language);

  i18n.resolvedLanguage = undefined;
  i18n.setResolvedLanguage(i18n.language);
};

export default i18n;
