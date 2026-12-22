import { runSaga } from 'redux-saga';

import { handleUserDelete } from './users';
import ActionTypes from '../../../constants/ActionTypes';

jest.mock('../request', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../requests', () => ({ __esModule: true, default: {} }));
jest.mock('../../../selectors', () => ({
  __esModule: true,
  default: { selectCurrentUserId: (state) => state.currentUserId },
}));
jest.mock('../../../api', () => ({
  __esModule: true,
  default: { deleteCurrentAccessToken: jest.fn() },
}));
jest.mock('../../../i18n', () => ({ __esModule: true, default: {}, resolveLanguage: (l) => l }));
jest.mock('../../../utils/access-token-storage', () => ({
  removeAccessToken: jest.fn(),
  removeIdToken: jest.fn(),
  getAccessToken: jest.fn(),
  setAccessToken: jest.fn(),
}));

const MARKER = 'silent-login-suppressed';

const run = async (user) => {
  const types = [];

  await runSaga(
    { dispatch: ({ type }) => types.push(type), getState: () => ({ currentUserId: 'me' }) },
    handleUserDelete,
    user,
  ).toPromise();

  return types;
};

describe('handleUserDelete and silent login', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('removing the current account logs out and blocks silent login, so the provider session cannot create a new account', async () => {
    const types = await run({ id: 'me' });

    expect(types).toContain(ActionTypes.LOGOUT);
    expect(window.localStorage.getItem(MARKER)).toBe('true');
  });

  test('removing another user leaves silent login alone', async () => {
    const types = await run({ id: 'someone-else' });

    expect(types).not.toContain(ActionTypes.LOGOUT);
    expect(window.localStorage.getItem(MARKER)).toBeNull();
  });
});
