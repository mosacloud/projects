import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

import i18n from '../../i18n';
import AppSwitcher from './AppSwitcher';

jest.mock('@fontsource/poppins/600.css', () => ({}), { virtual: true });
jest.mock('@fontsource/poppins/700.css', () => ({}), { virtual: true });

global.IS_REACT_ACT_ENVIRONMENT = true;

const APP_URLS = {
  meet: 'https://meet.example.com',
  docs: 'https://docs.example.com',
  drive: 'https://drive.example.com',
};

let container;
let root;

const renderSwitcher = async (appUrls) => {
  await act(async () => {
    root.render(
      <div>
        <AppSwitcher appUrls={appUrls} />
        <button type="button">outside</button>
      </div>,
    );
  });
};

const findTrigger = () => container.querySelector('button[aria-expanded]');
const findOutsideButton = () => [...container.querySelectorAll('button')].pop();
const findLinks = () => [...container.querySelectorAll('nav a')];

const openPanel = async () => {
  await act(async () => {
    findTrigger().click();
  });
};

const press = async (target, type, init) => {
  await act(async () => {
    target.dispatchEvent(new Event(type, { bubbles: true, ...init }));
  });
};

const pressKey = async (key) => {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
};

beforeEach(async () => {
  await i18n.changeLanguage('en-US');
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
});

describe('AppSwitcher', () => {
  test.each([[undefined], [{}], [{ projects: 'https://projects.example.com' }]])(
    'renders nothing when there is no other app to go to (%j)',
    async (appUrls) => {
      await renderSwitcher(appUrls);

      expect(findTrigger()).toBeNull();
    },
  );

  test('starts closed, with a labelled trigger', async () => {
    await renderSwitcher(APP_URLS);

    expect(findTrigger().getAttribute('aria-label')).toBe('Switch app');
    expect(findTrigger().getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('nav')).toBeNull();
  });

  test('lists the configured apps in the shared order and links to their URLs', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();

    expect(findTrigger().getAttribute('aria-expanded')).toBe('true');
    expect(findLinks().map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['DocsDocuments', 'https://docs.example.com'],
      ['DriveFiles', 'https://drive.example.com'],
      ['MeetVideo calls', 'https://meet.example.com'],
    ]);
  });

  test('names Projects as the current app and never links to itself', async () => {
    await renderSwitcher({ ...APP_URLS, projects: 'https://projects.example.com' });
    await openPanel();

    expect(container.querySelector('nav').textContent).toContain("YOU'RE INProjects");
    expect(findLinks().map((link) => link.getAttribute('href'))).not.toContain(
      'https://projects.example.com',
    );
  });

  test('is translated', async () => {
    await i18n.changeLanguage('nl-NL');
    await renderSwitcher(APP_URLS);
    await openPanel();

    expect(findTrigger().getAttribute('aria-label')).toBe('App wisselen');
    expect(container.querySelector('nav').textContent).toContain('JE BENT INProjects');
    expect(container.querySelector('nav').textContent).toContain('GA NAAR');
  });

  test('closes with Escape and gives the focus back to the trigger', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();
    findLinks()[0].focus();

    await pressKey('Escape');

    expect(container.querySelector('nav')).toBeNull();
    expect(document.activeElement).toBe(findTrigger());
  });

  test('ignores other keys', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();

    await pressKey('a');

    expect(container.querySelector('nav')).not.toBeNull();
  });

  test('closes when pressing outside, but not inside, the panel', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();

    await press(container.querySelector('nav'), 'pointerdown');
    expect(container.querySelector('nav')).not.toBeNull();

    await press(findOutsideButton(), 'pointerdown');
    expect(container.querySelector('nav')).toBeNull();
  });

  test('closes after choosing an app', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();
    findLinks()[0].addEventListener('click', (event) => event.preventDefault());

    await act(async () => {
      findLinks()[0].click();
    });

    expect(container.querySelector('nav')).toBeNull();
  });

  test('stays open when an app is opened in a new tab', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();
    findLinks().forEach((link) =>
      link.addEventListener('click', (event) => event.preventDefault()),
    );

    await act(async () => {
      findLinks()[0].dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }),
      );
    });
    await act(async () => {
      findLinks()[0].dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }),
      );
    });

    expect(container.querySelector('nav')).not.toBeNull();
  });

  test('leaves an Escape that something else already handled alone', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();
    const handled = (event) => event.preventDefault();
    document.addEventListener('keydown', handled, true);

    await pressKey('Escape');
    document.removeEventListener('keydown', handled, true);

    expect(container.querySelector('nav')).not.toBeNull();
  });

  test('does not take the focus when Escape is pressed with the focus elsewhere', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();
    findOutsideButton().focus();

    await pressKey('Escape');

    expect(container.querySelector('nav')).toBeNull();
    expect(document.activeElement).toBe(findOutsideButton());
  });

  test('toggles with the trigger', async () => {
    await renderSwitcher(APP_URLS);
    await openPanel();
    await openPanel();

    expect(container.querySelector('nav')).toBeNull();
  });
});
