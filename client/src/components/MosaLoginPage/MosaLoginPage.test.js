import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

import i18n from '../../i18n';
import MosaLoginPage from './MosaLoginPage';

jest.mock('@fontsource/open-sans/400.css', () => ({}), { virtual: true });
jest.mock('@fontsource/open-sans/500.css', () => ({}), { virtual: true });
jest.mock('@fontsource/open-sans/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/700.css', () => ({}), { virtual: true });

global.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const renderPage = async ({
  error,
  isSubmittingUsingOidc,
  onAuthenticateUsingOidc = () => {},
  onMessageDismiss = () => {},
} = {}) => {
  await act(async () => {
    root.render(
      <MosaLoginPage
        error={error}
        isSubmittingUsingOidc={isSubmittingUsingOidc}
        onAuthenticateUsingOidc={onAuthenticateUsingOidc}
        onMessageDismiss={onMessageDismiss}
      />,
    );
  });
};

const findSignInButton = () =>
  [...container.querySelectorAll('button')].find((element) =>
    /sign in with your account/i.test(element.textContent),
  );

const findLanguageToggle = () => container.querySelector('.mosa-login__lang-button');

const findLanguageOptions = () => [...container.querySelectorAll('.mosa-login__lang-option')];

describe('MosaLoginPage', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en-US');
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await act(async () => root.unmount());
    container.remove();
  });

  test('starts the OIDC login when the sign in button is clicked', async () => {
    const onAuthenticateUsingOidc = jest.fn();

    await renderPage({ onAuthenticateUsingOidc });

    await act(async () => findSignInButton().click());

    expect(onAuthenticateUsingOidc).toHaveBeenCalledTimes(1);
  });

  test('blocks a second sign in while the OIDC response is being exchanged', async () => {
    const onAuthenticateUsingOidc = jest.fn();

    await renderPage({ isSubmittingUsingOidc: true, onAuthenticateUsingOidc });

    const button = findSignInButton();

    await act(async () => button.click());

    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(onAuthenticateUsingOidc).not.toHaveBeenCalled();
  });

  test('shows no error message by default', async () => {
    await renderPage();

    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  test('explains a failed login instead of showing the raw error', async () => {
    await renderPage({ error: new Error('Unable to process OIDC response: state mismatch') });

    const { textContent } = container.querySelector('[role="alert"]');

    expect(textContent).toMatch(/could not sign you in/i);
    expect(textContent).not.toMatch(/state mismatch/i);
  });

  test('explains when the account has no access', async () => {
    await renderPage({ error: new Error('OIDC Authorization error: access_denied: no grant') });

    expect(container.querySelector('[role="alert"]').textContent).toMatch(
      /does not have access to projects/i,
    );
  });

  test('explains an account conflict returned by the server', async () => {
    await renderPage({ error: { code: 'E_CONFLICT', message: 'Email already in use' } });

    expect(container.querySelector('[role="alert"]').textContent).toMatch(
      /already used by another account/i,
    );
  });

  test('clears the previous error before starting a new sign in', async () => {
    const calls = [];

    await renderPage({
      error: new Error('Invalid OIDC response: no code parameter'),
      onAuthenticateUsingOidc: () => calls.push('sign-in'),
      onMessageDismiss: () => calls.push('dismiss'),
    });

    await act(async () => findSignInButton().click());

    expect(calls).toEqual(['dismiss', 'sign-in']);
  });

  test('sets the page title while mounted and restores the previous one afterwards', async () => {
    document.title = 'Previous title';

    await renderPage();

    expect(document.title).toBe(i18n.t('mosa.login.page_title'));
    expect(document.title).not.toBe('Previous title');

    await act(async () => root.unmount());
    root = createRoot(container);

    expect(document.title).toBe('Previous title');
  });

  describe('language selector', () => {
    beforeEach(() => {
      jest.spyOn(i18n, 'loadCoreLocale').mockResolvedValue();
      jest.spyOn(i18n, 'changeLanguage').mockResolvedValue();
    });

    test('opens and closes from the toggle button', async () => {
      await renderPage();

      const toggle = findLanguageToggle();

      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(findLanguageOptions()).toHaveLength(0);

      await act(async () => toggle.click());

      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(toggle.getAttribute('aria-controls')).toBe(
        container.querySelector('.mosa-login__lang-dropdown').id,
      );
      expect(findLanguageOptions().map((option) => option.textContent)).toEqual([
        'EN',
        'NL',
        'FR',
        'DE',
      ]);

      await act(async () => toggle.click());

      expect(findLanguageOptions()).toHaveLength(0);
    });

    test('closes on Escape and gives the focus back to the toggle button', async () => {
      await renderPage();

      await act(async () => findLanguageToggle().click());
      findLanguageOptions()[1].focus();

      await act(async () => {
        findLanguageOptions()[1].dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        );
      });

      expect(findLanguageOptions()).toHaveLength(0);
      expect(document.activeElement).toBe(findLanguageToggle());
    });

    test('closes when the focus moves out of the selector', async () => {
      await renderPage();

      await act(async () => findLanguageToggle().click());
      await act(async () => {
        document.body.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      });

      expect(findLanguageOptions()).toHaveLength(0);
    });

    test('loads the core locale before switching the language, then refocuses the toggle', async () => {
      await renderPage();

      await act(async () => findLanguageToggle().click());
      await act(async () => findLanguageOptions()[1].click());

      expect(i18n.loadCoreLocale).toHaveBeenCalledWith('nl-NL');
      expect(i18n.changeLanguage).toHaveBeenCalledWith('nl-NL');
      expect(i18n.loadCoreLocale.mock.invocationCallOrder[0]).toBeLessThan(
        i18n.changeLanguage.mock.invocationCallOrder[0],
      );
      expect(findLanguageOptions()).toHaveLength(0);
      expect(document.activeElement).toBe(findLanguageToggle());
    });

    test('marks the current language and tags every option with its own language', async () => {
      await renderPage();

      await act(async () => findLanguageToggle().click());

      const options = findLanguageOptions();

      expect(options.map((option) => option.getAttribute('lang'))).toEqual([
        'en',
        'nl',
        'fr',
        'de',
      ]);
      expect(options.map((option) => option.getAttribute('aria-current'))).toEqual([
        'true',
        null,
        null,
        null,
      ]);
    });
  });
});
