import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Button } from '@gouvfr-lasuite/cunningham-react';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';

import styles from './AppSwitcher.module.scss';

const CURRENT_APP_ID = 'projects';

// Icons, colours and ids are shared by every Mosa app, so keep them in sync with the others.
// Projects has no product gradient in the brand set yet and wears the brand gradient, with its own
// logomark as icon.
const APP_META = {
  epicentre: { icon: '/images/icons/epicentre-icon.svg', color: '#0284C7', gradientEnd: '#0443F2' },
  docs: { icon: '/images/icons/file-icon.svg', color: '#06B6D4', gradientEnd: '#0891B2' },
  drive: { icon: '/images/icons/folder-icon.svg', color: '#F2AF05', gradientEnd: '#D97706' },
  meet: { icon: '/images/icons/camera-icon.svg', color: '#00B574', gradientEnd: '#059669' },
  mail: { icon: '/images/icons/mail-icon.svg', color: '#F8497B', gradientEnd: '#A0033A' },
  calendar: { icon: '/images/icons/calendar-icon.svg', color: '#A78BFA', gradientEnd: '#6D3FDE' },
  chat: { icon: '/images/icons/chat-icon.svg', color: '#FA7108', gradientEnd: '#C2410C' },
  commander: { icon: '/images/icons/commander-icon.svg', color: '#0284C7', gradientEnd: '#0064C8' },
  [CURRENT_APP_ID]: { icon: '/oss/light/logomark.svg', color: '#0284C7', gradientEnd: '#0064C8' },
};

// The dots of the trigger are the same in every Mosa app, whichever one is current.
const DOT_ORDER = ['epicentre', 'drive', 'meet', 'mail', 'calendar', 'chat', 'commander'];
const DOTS = [...DOT_ORDER, DOT_ORDER[0], DOT_ORDER[1]];

const NAV_ORDER = ['epicentre', 'docs', 'drive', 'meet', 'mail', 'calendar', 'chat', 'commander'];

function AppIcon({ id, size }) {
  const { icon, color, gradientEnd } = APP_META[id];

  return (
    <span
      className={styles.icon}
      style={{
        '--icon-from': color,
        '--icon-to': gradientEnd,
        width: size,
        height: size,
        borderRadius: size <= 36 ? 9 : 12,
      }}
    >
      <img src={icon} alt="" width={size * 0.45} height={size * 0.45} />
    </span>
  );
}

AppIcon.propTypes = {
  id: PropTypes.string.isRequired,
  size: PropTypes.number.isRequired,
};

const AppSwitcher = React.memo(({ appUrls = {} }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  const jumpTo = NAV_ORDER.filter((id) => appUrls[id]);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        close();
      }
    };

    const handleKeyDown = (event) => {
      // Something else (a modal, a popover) may already have used this Escape
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }

      const hadFocus = rootRef.current?.contains(document.activeElement);

      close();

      if (hadFocus) {
        // The panel (and the focused link) is gone after this render, so hand the focus back
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, close]);

  // A new-tab click leaves this page as it is, so the panel stays open for the next app
  const handleLinkClick = (event) => {
    const opensInNewTab = event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;

    if (!opensInNewTab) {
      close();
    }
  };

  if (jumpTo.length === 0) {
    return null;
  }

  return (
    <div ref={rootRef} className={styles.wrapper}>
      <Button
        ref={triggerRef}
        color="brand"
        variant="tertiary"
        aria-label={t('mosa.app_switcher.switch_app')}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen((value) => !value)}
        icon={
          <span className={styles.triggerGrid} aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 18 18">
              {DOTS.map((id, index) => (
                <circle
                  // eslint-disable-next-line react/no-array-index-key
                  key={index}
                  cx={3 + (index % 3) * 6}
                  cy={3 + Math.floor(index / 3) * 6}
                  r={2}
                  fill={APP_META[id].color}
                />
              ))}
            </svg>
          </span>
        }
      />
      {isOpen && (
        <nav
          id={panelId}
          className={styles.panel}
          style={{ '--panel-tint': APP_META[CURRENT_APP_ID].color }}
          aria-label={t('mosa.app_switcher.switch_app')}
        >
          <div className={styles.current}>
            <AppIcon id={CURRENT_APP_ID} size={44} />
            <div className={styles.currentText}>
              <span className={styles.sectionLabel}>{t('mosa.app_switcher.you_are_in')}</span>
              <span className={styles.currentName}>
                {t(`mosa.app_switcher.apps.${CURRENT_APP_ID}.label`)}
              </span>
            </div>
          </div>
          <div className={styles.divider} />
          <span className={`${styles.sectionLabel} ${styles.jumpLabel}`}>
            {t('mosa.app_switcher.jump_to')}
          </span>
          <div className={styles.grid}>
            {jumpTo.map((id) => (
              <a key={id} href={appUrls[id]} className={styles.app} onClick={handleLinkClick}>
                <AppIcon id={id} size={36} />
                <span className={styles.appInfo}>
                  <span className={styles.appLabel}>{t(`mosa.app_switcher.apps.${id}.label`)}</span>
                  <span className={styles.appSubtitle}>
                    {t(`mosa.app_switcher.apps.${id}.subtitle`)}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
});

AppSwitcher.propTypes = {
  appUrls: PropTypes.objectOf(PropTypes.string),
};

AppSwitcher.defaultProps = {
  appUrls: {},
};

export default AppSwitcher;
