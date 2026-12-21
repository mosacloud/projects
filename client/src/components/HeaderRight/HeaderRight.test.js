jest.mock('@fontsource/poppins/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/700.css', () => ({}), { virtual: true });

// The ui-kit UserMenu itself is not under test: this stand-in shows what HeaderRight hands it,
// so the user mapping and the logout callback can be checked.
jest.mock('@gouvfr-lasuite/ui-kit', () => ({
  Icon: () => null,
  LaGaufreV2: () => null,
  /* eslint-disable react/prop-types */
  LanguagePicker: ({ languages, onChange }) => (
    <div data-testid="languages">
      {languages.map((language) => (
        <button
          key={language.value}
          type="button"
          data-checked={language.isChecked}
          onClick={() => onChange(language.value)}
        >
          {language.label}
        </button>
      ))}
    </div>
  ),
  UserMenu: ({ user, settingsCTA, logout, actions }) => (
    <div data-testid="user-menu" data-has-settings={String(!!settingsCTA)}>
      <span data-testid="user-name">{user.full_name}</span>
      <span data-testid="user-email">{user.email}</span>
      <span data-testid="user-picture">{user.picture}</span>
      <button type="button" onClick={logout}>
        logout
      </button>
      {actions}
    </div>
  ),
  /* eslint-enable react/prop-types */
}));
// Jest cannot resolve this subpath.
jest.mock('@gouvfr-lasuite/ui-kit/icons', () => ({ GearRounded: () => null }), { virtual: true });
jest.mock('../../ui/LaGaufreButton/LaGaufreButton.tsx', () => ({ LagaufreButton: () => null }));
jest.mock('../../steps/NotificationsStep', () => () => null);
jest.mock(
  '../../lib/popup/use-popup',
  () =>
    () =>
    ({ children }) =>
      children,
);

global.IS_REACT_ACT_ENVIRONMENT = true;

const APP_URLS = { docs: 'https://docs.example.com' };

let container;
let root;
let act;

// THEME_PREFIX is read when HeaderRight loads, so React, i18n and HeaderRight are loaded fresh
// (together, so they share one React) for every theme.
const renderHeaderRight = async ({ themePrefix, language = 'en-US', ...props }) => {
  window.THEME_PREFIX = themePrefix;
  jest.resetModules();

  /* eslint-disable global-require */
  const React = require('react');
  const { createRoot } = require('react-dom/client');
  const i18n = require('../../i18n').default;
  const HeaderRight = require('./HeaderRight').default;
  act = React.act;
  /* eslint-enable global-require */

  await i18n.changeLanguage(language);

  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      React.createElement(HeaderRight, {
        notifications: [],
        onSettingsClick: () => {},
        onLogin: () => {},
        onLogout: () => {},
        onLanguageUpdate: () => {},
        onNotificationMarkAsRead: () => {},
        ...props,
      }),
    );
  });
};

const findSwitcher = () => container.querySelector('button[aria-label="Switch app"]');

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  delete window.THEME_PREFIX;
});

describe('HeaderRight app switcher', () => {
  test('shows the switcher to a signed-in user when other apps are configured', async () => {
    await renderHeaderRight({ currentUser: { id: '1' }, appUrls: APP_URLS });

    expect(findSwitcher()).not.toBeNull();
  });

  test('shows no switcher when no other app is configured', async () => {
    await renderHeaderRight({ currentUser: { id: '1' }, appUrls: {} });

    expect(findSwitcher()).toBeNull();
  });

  test('shows no switcher to someone who is not signed in', async () => {
    await renderHeaderRight({ currentUser: null, appUrls: APP_URLS });

    expect(findSwitcher()).toBeNull();
  });

  test.each(['dsfr', 'anct'])(
    'leaves the app launcher to La Gaufre in the %s theme',
    async (themePrefix) => {
      await renderHeaderRight({ currentUser: { id: '1' }, appUrls: APP_URLS, themePrefix });

      expect(findSwitcher()).toBeNull();
    },
  );
});

