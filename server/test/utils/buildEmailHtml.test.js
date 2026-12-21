const { expect } = require('chai');

const render = (language) =>
  sails.helpers.utils.buildEmailHtml.with({
    subject: 'Subject',
    heading: 'Heading',
    body: '<p>Body</p>',
    buttonUrl: 'http://localhost:1337/cards/1',
    footerReason: 'Reason.',
    language,
  });

describe('email layout', () => {
  it('shows the Mosa logo and no French government branding', () => {
    const html = render('en');

    expect(html).to.include('/logo-mosa.png');
    expect(html).to.include('alt="mosa.cloud"');
    expect(html).to.include('href="https://mosa.cloud"');
    expect(html).not.to.match(
      /logo-gouv|logo-anct|ANCT|République Française|suite\.anct\.gouv\.fr/,
    );
  });

  describe('with EMAIL_LOGO_IMG', () => {
    let original;

    beforeEach(() => {
      original = sails.config.custom.emailLogoUrl;
    });

    afterEach(() => {
      sails.config.custom.emailLogoUrl = original;
    });

    it('shows the configured logo instead of the built-in one', () => {
      sails.config.custom.emailLogoUrl = 'https://cdn.example.com/logo.png?a=1&b="2"';

      const html = render('en');

      expect(html).to.include('src="https://cdn.example.com/logo.png?a=1&amp;b=&quot;2&quot;"');
      expect(html).not.to.include('/logo-mosa.png');
      expect(html).to.include('alt="Projects"');
      expect(html).not.to.include('https://mosa.cloud');
    });
  });

  it('translates the fixed texts and the html language', () => {
    expect(render('nl')).to.include('<html lang="nl">');
    expect(render('nl')).to.include('Mijn e-mailmeldingen beheren');
    expect(render('fr')).to.include('Gérer mes notifications par e-mail');
    expect(render('en')).to.include('Manage my email notifications');
  });

  it('uses English for a missing or unknown language', () => {
    expect(render(undefined)).to.include('<html lang="en">');
    expect(render('xx')).to.include('<html lang="en">');
  });
});
