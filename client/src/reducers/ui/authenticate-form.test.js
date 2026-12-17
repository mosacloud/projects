import reducer from './authenticate-form';
import { LOCATION_CHANGE_HANDLE } from '../../lib/redux-router';
import ActionTypes from '../../constants/ActionTypes';

jest.mock('../../constants/Paths', () => ({
  __esModule: true,
  default: { OIDC_CALLBACK: '/oidc-callback' },
}));

const arriveOnCallback = (state) =>
  reducer(state, {
    type: LOCATION_CHANGE_HANDLE,
    payload: { location: { pathname: '/oidc-callback' } },
  });

describe('authenticate form after an OIDC callback', () => {
  test('is submitting while the callback is processed', () => {
    expect(arriveOnCallback(undefined).isSubmittingUsingOidc).toBe(true);
  });

  test('a silent failure releases the sign-in button without showing an error', () => {
    const state = reducer(arriveOnCallback(undefined), {
      type: ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE,
      payload: {},
    });

    expect(state.isSubmittingUsingOidc).toBe(false);
    expect(state.error).toBeNull();
  });

  test('a silent failure does not clear an error that is already shown', () => {
    const error = new Error('earlier failure');
    const state = reducer(
      { ...arriveOnCallback(undefined), error },
      { type: ActionTypes.USING_OIDC_AUTHENTICATE__SILENT_FAILURE, payload: {} },
    );

    expect(state.error).toBe(error);
  });
});
