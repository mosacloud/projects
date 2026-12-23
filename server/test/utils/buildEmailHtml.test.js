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

  it('does not let names in the subject or the link become markup', () => {
    const html = sails.helpers.utils.buildEmailHtml.with({
      subject: '</title><a href="https://evil.example">Hi</a>',
      heading: 'Heading',
      body: '<p>Body</p>',
      buttonUrl: 'http://localhost:1337/cards/1?a=1&b="2"',
      language: 'en',
    });

    expect(html).not.to.include('https://evil.example">');
    expect(html).to.include('<title>&lt;/title&gt;&lt;a href=&quot;https://evil.example&quot;&gt;');
    expect(html).to.include('href="http://localhost:1337/cards/1?a=1&amp;b=&quot;2&quot;"');
  });

  it('escapes heading, button label and reason, which are plain text', () => {
    const html = sails.helpers.utils.buildEmailHtml.with({
      subject: 'Subject',
      heading: 'Tom & <Co>',
      body: '<p>Body</p>',
      buttonUrl: 'http://localhost:1337/cards/1',
      buttonLabel: 'View <card>',
      footerReason: 'Because of R&D <Team>.',
      language: 'en',
    });

    expect(html).to.include('Tom &amp; &lt;Co&gt;');
    expect(html).to.include('View &lt;card&gt;');
    expect(html).to.include('Because of R&amp;D &lt;Team&gt;.');
    expect(html).not.to.match(/<Co>|<card>|<Team>/);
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

describe('plain-text email', () => {
  const renderText = (language) =>
    sails.helpers.utils.buildEmailText.with({
      heading: 'Heading',
      body: '<p>Anna moved <strong>Card</strong>.</p>',
      buttonUrl: 'http://localhost:1337/cards/1',
      buttonLabel: 'View card',
      footerReason: 'Reason.',
      language,
    });

  it('has the heading, the text, the link and the reason, without HTML', () => {
    const text = renderText('en');

    expect(text).to.equal(
      [
        'Heading',
        'Anna moved Card.',
        'View card [http://localhost:1337/cards/1]',
        `Reason.\nManage my email notifications [${process.env.BASE_URL || ''}/?modal=user-settings]`,
        'mosa.cloud [https://mosa.cloud]',
      ].join('\n\n'),
    );
    expect(text).not.to.match(/<[a-z/]/i);
  });

  it('leaves out the mosa.cloud line with a custom logo, like the HTML version', () => {
    const original = sails.config.custom.emailLogoUrl;
    sails.config.custom.emailLogoUrl = 'https://cdn.example.com/logo.png';

    try {
      expect(renderText('en')).not.to.include('mosa.cloud');
    } finally {
      sails.config.custom.emailLogoUrl = original;
    }
  });

  it('keeps heading and reason as typed, only the body is HTML', () => {
    const text = sails.helpers.utils.buildEmailText.with({
      heading: 'Tom & Co',
      body: '<p>Body &amp; more</p>',
      footerReason: 'Because of R&D <Team>.',
      language: 'en',
    });

    expect(text).to.include('Tom & Co\n\nBody & more');
    expect(text).to.include('Because of R&D <Team>.');
  });

  it('translates the settings link', () => {
    expect(renderText('nl')).to.include('Mijn e-mailmeldingen beheren [');
  });
});
