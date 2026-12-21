import enUS from '../../locales/en-US/app-switcher';
import nlNL from '../../locales/nl-NL/app-switcher';
import frFR from '../../locales/fr-FR/app-switcher';
import deDE from '../../locales/de-DE/app-switcher';

const locales = { 'en-US': enUS, 'nl-NL': nlNL, 'fr-FR': frFR, 'de-DE': deDE };

const switcherTexts = (locale) => locale.translation.mosa.app_switcher;

describe('app switcher translations', () => {
  const expectedApps = [
    'epicentre',
    'docs',
    'drive',
    'meet',
    'mail',
    'calendar',
    'chat',
    'commander',
    'projects',
  ];

  test.each(Object.keys(locales))('%s has a label and subtitle for every app', (language) => {
    const { apps, ...texts } = switcherTexts(locales[language]);

    expect(Object.keys(apps).sort()).toEqual([...expectedApps].sort());

    expectedApps.forEach((id) => {
      expect(apps[id].label.trim()).not.toBe('');
      expect(apps[id].subtitle.trim()).not.toBe('');
    });

    expect(Object.keys(texts).sort()).toEqual(['jump_to', 'switch_app', 'you_are_in']);
    Object.values(texts).forEach((text) => expect(text.trim()).not.toBe(''));
  });
});
