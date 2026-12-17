const { expect } = require('chai');
const { parseAppUrls } = require('../../utils/app-urls');

describe('parseAppUrls', () => {
  it('returns only the apps that have a URL, in switcher order', () => {
    const appUrls = parseAppUrls({
      APP_URL_MEET: 'https://meet.example.com',
      APP_URL_DOCS: 'https://docs.example.com',
    });

    expect(Object.entries(appUrls)).to.deep.equal([
      ['docs', 'https://docs.example.com'],
      ['meet', 'https://meet.example.com'],
    ]);
  });

  it('returns an empty object when nothing is configured', () => {
    expect(parseAppUrls({})).to.deep.equal({});
  });

  it('treats an empty or blank value as not configured', () => {
    expect(parseAppUrls({ APP_URL_DOCS: '', APP_URL_DRIVE: '   ' })).to.deep.equal({});
  });

  it('trims surrounding whitespace', () => {
    expect(parseAppUrls({ APP_URL_DOCS: ' https://docs.example.com ' })).to.deep.equal({
      docs: 'https://docs.example.com',
    });
  });

  it('drops values that are not http(s) URLs and reports them by variable name', () => {
    const invalid = [];

    const appUrls = parseAppUrls(
      {
        APP_URL_DOCS: 'javascript:alert(1)', // eslint-disable-line no-script-url
        APP_URL_DRIVE: 'not a url',
        APP_URL_MEET: 'https://meet.example.com',
      },
      (envKey) => invalid.push(envKey),
    );

    expect(appUrls).to.deep.equal({ meet: 'https://meet.example.com' });
    expect(invalid).to.deep.equal(['APP_URL_DOCS', 'APP_URL_DRIVE']);
  });

  it('ignores variables of apps it does not know, including its own', () => {
    expect(parseAppUrls({ APP_URL_PROJECTS: 'https://projects.example.com' })).to.deep.equal({});
  });
});
