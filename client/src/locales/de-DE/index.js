import merge from 'lodash/merge';

import login from './login';
import appSwitcher from './app-switcher';

export default {
  language: 'de-DE',
  country: 'de',
  name: 'Deutsch',
  embeddedLocale: merge({}, login, appSwitcher),
};
