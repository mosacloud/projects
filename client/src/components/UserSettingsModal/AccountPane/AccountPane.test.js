import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

import i18n from '../../../i18n';
import AccountPane from './AccountPane';

jest.mock('@fontsource/open-sans/400.css', () => ({}), { virtual: true });
jest.mock('@fontsource/open-sans/500.css', () => ({}), { virtual: true });
jest.mock('@fontsource/open-sans/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/700.css', () => ({}), { virtual: true });

// The selects only show what AccountPane hands them: the preselected value and the options.
jest.mock('@gouvfr-lasuite/cunningham-react', () => ({
  Input: () => null,
  /* eslint-disable react/prop-types */
  Select: ({ defaultValue, options }) => (
    <div
      data-testid="select"
      data-default={defaultValue}
      data-options={options.map((option) => option.value).join(',')}
    />
  ),
  /* eslint-enable react/prop-types */
}));
jest.mock('@gouvfr-lasuite/ui-kit', () => ({ HorizontalSeparator: () => null }));
jest.mock('../NotificationsSection', () => () => null);
// Dark mode off, so the language select is the only select
jest.mock('../../../hooks/use-theme', () => ({
  useTheme: () => ({ theme: 'system', setTheme: () => {}, disableDarkMode: true }),
}));

global.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const renderAccountPane = async (props) => {
  await act(async () => {
    root.render(
      <AccountPane
        email="user@example.com"
        name="User"
        subscribeToOwnCards={false}
        notifyMentionsByEmail={false}
        notifyAssignmentsByEmail={false}
        notifySubscribedCardsByEmail={false}
        fieldUpdateStatuses={{}}
        onUpdate={() => {}}
        onLanguageUpdate={() => {}}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...props}
      />,
    );
  });

  return container.querySelector('[data-testid="select"]');
};

describe('AccountPane language select', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en-US');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  test('offers detect automatically and only the Mosa languages', async () => {
    const select = await renderAccountPane({});

    expect(select.dataset.options).toBe('auto,en-US,fr-FR,nl-NL');
  });

  test('preselects the saved language', async () => {
    const select = await renderAccountPane({ language: 'nl-NL' });

    expect(select.dataset.default).toBe('nl-NL');
  });

  test('preselects the closest offered language for a saved regional variant', async () => {
    const select = await renderAccountPane({ language: 'fr-CA' });

    expect(select.dataset.default).toBe('fr-FR');
  });

  test('preselects the instance default when the user saved no language', async () => {
    const select = await renderAccountPane({ defaultLanguage: 'fr-FR' });

    expect(select.dataset.default).toBe('fr-FR');
  });

  test('preselects detect automatically when there is no saved or default language', async () => {
    const select = await renderAccountPane({});

    expect(select.dataset.default).toBe('auto');
  });

  test('shows the language in use for a saved language that is no longer offered', async () => {
    await i18n.changeLanguage('de-DE'); // unsupported: i18next falls back to English
    const select = await renderAccountPane({ language: 'de-DE' });

    expect(select.dataset.default).toBe('en-US');
  });

  test('shows the language in use when the instance default is not offered', async () => {
    await i18n.changeLanguage('de-DE');
    const select = await renderAccountPane({ defaultLanguage: 'de-DE' });

    expect(select.dataset.default).toBe('en-US');
  });
});
