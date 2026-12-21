import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';
import { Button } from '@gouvfr-lasuite/cunningham-react';
import { Icon, LaGaufreV2, LanguagePicker, UserMenu } from '@gouvfr-lasuite/ui-kit';
// eslint-disable-next-line import/no-unresolved -- subpath export
import { GearRounded } from '@gouvfr-lasuite/ui-kit/icons';
import { LagaufreButton } from '../../ui/LaGaufreButton/LaGaufreButton.tsx';

import { getClosestLanguage, getEnabledLocales } from '../../i18n';
import AppSwitcher from '../AppSwitcher';

import NotificationsStep from '../../steps/NotificationsStep';
import usePopup from '../../lib/popup/use-popup';

import styles from './HeaderRight.module.scss';

const { THEME_PREFIX } = window;

// La Gaufre is part of the French government suite branding: only show it for
// the government themes (dsfr/dinum, anct), never for the default (neutral) theme.
const isGovTheme = THEME_PREFIX === 'dsfr' || THEME_PREFIX === 'anct';

const HeaderRight = React.memo(
  ({
    currentUser,
    notifications,
    gaufre,
    appUrls,
    supportedLanguages,
    onLanguageUpdate,
    onNotificationMarkAsRead,
    onSettingsClick,
    onLogin,
    onLogout,
  }) => {
    const { t, i18n } = useTranslation();

    const NotificationsPopover = usePopup(NotificationsStep);

    // UserMenu expects the La Suite user shape, Planka calls these fields name/avatarUrl.
    const menuUser = useMemo(
      () =>
        currentUser && {
          full_name: currentUser.name?.trim() || undefined,
          email: currentUser.email,
          picture: currentUser.avatarUrl,
        },
      [currentUser],
    );

    // Without "detect automatically", which stays in the user settings.
    const languages = useMemo(() => {
      const locales = getEnabledLocales(supportedLanguages);
      const activeLanguage = getClosestLanguage(
        locales.map((locale) => locale.language),
        i18n.resolvedLanguage,
      );

      return locales.map((locale) => ({
        label: locale.name,
        value: locale.language,
        isChecked: locale.language === activeLanguage,
      }));
    }, [supportedLanguages, i18n.resolvedLanguage]);

    return (
      <>
        {currentUser ? (
          <>
            <NotificationsPopover
              items={notifications}
              onMarkAsRead={onNotificationMarkAsRead}
              side="bottom"
              align="center"
            >
              <Button
                variant="tertiary"
                icon={
                  <>
                    <Icon type="outlined" name="notifications" />
                    {notifications.length > 0 && (
                      <span className={styles.notification}>{notifications.length}</span>
                    )}
                  </>
                }
                className={styles.notificationButton}
              />
            </NotificationsPopover>

            <Button
              variant="tertiary"
              icon={<GearRounded />}
              aria-label={t('common.settings')}
              onClick={() => onSettingsClick()}
            />

            {!isGovTheme && <AppSwitcher appUrls={appUrls} />}

            <UserMenu
              user={menuUser}
              logout={() => onLogout()}
              withMobileView={false}
              actions={
                languages.length > 1 ? (
                  <LanguagePicker
                    languages={languages}
                    onChange={onLanguageUpdate}
                    size="small"
                    compact
                  />
                ) : undefined
              }
            />
          </>
        ) : (
          <Button color="brand" variant="tertiary" onClick={onLogin}>
            {t('action.logIn')}
          </Button>
        )}

        {isGovTheme && gaufre?.variant === 'dinum' && (
          <LaGaufreV2 widgetPath={gaufre.widgetPath} apiUrl={gaufre.apiUrl} />
        )}
        {isGovTheme && gaufre?.variant === 'anct' && (
          <LagaufreButton apiUrl={gaufre.apiUrl} widgetPath={gaufre.widgetPath} />
        )}
      </>
    );
  },
);

HeaderRight.propTypes = {
  currentUser: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  notifications: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  appUrls: PropTypes.objectOf(PropTypes.string),
  supportedLanguages: PropTypes.arrayOf(PropTypes.string),
  gaufre: PropTypes.shape({
    variant: PropTypes.oneOf(['dinum', 'anct']).isRequired,
    apiUrl: PropTypes.string.isRequired,
    widgetPath: PropTypes.string.isRequired,
  }),
  onSettingsClick: PropTypes.func.isRequired,
  onLanguageUpdate: PropTypes.func.isRequired,
  onLogin: PropTypes.func.isRequired,
  onLogout: PropTypes.func.isRequired,
  onNotificationMarkAsRead: PropTypes.func.isRequired,
};

HeaderRight.defaultProps = {
  gaufre: undefined,
  appUrls: undefined,
  supportedLanguages: undefined,
};

export default HeaderRight;
