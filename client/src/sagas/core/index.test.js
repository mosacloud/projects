import { runSaga, stdChannel } from 'redux-saga';

import coreSaga from './index';
import ActionTypes from '../../constants/ActionTypes';
import { setIdToken } from '../../utils/access-token-storage';

jest.mock('nanoid', () => ({ nanoid: () => 'state-id' }));
jest.mock('../../constants/Config', () => ({ __esModule: true, default: { SERVER_BASE_URL: '' } }));
jest.mock('./watchers', () => ({ __esModule: true, default: [] }));
jest.mock('./services', () => ({ __esModule: true, default: { initializeCore: jest.fn() } }));
jest.mock('../../api', () => ({ socket: { connect: jest.fn() } }));
jest.mock('../../constants/Paths', () => ({ __esModule: true, default: { LOGIN: '/login' } }));
jest.mock('../../selectors', () => ({
  __esModule: true,
  default: { selectOidcConfig: (state) => state.oidc },
}));

const END_SESSION_URL = 'https://idp.example/logout?client_id=app';

const logOut = async (oidc, invalidateAccessToken = true) => {
  const channel = stdChannel();
  const task = runSaga({ channel, dispatch: () => {}, getState: () => ({ oidc }) }, coreSaga);

  channel.put({ type: ActionTypes.LOGOUT, payload: { invalidateAccessToken } });
  await task.toPromise();
};

describe('coreSaga logout redirect', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    window.localStorage.clear();
    delete window.location;
    window.location = { href: '' };
  });

  afterAll(() => {
    window.location = originalLocation;
  });

  test('sends the id token as id_token_hint so the provider ends its session', async () => {
    setIdToken('the-id-token');

    await logOut({ endSessionUrl: END_SESSION_URL });

    expect(window.location.href).toBe(
      `${END_SESSION_URL}&id_token_hint=the-id-token&state=state-id`,
    );
  });

  test('removes the id token from storage once it has been used', async () => {
    setIdToken('the-id-token');

    await logOut({ endSessionUrl: END_SESSION_URL });

    expect(window.localStorage.getItem('oidc-id-token')).toBeNull();
  });

  test('removes the id token and goes to the login page when the provider has no end-session url', async () => {
    setIdToken('the-id-token');

    await logOut({});

    expect(window.location.href).toBe('/login');
    expect(window.localStorage.getItem('oidc-id-token')).toBeNull();
  });

  test('does not end the provider session when the logout was forced', async () => {
    setIdToken('the-id-token');

    await logOut({ endSessionUrl: END_SESSION_URL }, false);

    expect(window.location.href).toBe('/login');
    expect(window.localStorage.getItem('oidc-id-token')).toBeNull();
  });
});
