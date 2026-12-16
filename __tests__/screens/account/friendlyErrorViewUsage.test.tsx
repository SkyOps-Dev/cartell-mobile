// Ported from frontend/test/screens/account/friendly_error_view_usage_test.dart. Flutter checks
// the source text; here the same contract is checked on the rendered screen: a failed fetch shows
// FriendlyErrorView, never the error's own text, and an error with no value still shows it.
// - user_feedback.dart: below.
// - edit_phone.dart: __tests__/screens/EditNameAndPhone.test.tsx, "a failed fetch shows the
//   friendly error" (the raw-text guard is there).
// - conditional_view_widget.dart: __tests__/components/ConditionalViewWidget.test.tsx, "renders
//   nothing user-facing when the future throws".

import React from 'react';
import { act, render, screen } from '@testing-library/react-native';

import { UserFeedback } from '../../../src/components/UserFeedback';
import * as reporter from '../../../src/services/reportError';
import { AuthRequestManager } from '../../../src/services/requests/authRequests';
import * as userRequests from '../../../src/services/requests/userRequests';
import { SecureStorage } from '../../../src/services/secureStorage';
import { flush, installFakeServer } from '../../helpers/fakeServer';

async function settle() {
  for (let i = 0; i < 30; i++) {
    await act(flush);
  }
}

const panel = (
  <UserFeedback
    location="Contact Us"
    heading="How'd We Do?"
    placeholder="Let us know what you think of our app!"
    after={() => {}}
  />
);

beforeEach(async () => {
  AuthRequestManager.resetSingleFlightForTesting();
  await SecureStorage.setAccessToken('A');
  await SecureStorage.setRefreshToken('R');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('user_feedback.dart: the error branch uses FriendlyErrorView', () => {
  test('a failed fetch shows the friendly message, reporting 4aec9', async () => {
    const report = jest.spyOn(reporter, 'reportError');
    installFakeServer({
      'GET /maintenance-mode/': { status: 200 },
      'POST /auth/jwt/verify': { status: 200 },
      'GET /auth/users/me/': { status: 500 },
    });
    await render(panel);
    await settle();

    expect(
      screen.getByText('Something went wrong. Please try again.'),
    ).toBeTruthy();
    expect(screen.queryByText("How'd We Do?")).toBeNull();
    const codes = report.mock.calls.map(
      ([e]) => (e as { cause?: string }).cause,
    );
    expect(codes).toContain('Error Code 4aec9:');
  });

  test('an error with no value still shows the friendly view', async () => {
    jest.spyOn(userRequests, 'setUser').mockRejectedValue(undefined);
    await render(panel);
    await settle();

    expect(
      screen.getByText('Something went wrong. Please try again.'),
    ).toBeTruthy();
  });

  test("never shows the error's own text (regression guard)", async () => {
    jest
      .spyOn(userRequests, 'setUser')
      .mockRejectedValue(
        new Error('Instance of NoAccountInformationFoundException'),
      );
    await render(panel);
    await settle();

    expect(screen.queryByText(/Instance of/)).toBeNull();
    expect(screen.queryByText(/NoAccountInformationFoundException/)).toBeNull();
  });
});
