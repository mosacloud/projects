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
    const warnings = [];

    // eslint-disable-next-line no-script-url
    ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'logo.png'].forEach((value) => {
      expect(
        parseEmailLogoUrl({ EMAIL_LOGO_IMG: value }, (message) => warnings.push(message)),
      ).to.equal(null);
    });
    expect(warnings).to.have.lengthOf(3);
    warnings.forEach((message) => expect(message).to.include('EMAIL_LOGO_IMG is ignored'));
  });

  it('keeps an http URL or an SVG but warns that email clients may not show it', () => {
    ['http://cdn.example.com/logo.png', 'https://cdn.example.com/logo.SVG?v=2'].forEach((value) => {
      const warnings = [];

      expect(
        parseEmailLogoUrl({ EMAIL_LOGO_IMG: value }, (message) => warnings.push(message)),
      ).to.equal(value);
      expect(warnings).to.have.lengthOf(1);
      expect(warnings[0]).to.include('may not show in email clients');
    });
  });

  it('does not warn for an https PNG', () => {
    const warnings = [];

    parseEmailLogoUrl({ EMAIL_LOGO_IMG: 'https://cdn.example.com/logo.png' }, (m) =>
      warnings.push(m),
    );

    expect(warnings).to.deep.equal([]);
  });
});
