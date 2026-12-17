const Errors = {
  INVALID_OIDC_CONFIGURATION: {
    invalidOidcConfiguration: 'Invalid OIDC configuration',
  },
};

module.exports = {
  exits: {
    invalidOidcConfiguration: {
      responseType: 'serverError',
    },
  },

  async fn() {
    let oidc = null;
    if (sails.hooks.oidc.isActive()) {
      let oidcClient;
      try {
        oidcClient = await sails.hooks.oidc.getClient();
      } catch (error) {
        sails.log.warn(`Error while initializing OIDC client: ${error}`);
        throw Errors.INVALID_OIDC_CONFIGURATION;
      }

      const authorizationUrlParams = {
        scope: sails.config.custom.oidcScopes,
      };

      if (!sails.config.custom.oidcUseDefaultResponseMode) {
        authorizationUrlParams.response_mode = sails.config.custom.oidcResponseMode;
      }

      const endSessionUrl = oidcClient.issuer.end_session_endpoint
        ? oidcClient.endSessionUrl({
            post_logout_redirect_uri: sails.config.custom.oidcPostLogoutRedirectUri,
          })
        : null;

      if (sails.config.custom.frontendSilentLoginEnabled && !endSessionUrl) {
        sails.log.warn(
          'FRONTEND_SILENT_LOGIN_ENABLED is ignored: the OIDC provider has no end-session endpoint',
        );
      }

      oidc = {
        endSessionUrl,
        authorizationUrl: oidcClient.authorizationUrl(authorizationUrlParams),
        isEnforced: sails.config.custom.oidcEnforced,
        // Without an end-session endpoint, logging out leaves the SSO session alive
        // and silent login would sign the user straight back in.
        isSilentLoginEnabled: sails.config.custom.frontendSilentLoginEnabled && !!endSessionUrl,
      };
    }

    return {
      item: {
        oidc,
        allowAllToCreateProjects: sails.config.custom.allowAllToCreateProjects,
        isOrgMode: !!sails.config.custom.organizationIdClaim,
        templateBoards: sails.config.custom.templateBoards,
        theme: sails.config.custom.theme,
        defaultLanguage: sails.config.custom.defaultLanguage,
        supportedLanguages: sails.config.custom.supportedLanguages,
      },
    };
  },
};
