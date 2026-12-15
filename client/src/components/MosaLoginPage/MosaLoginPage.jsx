import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import '@fontsource/open-sans/400.css';
import '@fontsource/open-sans/500.css';
import '@fontsource/open-sans/600.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';

import i18n, { resolveLanguage } from '../../i18n';
import { AlertIcon, ArrowRight, ChevronDown, EuStars, GlobeIcon } from './MosaLoginPage.icons';
import getLoginErrorKey from './get-login-error-key';

import './MosaLoginPage.scss';

const LANGUAGES = [
  { code: 'en', value: 'en-US', label: 'EN' },
  { code: 'nl', value: 'nl-NL', label: 'NL' },
  { code: 'fr', value: 'fr-FR', label: 'FR' },
  { code: 'de', value: 'de-DE', label: 'DE' },
];

const ACCENT_DOTS = [
  { left: '64px', top: 'calc(50% - 160px)', size: 4, opacity: 0.5 },
  { left: '256px', top: 'calc(50% - 224px)', size: 12, opacity: 0.7 },
  { left: '64px', top: 'calc(50% + 96px)', size: 5, opacity: 0.55 },
  { left: '192px', top: 'calc(50% + 224px)', size: 6, opacity: 0.55 },
  { left: '384px', top: 'calc(50% + 160px)', size: 4, opacity: 0.4 },
];

function LanguageSelector() {
  const { t, i18n: i18nInstance } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const listId = useId();

  const currentLang = useMemo(() => {
    const code = i18nInstance.language?.split(/[-_]/)[0] || 'en';

    return LANGUAGES.find((language) => language.code === code) || LANGUAGES[0];
  }, [i18nInstance.language]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    // focusin, not blur: Safari does not focus a button on click, so a blur
    // handler would close the list before the click on an option registers.
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('focusin', handleOutside);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('focusin', handleOutside);
    };
  }, []);

  // The core locale is loaded on demand: switching only the i18next language
  // would show the login strings in the new language but leave the rest in English.
  const handleSelect = useCallback(async (language) => {
    setIsOpen(false);
    // The option that had focus is unmounted by closing the list.
    buttonRef.current?.focus();

    try {
      await i18n.loadCoreLocale(language.value);
      await i18n.changeLanguage(resolveLanguage(language.value));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error changing language', error);
    }
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && isOpen) {
      setIsOpen(false);
      buttonRef.current?.focus();
    }
  };

  return (
    // The keydown handler only closes the dropdown; the interactive elements inside are real buttons.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="mosa-login__lang-container" ref={ref} onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        className="mosa-login__lang-button"
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-label={`${t('mosa.login.change_language')}: ${currentLang.label}`}
      >
        <GlobeIcon />
        <span>{currentLang.label}</span>
        <ChevronDown rotated={isOpen} />
      </button>
      {isOpen && (
        <div className="mosa-login__lang-dropdown" id={listId}>
          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              className={`mosa-login__lang-option ${
                currentLang.code === language.code ? 'mosa-login__lang-option--selected' : ''
              }`}
              onClick={() => handleSelect(language)}
              type="button"
              lang={language.code}
              aria-current={currentLang.code === language.code ? 'true' : undefined}
            >
              {language.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const MosaLoginPage = React.memo((props) => {
  const { error, isSubmittingUsingOidc, onAuthenticateUsingOidc, onMessageDismiss } = props;
  const { t } = useTranslation();

  const handleSignInClick = () => {
    onMessageDismiss();
    onAuthenticateUsingOidc();
  };

  const errorKey = getLoginErrorKey(error);

  const pageTitle = t('mosa.login.page_title');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = pageTitle;

    return () => {
      document.title = previousTitle;
    };
  }, [pageTitle]);

  return (
    <div className="mosa-login">
      <div className="mosa-login__brand-panel">
        <div className="mosa-login__gradient-base" />
        <div className="mosa-login__grid-overlay" />

        {ACCENT_DOTS.map(({ left, top, size, opacity }) => (
          <div
            key={`${left}-${top}`}
            className="mosa-login__accent-dot"
            style={{
              left,
              top,
              width: `${size}px`,
              height: `${size}px`,
              background: `rgba(255, 255, 255, ${opacity})`,
            }}
          />
        ))}

        <div className="mosa-login__brand-content">
          <img src="/logos/mosa-cloud-logo-white.svg" alt="mosa.cloud" />
        </div>

        <div className="mosa-login__brand-footer">
          <div className="mosa-login__eu-flag">
            <EuStars />
          </div>
          <span>{t('mosa.login.built_in_eu')}</span>
        </div>
      </div>

      <div className="mosa-login__form-panel">
        <div className="mosa-login__lang-wrapper">
          <LanguageSelector />
        </div>

        <div className="mosa-login__mobile-accents" />

        <div className="mosa-login__mobile-header">
          <img src="/logos/mosa-cloud-logo.svg" alt="mosa.cloud" />
          <div className="mosa-login__mobile-header-lang-slot">
            <LanguageSelector />
          </div>
        </div>

        <div className="mosa-login__form-container">
          <div className="mosa-login__form-header">
            <p className="mosa-login__eyebrow">{t('mosa.login.product_description')}</p>
            <h2>
              {t('mosa.login.welcome_to')}{' '}
              <span className="mosa-login__product-highlight">Projects</span>
            </h2>
          </div>

          <div className="mosa-login__divider" />

          {errorKey && (
            <div className="mosa-login__error" role="alert">
              <AlertIcon />
              <span>{t(errorKey)}</span>
            </div>
          )}

          <div className="mosa-login__actions">
            <button
              className="mosa-login__primary-button"
              onClick={handleSignInClick}
              type="button"
              disabled={isSubmittingUsingOidc}
              aria-busy={isSubmittingUsingOidc}
            >
              <span>{t('mosa.login.sign_in_button')}</span>
              <ArrowRight />
            </button>
          </div>

          <p className="mosa-login__signup-prompt">
            {t('mosa.login.no_account')}{' '}
            <a href="mailto:hi@mosa.cloud">{t('mosa.login.contact_us')}</a>
          </p>
        </div>

        <div className="mosa-login__mobile-footer">
          <div className="mosa-login__mobile-eu-flag">
            <EuStars />
          </div>
          <span>{t('mosa.login.built_in_eu')}</span>
        </div>
      </div>
    </div>
  );
});

MosaLoginPage.propTypes = {
  // eslint-disable-next-line react/forbid-prop-types
  error: PropTypes.object,
  isSubmittingUsingOidc: PropTypes.bool,
  onAuthenticateUsingOidc: PropTypes.func.isRequired,
  onMessageDismiss: PropTypes.func.isRequired,
};

MosaLoginPage.defaultProps = {
  error: null,
  isSubmittingUsingOidc: false,
};

export default MosaLoginPage;
