const { expect } = require('chai');
const { parseEmailLogoUrl } = require('../../utils/email-logo');

describe('parseEmailLogoUrl', () => {
  it('returns null when nothing is configured', () => {
    expect(parseEmailLogoUrl({})).to.equal(null);
    expect(parseEmailLogoUrl({ EMAIL_LOGO_IMG: '   ' })).to.equal(null);
  });

  it('returns the trimmed http(s) URL', () => {
    expect(parseEmailLogoUrl({ EMAIL_LOGO_IMG: ' https://cdn.example.com/logo.png ' })).to.equal(
      'https://cdn.example.com/logo.png',
    );
  });

  it('drops anything that is not an http(s) URL and reports it', () => {
    const invalid = [];

    // eslint-disable-next-line no-script-url
    ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'logo.png'].forEach((value) => {
      expect(parseEmailLogoUrl({ EMAIL_LOGO_IMG: value }, (key) => invalid.push(key))).to.equal(
        null,
      );
    });
    expect(invalid).to.deep.equal(['EMAIL_LOGO_IMG', 'EMAIL_LOGO_IMG', 'EMAIL_LOGO_IMG']);
  });
});
