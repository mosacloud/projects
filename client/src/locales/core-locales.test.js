import enUS from './en-US/core';
import nlNL from './nl-NL/core';
import frFR from './fr-FR/core';

const flatten = (object, prefix = '') =>
  Object.entries(object).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value]],
  );

const texts = (locale) => Object.fromEntries(flatten(locale.translation));

// Placeholders and Trans tags must match the English text, because the components pass
// the values and children by position.
const tokens = (text) =>
  (text.replace(/<(\d+)><\/\1>/g, '<$1 />').match(/\{\{\w+\}\}|<\/?\d+\s*\/?>|<br\s*\/?>/g) || [])
    .map((token) => token.replace(/\s/g, ''))
    .sort();

const locales = { 'nl-NL': nlNL, 'fr-FR': frFR };
const english = texts(enUS);

describe('core translations', () => {
  test.each(Object.keys(locales))('%s has a non-empty text for every English key', (language) => {
    const translated = texts(locales[language]);

    const missingOrBlank = Object.keys(english).filter(
      (key) => typeof translated[key] !== 'string' || translated[key].trim() === '',
    );

    expect(missingOrBlank).toEqual([]);
  });

  test.each(Object.keys(locales))(
    '%s keeps the placeholders and tags of the English text',
    (language) => {
      const translated = texts(locales[language]);

      Object.keys(translated)
        .filter((key) => key in english)
        .forEach((key) => {
          expect([key, tokens(translated[key])]).toEqual([key, tokens(english[key])]);
        });
    },
  );
});
