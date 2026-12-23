const { isHttpUrl } = require('./app-urls');

const KEY = 'EMAIL_LOGO_IMG';

/**
 * Reads EMAIL_LOGO_IMG, the logo shown at the top of notification emails. It ends up in an
 * `<img src>`, so anything that is not a valid http(s) URL is dropped; the email then shows the
 * built-in Mosa logo. Problems are reported through `warn`. An `http:` URL or an SVG is kept
 * but reported: many email clients do not show them. Returns null when not configured.
 */
const parseEmailLogoUrl = (env, warn = () => {}) => {
  const value = env[KEY] && env[KEY].trim();

  if (!value) {
    return null;
  }

  if (!isHttpUrl(value)) {
    warn(`${KEY} is ignored: it is not a valid http(s) URL`);
    return null;
  }

  const url = new URL(value);

  if (url.protocol === 'http:' || url.pathname.toLowerCase().endsWith('.svg')) {
    warn(`${KEY} may not show in email clients: use an https URL to a PNG or JPG image`);
  }

  return value;
};

module.exports = { parseEmailLogoUrl };