describe('HeaderRight user menu', () => {
  const user = { id: '1', name: 'Ada Lovelace', email: 'ada@example.com', avatarUrl: '/ada.png' };
  const text = (id) => container.querySelector(`[data-testid="${id}"]`).textContent;
  const click = (label) =>
    act(async () => {
      [...container.querySelectorAll('button')].find((b) => b.textContent === label).click();
    });

  test('shows the signed-in user by name, email and avatar', async () => {
    await renderHeaderRight({ currentUser: user });

    expect(text('user-name')).toBe('Ada Lovelace');
    expect(text('user-email')).toBe('ada@example.com');
    expect(text('user-picture')).toBe('/ada.png');
  });

  test('passes no name when the user has none, so the menu shows the email', async () => {
    await renderHeaderRight({ currentUser: { ...user, name: '  ', avatarUrl: null } });

    expect(text('user-name')).toBe('');
    expect(text('user-email')).toBe('ada@example.com');
  });

  test('opens the settings from the header button, not from the user menu', async () => {
    const onSettingsClick = jest.fn();
    await renderHeaderRight({ currentUser: user, onSettingsClick });

    await act(async () => {
      container.querySelector('button[aria-label="Settings"]').click();
    });

    // Without the click event, which must not end up in the Redux action.
    expect(onSettingsClick).toHaveBeenCalledTimes(1);
    expect(onSettingsClick).toHaveBeenCalledWith();
    expect(container.querySelector('[data-testid="user-menu"]').dataset.hasSettings).toBe('false');
  });

  test('logs out through the menu', async () => {
    const onLogout = jest.fn();
    await renderHeaderRight({ currentUser: user, onLogout });

    await click('logout');

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(onLogout).toHaveBeenCalledWith();
  });

  test('shows a login button instead of the menu when signed out', async () => {
    await renderHeaderRight({ currentUser: null });

    expect(container.querySelector('[data-testid="user-menu"]')).toBeNull();
  });

  describe('language', () => {
    const languageButtons = () => [
      ...container.querySelectorAll('[data-testid="languages"] button'),
    ];
    const checked = () =>
      languageButtons()
        .filter((b) => b.dataset.checked === 'true')
        .map((b) => b.textContent);

    test('offers only the supported languages, with the active one checked', async () => {
      await renderHeaderRight({ currentUser: user, supportedLanguages: ['en-US', 'nl'] });

      expect(languageButtons().map((b) => b.textContent)).toEqual(['English', 'Nederlands']);
      expect(checked()).toEqual(['English']);
    });

    test('offers the Mosa languages when the config does not restrict them', async () => {
      await renderHeaderRight({ currentUser: user });

      expect(languageButtons().map((b) => b.textContent)).toEqual([
        'English',
        'Français',
        'Nederlands',
      ]);
    });

    test('leaves out a supported language that is not a Mosa language', async () => {
      await renderHeaderRight({
        currentUser: user,
        supportedLanguages: ['en-US', 'nl-NL', 'es-ES'],
      });

      expect(languageButtons().map((b) => b.textContent)).toEqual(['English', 'Nederlands']);
    });

    test.each([[['de-DE']], [['en-US']]])(
      'shows no language picker when %p leaves nothing to choose from',
      async (supportedLanguages) => {
        await renderHeaderRight({ currentUser: user, supportedLanguages });

        expect(container.querySelector('[data-testid="languages"]')).toBeNull();
      },
    );

    test('hands the chosen language to onLanguageUpdate', async () => {
      const onLanguageUpdate = jest.fn();
      await renderHeaderRight({
        currentUser: user,
        supportedLanguages: ['en-US', 'nl-NL'],
        onLanguageUpdate,
      });

      await click('Nederlands');
      expect(onLanguageUpdate).toHaveBeenCalledWith('nl-NL');
    });
  });
});
