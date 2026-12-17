jest.mock('@fontsource/poppins/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/700.css', () => ({}), { virtual: true });

// The rest of the header (notifications, account menu, La Gaufre) is not under test here
jest.mock('@gouvfr-lasuite/ui-kit', () => ({
  DropdownMenu: ({ children }) => children, // eslint-disable-line react/prop-types
  Icon: () => null,
  LaGaufreV2: () => null,
}));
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
const renderHeaderRight = async ({ themePrefix, ...props }) => {
  window.THEME_PREFIX = themePrefix;
  jest.resetModules();

  /* eslint-disable global-require */
  const React = require('react');
  const { createRoot } = require('react-dom/client');
  const i18n = require('../../i18n').default;
  const HeaderRight = require('./HeaderRight').default;
  act = React.act;
  /* eslint-enable global-require */

  await i18n.changeLanguage('en-US');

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
