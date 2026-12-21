import { runSaga } from 'redux-saga';

import {
  authenticate,
  authenticateUsingOidc,
  authenticateUsingOidcCallback,
  initializeLogin,
} from './login';
import api from '../../../api';
import ActionTypes from '../../../constants/ActionTypes';
import Paths from '../../../constants/Paths';
import { setAccessToken } from '../../../utils/access-token-storage';

jest.mock('nanoid', () => ({ nanoid: () => 'random-id' }));

jest.mock('../../../constants/Paths', () => ({
  __esModule: true,
  default: { LOGIN: '/login', OIDC_CALLBACK: '/oidc-callback' },
}));

jest.mock('../../../selectors', () => ({
  __esModule: true,
  default: { selectOidcConfig: ({ root: { config } }) => config.oidc },
}));

jest.mock('../../../utils/access-token-storage', () => ({
  setAccessToken: jest.fn(),
  setIdToken: jest.fn(),
}));

jest.mock('../../../api', () => ({
  __esModule: true,
  default: {
    getConfig: jest.fn(),
    createAccessToken: jest.fn(),
    exchangeForAccessTokenUsingOidc: jest.fn(),
  },
}));

jest.mock('../../../i18n', () => ({
  __esModule: true,
  default: { changeLanguage: jest.fn(), loadCoreLocale: jest.fn() },
  resolveLanguage: (language) => language,
}));

const AUTHORIZATION_URL = 'https://idp.example/auth?client_id=projects';

const oidc = (overrides) => ({
  authorizationUrl: AUTHORIZATION_URL,
  endSessionUrl: 'https://idp.example/logout',
  isEnforced: false,
  isSilentLoginEnabled: true,
  ...overrides,
});

const run = async (saga, state = { root: { config: { oidc: oidc() } } }, ...args) => {
  const dispatched = [];

  await runSaga(
    { dispatch: (action) => dispatched.push(action), getState: () => state },
    saga,
    ...args,
  ).toPromise();

  return dispatched;
};

const setLocation = ({ pathname = Paths.LOGIN, hash = '', search = '' } = {}) => {
  delete window.location;
  window.location = { href: '', pathname, hash, search };
};

