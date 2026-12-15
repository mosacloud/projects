import enUS from '../../locales/en-US/login';
import nlNL from '../../locales/nl-NL/login';
import frFR from '../../locales/fr-FR/login';
import deDE from '../../locales/de-DE/login';
import getLoginErrorKey from './get-login-error-key';

const locales = { 'en-US': enUS, 'nl-NL': nlNL, 'fr-FR': frFR, 'de-DE': deDE };

const loginTexts = (locale) => locale.translation.mosa.login;

describe('login page translations', () => {
  const expectedKeys = Object.keys(loginTexts(enUS)).sort();

  test.each(Object.keys(locales))('%s has every key with a text', (language) => {
    const texts = loginTexts(locales[language]);

    expect(Object.keys(texts).sort()).toEqual(expectedKeys);

    Object.values(texts).forEach((text) => {
      expect(typeof text).toBe('string');
      expect(text.trim()).not.toBe('');
    });
  });

  test.each(Object.keys(locales))('%s has a text for every error the page can show', (language) => {
    const errors = [
      new Error('OIDC Authorization error: access_denied: no grant'),
      { code: 'E_CONFLICT', message: 'Email already in use' },
      new Error('anything else'),
    ];

    errors.forEach((error) => {
      const key = getLoginErrorKey(error).replace('mosa.login.', '');

      expect(loginTexts(locales[language])[key]).toBeTruthy();
    });
  });
});
