// Port of frontend/lib/main.dart's SentryFlutter.init (sentry_flutter 8.14.2; spec 03 §2), with
// @sentry/react-native. The options are Flutter's, and so are the library defaults this app relies
// on, where the two libraries' defaults differ:
// - environment: the env file's envIdentifier, as at startup (the Debug menu's server switch does
//   not change it, as in Flutter); dsn: its sentryPublicKey (empty: nothing is sent).
// - Release and dist come from the native side: `<package>@<version>+<build>` and the build.
// - Performance: 20% of sessions in release builds, all in debug; profiling on iOS only, as
//   sentry_flutter profiles only there.
// - Android's "app not responding" reports are off (sentry_flutter's anrEnabled defaults false):
//   the `io.sentry.anr.enable` entry in AndroidManifest.xml, which the Android SDK reads before
//   these options. iOS app hang tracking is on.
// - No IP address or device name (sendDefaultPii false); the user is never set (quirk Q44).
// - Error screenshots, with every text and image masked (the QR camera is masked too:
//   QrScanner.tsx).
// - The app's API calls are left alone: Flutter's http client is not wrapped in Sentry, so it
//   adds no tracing headers and records no request breadcrumbs. The React Native library does
//   both by default; both are switched off here.
// - Console lines are not recorded by the library either (its default records every one, in
//   every build): the app's log lines reach the trail through utilities/logging.ts, in release
//   builds only, as sentry_flutter's debugPrint breadcrumbs do.
// - The tag framework: react-native (decision D9), so RN and Flutter events can be told apart.
// - beforeSend: Flutter's header scrub, and the exception's text as Flutter's Sentry reports it
//   (its toString(): "Instance of '<class>'" for the app's exceptions that declare none). An
//   unhandled promise, RN's counterpart of Flutter's uncaught async error, is reported as
//   sentry_flutter reports that one: mechanism PlatformDispatcher.onError, level fatal (the
//   library's own is onunhandledrejection, level error; both count as handled).
//
// Sentry.wrap (index.js) adds the touch breadcrumbs that Flutter's SentryWidget records.

import * as Sentry from '@sentry/react-native';
import type { ErrorEvent } from '@sentry/react-native';
import { Platform } from 'react-native';
import { getEnvironmentName, sentryPublicId } from '../config/environment';
import { routeDebugPrintToSentry } from '../utilities/logging';
import { dartToString } from './exceptions';

export function initSentry(): void {
  // kReleaseMode ? 0.2 : 1.0
  const sampleRate = __DEV__ ? 1.0 : 0.2;
  Sentry.init({
    dsn: sentryPublicId,
    environment: getEnvironmentName(),
    tracesSampleRate: sampleRate,
    profilesSampleRate: Platform.OS === 'ios' ? sampleRate : undefined,
    enableAppHangTracking: true,
    attachStacktrace: true,
    attachThreads: true,
    sendDefaultPii: false,
    debug: __DEV__,
    attachScreenshot: true,
    screenshot: { maskAllText: true, maskAllImages: true },
    tracePropagationTargets: [],
    integrations: [
      Sentry.breadcrumbsIntegration({
        console: false,
        fetch: false,
        xhr: false,
      }),
      Sentry.reactNativeTracingIntegration({
        traceFetch: false,
        traceXHR: false,
      }),
    ],
    initialScope: { tags: { framework: 'react-native' } },
    beforeSend,
  });
  routeDebugPrintToSentry();
}

/** main.dart's beforeSend, plus the exception text Flutter's Sentry would have sent. */
export function beforeSend(
  event: ErrorEvent,
  hint: { originalException?: unknown },
): ErrorEvent {
  try {
    const headers = event.request?.headers;
    if (headers) {
      for (const key of Object.keys(headers)) {
        const lower = key.toLowerCase();
        if (lower === 'authorization' || lower === 'cookie') {
          headers[key] = '[Filtered]';
        }
      }
    }
    const text = dartToString(hint.originalException);
    const values = event.exception?.values;
    const reported = values?.[values.length - 1];
    if (reported?.mechanism?.type === 'onunhandledrejection') {
      reported.mechanism = {
        type: 'PlatformDispatcher.onError',
        handled: true,
      };
      event.level = 'fatal';
    }
    if (text !== undefined && reported) {
      reported.value = text;
    }
  } catch {
    // Flutter's beforeSend swallows its own errors and sends the event as it was.
  }
  return event;
}
