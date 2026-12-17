import { runSaga } from 'redux-saga';

import { logout } from './core';
import ActionTypes from '../../../constants/ActionTypes';

jest.mock('../request', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../requests', () => ({ __esModule: true, default: {} }));
jest.mock('../../../selectors', () => ({ __esModule: true, default: {} }));
jest.mock('../../../api', () => ({
  __esModule: true,
  default: { deleteCurrentAccessToken: jest.fn() },
}));
jest.mock('../../../i18n', () => ({ __esModule: true, default: {}, resolveLanguage: (l) => l }));
jest.mock('../../../utils/access-token-storage', () => ({
  removeAccessToken: jest.fn(),
  removeIdToken: jest.fn(),
  getAccessToken: jest.fn(),
}));

const MARKER = 'silent-login-suppressed';

const runLogout = async (...args) => {
  const seen = {};

  await runSaga(
    {
      dispatch: ({ type }) => {
        if (type === ActionTypes.LOGOUT) {
          seen.markerWhenLoggedOut = window.localStorage.getItem(MARKER);
          seen.loggedOut = true;
        }
      },
      getState: () => ({}),
    },
    logout,
    ...args,
  ).toPromise();

  return seen;
};

describe('logout and silent login', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('a logout the user asked for blocks silent login, before the provider redirect starts', async () => {
    const seen = await runLogout();

    expect(seen.loggedOut).toBe(true);
    expect(seen.markerWhenLoggedOut).toBe('true');
  });

  test('a forced logout (token missing, rejected or revoked) leaves silent login on', async () => {
    const seen = await runLogout(false);

    expect(seen.loggedOut).toBe(true);
    expect(window.localStorage.getItem(MARKER)).toBeNull();
  });
});
