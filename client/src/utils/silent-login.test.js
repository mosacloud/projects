import { allowSilentLogin, claimSilentLoginAttempt, suppressSilentLogin } from './silent-login';

const KEY = 'silent-login-retry';

describe('claimSilentLoginAttempt', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  test('allows the first attempt and starts a cooldown', () => {
    const before = Date.now();

    expect(claimSilentLoginAttempt()).toBe(true);
    expect(Number(window.localStorage.getItem(KEY))).toBeGreaterThan(before);
  });

  test('refuses a second attempt during the cooldown', () => {
    expect(claimSilentLoginAttempt()).toBe(true);
    expect(claimSilentLoginAttempt()).toBe(false);
  });

  test('keeps the cooldown for exactly 30 seconds', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1000000);

    expect(claimSilentLoginAttempt()).toBe(true);

    now.mockReturnValue(1000000 + 29999);
    expect(claimSilentLoginAttempt()).toBe(false);

    now.mockReturnValue(1000000 + 30000);
    expect(claimSilentLoginAttempt()).toBe(true);
  });

  test('allows an attempt again once the cooldown has passed', () => {
    window.localStorage.setItem(KEY, `${Date.now() - 1}`);

    expect(claimSilentLoginAttempt()).toBe(true);
  });

  test('treats a corrupt stored value as no cooldown', () => {
    window.localStorage.setItem(KEY, 'not-a-number');

    expect(claimSilentLoginAttempt()).toBe(true);
  });

  test('refuses when the cooldown cannot be stored, so a failing attempt cannot loop', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    expect(claimSilentLoginAttempt()).toBe(false);
  });

  test('refuses when storage cannot be read', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    expect(claimSilentLoginAttempt()).toBe(false);
  });

  test('refuses after a logout, without starting a cooldown', () => {
    suppressSilentLogin();

    expect(claimSilentLoginAttempt()).toBe(false);
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  test('allows an attempt again once the user has signed in again', () => {
    suppressSilentLogin();
    allowSilentLogin();

    expect(claimSilentLoginAttempt()).toBe(true);
  });

  test('does not throw when storage is blocked while logging out or signing in', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    expect(() => suppressSilentLogin()).not.toThrow();
    expect(() => allowSilentLogin()).not.toThrow();
  });
});
