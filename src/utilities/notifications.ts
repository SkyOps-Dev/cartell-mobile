// Port of frontend/lib/utilities/notifications.dart (initFirebase; spec 09 §2), called at start-up
// after registerServices, not awaited (index.js, as main.dart's innerMain).
// - Firebase.initializeApp(): already done natively before any JS runs (Android's
//   FirebaseInitProvider, iOS's FirebaseApp.configure() in AppDelegate.swift).
// - A message while the app is open: one with an alert part is shown by the app itself
//   (NotificationApi.showNotification, not awaited); one without only logs.
// - A message while the app is in the background or closed: only logged. RNFB requires this
//   handler to be set at start-up, outside any screen.
// - Firebase's token refresh: stored if it differs, and sent if the user is signed in.
// No getInitialMessage or onMessageOpenedApp: tapping an alert just opens the app, as in Flutter.
// The log lines are main.dart's logger's, which this file uses in Flutter.

import {
  getMessaging,
  onMessage,
  onTokenRefresh,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import type { RemoteMessage } from '@react-native-firebase/messaging';

import { sendFCMToken } from '../services/authManager/checkCreds';
import { NotificationApi } from '../services/notifications';
import { reportUncaughtAsyncError } from '../services/reportError';
import { SecureStorage } from '../services/secureStorage';
import { dartString } from './dartString';
import { getLogger } from './logging';

const log = getLogger('notifications.ts');

export function initFirebase(): void {
  const messaging = getMessaging();
  setBackgroundMessageHandler(messaging, backgroundHandler);
  onMessage(messaging, (message: RemoteMessage) => {
    if (message.notification != null) {
      NotificationApi.showNotification({
        title: message.notification.title,
        body: message.notification.body,
      }).catch(reportUncaughtAsyncError);
      log.i(
        `Message also contained a notification: ${
          message.notification.title ?? ''
        }`,
      );
      log.i(
        `Message also contained a notification: ${
          message.notification.body ?? ''
        }`,
      );
      log.i(
        `Message also contained a notification: ${dartString(
          message.data ?? {},
        )}`,
      );
    } else {
      log.w('No notification in message?');
    }
  });

  // Listen for Firebase token refreshes and update the backend.
  onTokenRefresh(messaging, (newToken: string) => {
    tokenRefreshed(newToken).catch(reportUncaughtAsyncError);
  });
}

async function tokenRefreshed(newToken: string): Promise<void> {
  const oldToken = await SecureStorage.getFCMToken();
  if (newToken === oldToken) {
    return;
  }
  await SecureStorage.setFCMToken(newToken);
  // Only send to backend if user is logged in.
  const accessToken = await SecureStorage.getAccessToken();
  if (accessToken != null) {
    await sendFCMToken();
  }
}

export async function backgroundHandler(message: RemoteMessage): Promise<void> {
  log.i(`Handling a background message: ${dartString(message.messageId)}`);
  log.d(message.data ?? {});
}
