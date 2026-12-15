import getLoginErrorKey from './get-login-error-key';

describe('getLoginErrorKey', () => {
  test('shows nothing when there is no error', () => {
    expect(getLoginErrorKey(null)).toBeNull();
    expect(getLoginErrorKey(undefined)).toBeNull();
  });

  test('explains a refused login by the provider', () => {
    const error = new Error('OIDC Authorization error: access_denied: User has no grant');

    expect(getLoginErrorKey(error)).toBe('mosa.login.error_access_denied');
  });

  test.each(['Email already in use', 'Username already in use'])(
    'explains an account conflict from the server (%s)',
    (message) => {
      expect(getLoginErrorKey({ code: 'E_CONFLICT', message })).toBe(
        'mosa.login.error_account_conflict',
      );
    },
  );

  test.each([
    new Error('Invalid OIDC response: no code parameter'),
    new Error('Unable to process OIDC response: state mismatch'),
    { code: 'E_UNAUTHORIZED', message: 'Invalid code or nonce' },
    new TypeError('Failed to fetch'),
    new Error('OIDC Authorization error: server_error: boom'),
    {},
    'unexpected string',
  ])('falls back to the generic text for any other failure (%#)', (error) => {
    expect(getLoginErrorKey(error)).toBe('mosa.login.error_generic');
  });
});
