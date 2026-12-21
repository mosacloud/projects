const { isHttpUrl } = require('./app-urls');

/**
 * Reads EMAIL_LOGO_IMG, the logo shown at the top of notification emails. It ends up in an
 * `<img src>`, so anything that is not a valid http(s) URL is dropped and reported through
 * `onInvalid`; the email then shows the built-in Mosa logo. Returns null when not configured.
 */
const parseEmailLogoUrl = (env, onInvalid = () => {}) => {
  const value = env.EMAIL_LOGO_IMG && env.EMAIL_LOGO_IMG.trim();

  if (!value) {
    return null;
  }

  if (!isHttpUrl(value)) {
    onInvalid('EMAIL_LOGO_IMG');
    return null;
  }

  return value;
};

module.exports = { parseEmailLogoUrl };
