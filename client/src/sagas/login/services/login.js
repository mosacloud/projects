import { nanoid } from 'nanoid';
import { call, put, select } from 'redux-saga/effects';
import { replace } from '../../../lib/redux-router';

import selectors from '../../../selectors';
import actions from '../../../actions';
import api from '../../../api';
import i18n, { resolveLanguage } from '../../../i18n';
import { setAccessToken, setIdToken } from '../../../utils/access-token-storage';
import matchPaths from '../../../utils/match-paths';
import {
  allowSilentLogin,
  claimSilentLoginAttempt,
  isSilentLoginSuppressed,
} from '../../../utils/silent-login';
import Paths from '../../../constants/Paths';

const FLOW_KEY_PREFIX = 'oidc-flow:';
const FLOW_MAX_AGE = 60 * 60 * 1000;

const isFlowExpired = (flow) => Date.now() - flow.startedAt > FLOW_MAX_AGE;

const parseFlow = (value) => {
  try {
    const flow = JSON.parse(value);
    return flow && typeof flow.startedAt === 'number' ? flow : null;
  } catch {
    return null;
  }
};

// Keyed by state, so the callback can land in any tab and parallel sign-ins do not overwrite each other.
const saveFlow = (state, flow) => {
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith(FLOW_KEY_PREFIX))
    .forEach((key) => {
      const stored = parseFlow(window.localStorage.getItem(key));

      if (!stored || isFlowExpired(stored)) {
        window.localStorage.removeItem(key);
      }
    });

  window.localStorage.setItem(
    `${FLOW_KEY_PREFIX}${state}`,
    JSON.stringify({ ...flow, startedAt: Date.now() }),
  );
};

const takeFlow = (state) => {
  if (state === null) {
    return null;
  }

  const key = `${FLOW_KEY_PREFIX}${state}`;
  const flow = parseFlow(window.localStorage.getItem(key));
  window.localStorage.removeItem(key);

  return flow && !isFlowExpired(flow) ? flow : null;
};

const redirectToOidc = (oidcConfig, { isSilent = false } = {}) => {
  const state = nanoid();
  const nonce = nanoid();
  saveFlow(state, { nonce, isSilent });

  let redirectUrl = `${oidcConfig.authorizationUrl}`;
  redirectUrl += `&state=${encodeURIComponent(state)}`;
  redirectUrl += `&nonce=${encodeURIComponent(nonce)}`;

  if (isSilent) {
    redirectUrl += '&prompt=none';
  }

  window.location.href = redirectUrl;
};

export function* initializeLogin() {
  const { item: config } = yield call(api.getConfig); // TODO: handle error

  if (config && config.defaultLanguage) {
    yield call(i18n.changeLanguage, resolveLanguage(config.defaultLanguage));
  }

  yield call(i18n.loadCoreLocale);

  yield put(actions.initializeLogin(config));

  // initializeLogin runs on every path of a logged-out visitor, but only the login page may start the attempt.
  if (
    config &&
    config.oidc &&
    config.oidc.isSilentLoginEnabled &&
    matchPaths(window.location.pathname, [Paths.LOGIN]) &&
    claimSilentLoginAttempt()
  ) {
    try {
      yield call(redirectToOidc, config.oidc, { isSilent: true });
    } catch {
      // storage broke after the cooldown was claimed: stay on the login page, which still works
    }
  }
}

export function* authenticate(data) {
  yield put(actions.authenticate(data));

  let accessToken;
  try {
    ({ item: accessToken } = yield call(api.createAccessToken, data));
  } catch (error) {
    yield put(actions.authenticate.failure(error));
    return;
  }

  yield call(setAccessToken, accessToken);
  yield call(allowSilentLogin);
  yield put(actions.authenticate.success(accessToken));
}

export function* authenticateUsingOidc() {
  const oidcConfig = yield select(selectors.selectOidcConfig);

  yield call(redirectToOidc, oidcConfig);
}

export function* authenticateUsingOidcCallback() {
  const params = new URLSearchParams(window.location.hash.substring(1) || window.location.search);

  const flow = takeFlow(params.get('state'));
  const isSilent = flow !== null && flow.isSilent;

  yield put(replace(Paths.LOGIN));

  // A logout in another tab happened while this silent attempt was away.
  if (isSilentLoginSuppressed() && isSilent) {
    yield put(actions.authenticateUsingOidc.silentFailure());
    return;
  }

  if (params.get('error') !== null) {
    // Like the other apps, an error response to a silent attempt just leaves the user on the login page.
    if (isSilent) {
      yield put(actions.authenticateUsingOidc.silentFailure());
      return;
    }

    yield put(
      actions.authenticateUsingOidc.failure(
        new Error(
          `OIDC Authorization error: ${params.get('error')}: ${params.get('error_description')}`,
        ),
      ),
    );
    return;
  }

  const code = params.get('code');
  if (code === null) {
    yield put(
      actions.authenticateUsingOidc.failure(new Error('Invalid OIDC response: no code parameter')),
    );
    return;
  }

  if (flow === null) {
    yield put(
      actions.authenticateUsingOidc.failure(
        new Error('Unable to process OIDC response: state mismatch'),
      ),
    );
    return;
  }

  let accessToken;
  let idToken;
  try {
    ({
      item: { accessToken, idToken },
    } = yield call(api.exchangeForAccessTokenUsingOidc, {
      code,
      nonce: flow.nonce,
    }));
  } catch (error) {
    yield put(actions.authenticateUsingOidc.failure(error));
    return;
  }

  // A logout in another tab may have happened while the code was being exchanged.
  if (isSilent && isSilentLoginSuppressed()) {
    yield put(actions.authenticateUsingOidc.silentFailure());
    return;
  }

  yield call(setAccessToken, accessToken);
  yield call(setIdToken, idToken);
  yield call(allowSilentLogin);
  yield put(actions.authenticateUsingOidc.success(accessToken));
}

export function* clearAuthenticateError() {
  yield put(actions.clearAuthenticateError());
}

export default {
  initializeLogin,
  authenticate,
  authenticateUsingOidc,
  authenticateUsingOidcCallback,
  clearAuthenticateError,
};
