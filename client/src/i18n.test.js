import i18n, { getClosestLanguage } from './i18n';

const OFFERED = ['en-US', 'fr-FR', 'nl-NL'];

describe('getClosestLanguage', () => {
  test.each([
    ['en-US', 'en-US'],
    ['nl-nl', 'nl-NL'],
    ['en-GB', 'en-US'],
    ['en', 'en-US'],
    ['nl', 'nl-NL'],
    ['fr-CA', 'fr-FR'],
  ])('maps %s to %s', (language, expected) => {
    expect(getClosestLanguage(OFFERED, language)).toBe(expected);
  });

  test.each(['de-DE', 'es-ES', '', null, undefined])(
    'finds nothing for %p, which is not offered',
    (language) => {
      expect(getClosestLanguage(OFFERED, language)).toBeUndefined();
    },
  );

  test('finds nothing when no language is offered', () => {
    expect(getClosestLanguage([], 'en-US')).toBeUndefined();
  });
});

describe('i18n language support', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en-US');
  });

  test.each(['de-DE', 'es-ES'])(
    'falls back to English for %s, which Mosa does not offer',
    async (language) => {
      await i18n.changeLanguage(language);

      expect(i18n.resolvedLanguage).toBe('en-US');
    },
  );

  test.each(['nl-NL', 'fr-FR'])('keeps %s', async (language) => {
    await i18n.changeLanguage(language);

    expect(i18n.resolvedLanguage).toBe(language);
  });
});
