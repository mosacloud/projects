import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ModalProvider } from '@gouvfr-lasuite/cunningham-react';

import i18n from '../../i18n';
import Feedback from './Feedback';

jest.mock('@fontsource/open-sans/400.css', () => ({}), { virtual: true });
jest.mock('@fontsource/open-sans/500.css', () => ({}), { virtual: true });
jest.mock('@fontsource/open-sans/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/700.css', () => ({}), { virtual: true });

// The icon pulls in the whole UI kit, which is not under test here
jest.mock('@gouvfr-lasuite/ui-kit', () => ({ Icon: () => null }));

global.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

const renderFeedback = async (items) => {
  await act(async () => {
    root.render(
      <ModalProvider>
        <Feedback items={items} />
      </ModalProvider>,
    );
  });
};

describe('Feedback', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en-US');
  });

  beforeEach(() => {
    container = document.createElement('div');
    container.className = 'c__app'; // the modal provider hides this element from screen readers
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  test('shows the support button when there are items', async () => {
    await renderFeedback([{ type: 'chat', title: 'Chat with us', href: 'https://example.com' }]);

    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('renders nothing when there are no items', async () => {
    await renderFeedback([]);

    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.textContent).toBe('');
  });
});
