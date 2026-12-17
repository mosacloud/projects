import merge from 'lodash/merge';

import login from './login';
import appSwitcher from './app-switcher';

export default {
  language: 'nl-NL',
  country: 'nl',
  name: 'Nederlands',
  embeddedLocale: merge({}, login, appSwitcher),
};