describe('silent login', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    jest.resetAllMocks();
    setLocation();
  });

  afterAll(() => {
    window.location = originalLocation;
  });

  describe('initializeLogin', () => {
    const withConfig = (config) => api.getConfig.mockResolvedValue({ item: config });

    test('redirects once with prompt=none when enabled', async () => {
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toContain(AUTHORIZATION_URL);
      expect(window.location.href).toContain('&prompt=none');
      expect(window.sessionStorage.getItem('oidc-silent')).toBe('true');
    });

    test('puts prompt=none once, last, after state and nonce', async () => {
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toBe(
        `${AUTHORIZATION_URL}&state=random-id&nonce=random-id&prompt=none`,
      );
      expect(window.sessionStorage.getItem('oidc-state')).toBe('random-id');
      expect(window.sessionStorage.getItem('oidc-nonce')).toBe('random-id');
    });

    test('keeps the sign-in transaction in this tab, so another login tab cannot overwrite it', async () => {
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      ['oidc-state', 'oidc-nonce', 'oidc-silent'].forEach((key) => {
        expect(window.sessionStorage.getItem(key)).not.toBeNull();
        expect(window.localStorage.getItem(key)).toBeNull();
      });
    });

    test('what the redirect stores is what the callback checks', async () => {
      withConfig({ oidc: oidc() });
      await run(initializeLogin);

      const storedState = window.sessionStorage.getItem('oidc-state');
      setLocation({
        pathname: Paths.OIDC_CALLBACK,
        hash: `#error=login_required&state=${storedState}`,
      });

      const actions = await run(authenticateUsingOidcCallback);

      expect(actions.map(({ type }) => type)).toContain(
        ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE,
      );
    });

    test('stays on the login page when storage breaks after the cooldown was claimed', async () => {
      withConfig({ oidc: oidc() });
      const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation((key) => {
        if (key === 'oidc-state') {
          throw new Error('storage blocked');
        }
      });

      try {
        await run(initializeLogin);
      } finally {
        setItem.mockRestore();
      }

      expect(window.location.href).toBe('');
    });

    test('does not redirect when the feature is off', async () => {
      withConfig({ oidc: oidc({ isSilentLoginEnabled: false }) });

      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });

    test('does not redirect without OIDC', async () => {
      withConfig({ oidc: null });

      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });

    test('does not redirect on the OIDC callback page', async () => {
      setLocation({ pathname: Paths.OIDC_CALLBACK });
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });

    test('does not redirect on the OIDC callback page with a trailing slash', async () => {
      setLocation({ pathname: `${Paths.OIDC_CALLBACK}/` });
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });

    test('does not redirect on a path that is not the login page', async () => {
      setLocation({ pathname: '/unknown' });
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });

    test('still redirects on the login page with a trailing slash', async () => {
      setLocation({ pathname: `${Paths.LOGIN}/` });
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toContain('prompt=none');
    });

    test('does not redirect after a logout', async () => {
      window.localStorage.setItem('silent-login-suppressed', 'true');
      withConfig({ oidc: oidc() });

      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });

    test('does not redirect a second time within the cooldown', async () => {
      withConfig({ oidc: oidc() });

      await run(initializeLogin);
      window.location.href = '';
      await run(initializeLogin);

      expect(window.location.href).toBe('');
    });
  });

  describe('authenticate (password)', () => {
    const types = (actions) => actions.map(({ type }) => type);

    test('allows silent login again after a successful sign-in', async () => {
      window.localStorage.setItem('silent-login-suppressed', 'true');
      api.createAccessToken.mockResolvedValue({ item: 'access' });

      const actions = await run(authenticate, undefined, { emailOrUsername: 'a', password: 'b' });

      expect(types(actions)).toContain(ActionTypes.AUTHENTICATE__SUCCESS);
      expect(window.localStorage.getItem('silent-login-suppressed')).toBeNull();
    });

    test('keeps silent login suppressed when the sign-in fails', async () => {
      window.localStorage.setItem('silent-login-suppressed', 'true');
      api.createAccessToken.mockRejectedValue(new Error('invalid credentials'));

      const actions = await run(authenticate, undefined, { emailOrUsername: 'a', password: 'b' });

      expect(types(actions)).toContain(ActionTypes.AUTHENTICATE__FAILURE);
      expect(window.localStorage.getItem('silent-login-suppressed')).toBe('true');
    });
  });

  describe('authenticateUsingOidc (sign-in button)', () => {
    test('never asks for prompt=none, and clears a leftover silent flag', async () => {
      window.sessionStorage.setItem('oidc-silent', 'true');

      await run(authenticateUsingOidc);

      expect(window.location.href).toContain(AUTHORIZATION_URL);
      expect(window.location.href).not.toContain('prompt');
      expect(window.sessionStorage.getItem('oidc-silent')).toBeNull();
    });
  });

  describe('authenticateUsingOidcCallback', () => {
    const callbackWith = (query, { isSilent }) => {
      setLocation({ pathname: Paths.OIDC_CALLBACK, hash: `#${query}` });
      window.sessionStorage.setItem('oidc-state', 'state-1');
      window.sessionStorage.setItem('oidc-nonce', 'nonce-1');

      if (isSilent) {
        window.sessionStorage.setItem('oidc-silent', 'true');
      }
    };

    const types = (actions) => actions.map(({ type }) => type);

    test.each([
      'login_required',
      'interaction_required',
      'account_selection_required',
      'consent_required',
      'server_error',
      'access_denied',
      'invalid_request',
    ])('treats %s after a silent attempt as no error', async (error) => {
      callbackWith(`error=${error}&state=state-1`, { isSilent: true });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE);
      expect(types(actions)).not.toContain(ActionTypes.USING_OIDC_AUTHENTICATE__FAILURE);
      expect(api.exchangeForAccessTokenUsingOidc).not.toHaveBeenCalled();
      expect(window.sessionStorage.getItem('oidc-silent')).toBeNull();
    });

    test('still shows an error that did not come from a silent attempt', async () => {
      callbackWith('error=login_required&state=state-1', { isSilent: false });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__FAILURE);
    });

    test('shows a silent login_required whose state does not match', async () => {
      callbackWith('error=login_required&state=other-state', { isSilent: true });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__FAILURE);
      expect(types(actions)).not.toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE);
    });

    test('allows silent login again after a successful sign-in', async () => {
      window.localStorage.setItem('silent-login-suppressed', 'true');
      callbackWith('code=abc&state=state-1', { isSilent: false });
      api.exchangeForAccessTokenUsingOidc.mockResolvedValue({
        item: { accessToken: 'access', idToken: 'id' },
      });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SUCCESS);
      expect(window.localStorage.getItem('silent-login-suppressed')).toBeNull();
    });

    test('keeps silent login suppressed when the sign-in fails', async () => {
      window.localStorage.setItem('silent-login-suppressed', 'true');
      callbackWith('code=abc&state=state-1', { isSilent: false });
      api.exchangeForAccessTokenUsingOidc.mockRejectedValue(new Error('exchange failed'));

      await run(authenticateUsingOidcCallback);

      expect(window.localStorage.getItem('silent-login-suppressed')).toBe('true');
    });

    test('signs the user in when the silent attempt returns a code', async () => {
      callbackWith('code=abc&state=state-1', { isSilent: true });
      api.exchangeForAccessTokenUsingOidc.mockResolvedValue({
        item: { accessToken: 'access', idToken: 'id' },
      });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SUCCESS);
      expect(window.sessionStorage.getItem('oidc-silent')).toBeNull();
    });

    test('does not sign in when the user logs out in another tab while the code is being exchanged', async () => {
      callbackWith('code=abc&state=state-1', { isSilent: true });
      api.exchangeForAccessTokenUsingOidc.mockImplementation(async () => {
        window.localStorage.setItem('silent-login-suppressed', 'true');
        return { item: { accessToken: 'access', idToken: 'id' } };
      });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE);
      expect(types(actions)).not.toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SUCCESS);
      expect(setAccessToken).not.toHaveBeenCalled();
      expect(window.localStorage.getItem('silent-login-suppressed')).toBe('true');
    });

    test('does not sign in a silent response that arrives after the user logged out in another tab', async () => {
      window.localStorage.setItem('silent-login-suppressed', 'true');
      callbackWith('code=abc&state=state-1', { isSilent: true });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE);
      expect(types(actions)).not.toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SUCCESS);
      expect(api.exchangeForAccessTokenUsingOidc).not.toHaveBeenCalled();
      expect(window.localStorage.getItem('silent-login-suppressed')).toBe('true');
    });

    test('rejects a silent response whose state does not match, even with a code', async () => {
      callbackWith('code=abc&state=other-state', { isSilent: true });

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__FAILURE);
      expect(api.exchangeForAccessTokenUsingOidc).not.toHaveBeenCalled();
    });

    test('shows a silent login_required when neither side has a state', async () => {
      setLocation({ pathname: Paths.OIDC_CALLBACK, hash: '#error=login_required' });
      window.sessionStorage.setItem('oidc-silent', 'true');

      const actions = await run(authenticateUsingOidcCallback);

      expect(types(actions)).toContain(ActionTypes.USING_OIDC_AUTHENTICATE__FAILURE);
      expect(types(actions)).not.toContain(ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE);
    });

    test('does not start another redirect after a silent login_required', async () => {
      callbackWith('error=login_required&state=state-1', { isSilent: true });

      await run(authenticateUsingOidcCallback);

      expect(window.location.href).toBe('');
    });
  });
});
