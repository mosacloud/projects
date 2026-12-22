const SILENT_LOGIN_RETRY_KEY = 'silent-login-retry';
const SILENT_LOGIN_RETRY_INTERVAL = 30 * 1000;
const SILENT_LOGIN_SUPPRESSED_KEY = 'silent-login-suppressed';

// The provider's SSO session can outlive a logout: without this marker the login page would
// sign the user straight back in. Only for a logout the user asked for; stays until the next
// successful sign-in.
export const suppressSilentLogin = () => {
  try {
    window.localStorage.setItem(SILENT_LOGIN_SUPPRESSED_KEY, 'true');
  } catch {
    // claimSilentLoginAttempt refuses without storage too
  }
};

export const allowSilentLogin = () => {
  try {
    window.localStorage.removeItem(SILENT_LOGIN_SUPPRESSED_KEY);
  } catch {
    // nothing stored, nothing to clear
  }
};

export const isSilentLoginSuppressed = () => {
  try {
    return window.localStorage.getItem(SILENT_LOGIN_SUPPRESSED_KEY) !== null;
  } catch {
    return true;
  }
};

// Records the attempt *before* the redirect, so a failing attempt can never loop. Refuses when
// the cooldown can't be stored: redirecting without one would be unbounded.
export const claimSilentLoginAttempt = () => {
  try {
    if (isSilentLoginSuppressed()) {
      return false;
    }

    const nextRetryTime = Number(window.localStorage.getItem(SILENT_LOGIN_RETRY_KEY));

    if (nextRetryTime > Date.now()) {
      return false;
    }

    window.localStorage.setItem(
      SILENT_LOGIN_RETRY_KEY,
      `${Date.now() + SILENT_LOGIN_RETRY_INTERVAL}`,
    );
    return true;
  } catch {
    return false;
  }
};

export default {
  claimSilentLoginAttempt,
  isSilentLoginSuppressed,
  suppressSilentLogin,
  allowSilentLogin,
};
