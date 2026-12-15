// Maps whatever the OIDC login flow put in the authenticate form state to a
// translation key. The raw messages are technical (provider error codes,
// server error bodies), so users only ever see one of these three texts.
const getLoginErrorKey = (error) => {
  if (!error) {
    return null;
  }

  const message = typeof error.message === 'string' ? error.message : '';

  if (message.startsWith('OIDC Authorization error: access_denied')) {
    return 'mosa.login.error_access_denied';
  }

  if (message === 'Email already in use' || message === 'Username already in use') {
    return 'mosa.login.error_account_conflict';
  }

  return 'mosa.login.error_generic';
};

export default getLoginErrorKey;
