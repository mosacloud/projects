// Same ids and APP_URL_* names as the other Mosa apps; the order is the switcher's render order.
const APP_URL_ENV_KEYS = {
  epicentre: 'APP_URL_EPICENTRE',
  docs: 'APP_URL_DOCS',
  drive: 'APP_URL_DRIVE',
  meet: 'APP_URL_MEET',
  mail: 'APP_URL_MAIL',
  calendar: 'APP_URL_CALENDAR',
  chat: 'APP_URL_CHAT',
  commander: 'APP_URL_COMMANDER',
};

const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);

    return protocol === 'http:' || protocol === 'https:';
  } catch (error) {
    return false;
  }
};

/**
 * Reads the APP_URL_* variables into `{ appId: url }`. Unset apps are left out, which is what
 * hides them from the switcher. The URLs end up in `<a href>`, so anything that is not a valid
 * http(s) URL (e.g. `javascript:`) is dropped and reported through `onInvalid`.
 */
const parseAppUrls = (env, onInvalid = () => {}) => {
  const appUrls = {};

  Object.entries(APP_URL_ENV_KEYS).forEach(([appId, envKey]) => {
    const value = env[envKey] && env[envKey].trim();

    if (!value) {
      return;
    }

    if (!isHttpUrl(value)) {
      onInvalid(envKey);
      return;
    }

    appUrls[appId] = value;
  });

  return appUrls;
};

module.exports = { APP_URL_ENV_KEYS, isHttpUrl, parseAppUrls };
