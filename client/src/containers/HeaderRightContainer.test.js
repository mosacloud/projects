import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';

import EntryActionTypes from '../constants/EntryActionTypes';
import HeaderRightContainer from './HeaderRightContainer';

global.IS_REACT_ACT_ENVIRONMENT = true;

let mockProps;

jest.mock('../components/HeaderRight', () => (props) => {
  mockProps = props;
  return null;
});

jest.mock('../selectors', () => ({
  selectCurrentUser: () => null,
  selectNotificationsForCurrentUser: () => [],
  selectConfig: () => ({}),
}));

describe('HeaderRightContainer', () => {
  test('logs out without passing the click event on', async () => {
    const dispatch = jest.fn();
    const state = {};
    const store = { getState: () => state, subscribe: () => () => {}, dispatch };
    const root = createRoot(document.createElement('div'));

    await act(async () => {
      root.render(
        <Provider store={store}>
          <HeaderRightContainer />
        </Provider>,
      );
    });

    mockProps.onLogout({ type: 'click' });

    expect(dispatch).toHaveBeenCalledWith({
      type: EntryActionTypes.LOGOUT,
      payload: { invalidateAccessToken: undefined },
    });

    await act(async () => root.unmount());
  });
});
