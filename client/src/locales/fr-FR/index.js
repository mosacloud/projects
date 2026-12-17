import merge from 'lodash/merge';

import login from './login';
import appSwitcher from './app-switcher';

export default {
  language: 'fr-FR',
  country: 'fr',
  name: 'Français',
  embeddedLocale: merge({}, login, appSwitcher),
};
