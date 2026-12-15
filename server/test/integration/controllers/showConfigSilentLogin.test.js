// GET /api/config: silent login is opt-in and only offered when logout can end the SSO session.

const { expect } = require('chai');

describe('show-config silent login', () => {
  const original = {};
  let authorizationParams;
  let warnings;

  const fakeClient = (endSessionEndpoint) => ({
    authorizationUrl: (params) => {
      authorizationParams = params;
      return 'https://idp.example/auth?client_id=projects';
    },
    endSessionUrl: () => 'https://idp.example/logout?client_id=projects',
    issuer: { end_session_endpoint: endSessionEndpoint },
  });

  const getConfig = async () => {
    const response = await fetch(`http://localhost:${sails.config.port}/api/config`);
    expect(response.status).to.equal(200);

    return (await response.json()).item;
  };

  const useOidc = ({ silentLoginEnabled, endSessionEndpoint }) => {
    sails.config.custom.frontendSilentLoginEnabled = silentLoginEnabled;
    sails.hooks.oidc.isActive = () => true;
    sails.hooks.oidc.getClient = async () => fakeClient(endSessionEndpoint);
  };

  before(() => {
    original.isActive = sails.hooks.oidc.isActive;
    original.getClient = sails.hooks.oidc.getClient;
    original.enabled = sails.config.custom.frontendSilentLoginEnabled;
    original.warn = sails.log.warn;
  });

  beforeEach(() => {
    authorizationParams = undefined;
    warnings = [];
    sails.log.warn = (message) => warnings.push(message);
  });

  afterEach(() => {
    sails.hooks.oidc.isActive = original.isActive;
    sails.hooks.oidc.getClient = original.getClient;
    sails.config.custom.frontendSilentLoginEnabled = original.enabled;
    sails.log.warn = original.warn;
  });

  it('is off by default', async () => {
    useOidc({ silentLoginEnabled: false, endSessionEndpoint: 'https://idp.example/logout' });

    expect((await getConfig()).oidc.isSilentLoginEnabled).to.equal(false);
  });

  it('is on when enabled and the provider has an end-session endpoint', async () => {
    useOidc({ silentLoginEnabled: true, endSessionEndpoint: 'https://idp.example/logout' });

    expect((await getConfig()).oidc.isSilentLoginEnabled).to.equal(true);
  });

  it('stays off when the provider has no end-session endpoint', async () => {
    useOidc({ silentLoginEnabled: true, endSessionEndpoint: undefined });

    const { oidc } = await getConfig();

    expect(oidc.isSilentLoginEnabled).to.equal(false);
    expect(oidc.endSessionUrl).to.equal(null);
    expect(warnings.join('\n')).to.contain('FRONTEND_SILENT_LOGIN_ENABLED');
  });

  it('does not warn when the feature is off or fully supported', async () => {
    useOidc({ silentLoginEnabled: false, endSessionEndpoint: undefined });
    await getConfig();
    useOidc({ silentLoginEnabled: true, endSessionEndpoint: 'https://idp.example/logout' });
    await getConfig();

    expect(warnings).to.deep.equal([]);
  });

  it('does not put prompt=none in the authorization url used by the sign-in button', async () => {
    useOidc({ silentLoginEnabled: true, endSessionEndpoint: 'https://idp.example/logout' });

    expect((await getConfig()).oidc.authorizationUrl).to.not.contain('prompt');
    expect(authorizationParams).to.not.have.property('prompt');
  });

  it('has no oidc config when OIDC is not configured', async () => {
    sails.config.custom.frontendSilentLoginEnabled = true;
    sails.hooks.oidc.isActive = () => false;

    expect((await getConfig()).oidc).to.equal(null);
  });
});

describe('FRONTEND_SILENT_LOGIN_ENABLED parsing', () => {
  const CONFIG_PATH = require.resolve('../../../config/custom.js');
  let originalValue;

  const parse = (value) => {
    if (value === undefined) {
      delete process.env.FRONTEND_SILENT_LOGIN_ENABLED;
    } else {
      process.env.FRONTEND_SILENT_LOGIN_ENABLED = value;
    }

    delete require.cache[CONFIG_PATH];
    return require(CONFIG_PATH).custom.frontendSilentLoginEnabled; // eslint-disable-line global-require, import/no-dynamic-require
  };

  before(() => {
    originalValue = process.env.FRONTEND_SILENT_LOGIN_ENABLED;
  });

  after(() => {
    parse(originalValue);
  });

  ['true', 'True', 'TRUE', '1', 'yes'].forEach((value) => {
    it(`is on for ${value}`, () => {
      expect(parse(value)).to.equal(true);
    });
  });

  [undefined, '', 'false', 'False', '0', 'no', 'truee'].forEach((value) => {
    it(`is off for ${value === undefined ? 'an unset variable' : `'${value}'`}`, () => {
      expect(parse(value)).to.equal(false);
    });
  });
});
