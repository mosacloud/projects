const { expect } = require('chai');

const { resolveEmailLanguage, getEmailTexts } = require('../../utils/email-texts');

describe('email language', () => {
  it('uses the language of the user, short or long code', () => {
    expect(resolveEmailLanguage('nl-NL', 'fr')).to.equal('nl');
    expect(resolveEmailLanguage('fr', 'nl')).to.equal('fr');
    expect(resolveEmailLanguage('en-GB', 'nl')).to.equal('en');
  });

  it('falls back to the instance default when the user has no language', () => {
    expect(resolveEmailLanguage(null, 'fr-FR')).to.equal('fr');
    expect(resolveEmailLanguage(undefined, 'nl')).to.equal('nl');
  });

  it('falls back to the instance default when there are no texts in the language of the user', () => {
    expect(resolveEmailLanguage('de-DE', 'nl-NL')).to.equal('nl');
  });

  it('falls back to English when nothing usable is configured', () => {
    expect(resolveEmailLanguage(null, null)).to.equal('en');
    expect(resolveEmailLanguage('de-DE', 'ja-JP')).to.equal('en');
    expect(resolveEmailLanguage('constructor', '__proto__')).to.equal('en');
  });

  it('has the same texts in every language', () => {
    const shape = (value) =>
      typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).map(([key, child]) => [key, shape(child)]))
        : typeof value;

    expect(shape(getEmailTexts('fr'))).to.deep.equal(shape(getEmailTexts('en')));
    expect(shape(getEmailTexts('nl'))).to.deep.equal(shape(getEmailTexts('en')));
  });
});
