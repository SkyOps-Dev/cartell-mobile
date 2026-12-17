// Sentry.captureException, Sentry.captureMessage, Sentry.captureFeedback and Sentry.addBreadcrumb,
// as the Flutter app calls them. Every call site passes the same exception and "Error Code xxxxx:"
// marker (or the same message, context and breadcrumb) as the Flutter app; the error's text in
// Sentry is Flutter's too (sentry.ts beforeSend). Sentry starts in index.js (initSentry). The
// developer log, and its lines in a report's trail, are utilities/logging.ts.

import * as Sentry from '@sentry/react-native';
import type { SeverityLevel } from '@sentry/react-native';

/** Sentry.captureException(error). */
export function reportError(error: unknown): void {
  Sentry.captureException(error);
}

/**
 * An error the Flutter framework catches and hands to FlutterError.onError (a build or a gesture
 * callback), which Sentry's FlutterError handler reports: unhandled, at level fatal
 * (markAutomaticallyCollectedErrorsAsFatal). Flutter keeps running after it, and so does this,
 * since nothing is thrown.
 */
export function reportUncaughtFlutterError(error: unknown): void {
  reportUncaught(error, { type: 'FlutterError', handled: false });
}

/**
 * An error Flutter leaves uncaught in async code: a Future nobody awaits, a plain Bloc's handler
 * (bloc 8.1.4 rethrows after onError), a stream or timer callback, an Error that passes an
 * `on Exception` clause. sentry_flutter 8.14.2 reports it through PlatformDispatcher.onError:
 * level fatal, and handled, since the app sets no handler of its own (`?? true`). Flutter keeps
 * running after it, and so does this. An unhandled promise that nothing here reports is mapped
 * the same way in sentry.ts beforeSend.
 */
export function reportUncaughtAsyncError(error: unknown): void {
  reportUncaught(error, { type: 'PlatformDispatcher.onError', handled: true });
}

function reportUncaught(
  error: unknown,
  mechanism: { type: string; handled: boolean },
): void {
  Sentry.withScope(scope => {
    scope.setLevel('fatal');
    scope.addEventProcessor(event => {
      const values = event.exception?.values;
      const reported = values?.[values.length - 1];
      if (reported) {
        reported.mechanism = mechanism;
      }
      return event;
    });
    Sentry.captureException(error);
  });
}

/** Sentry.captureMessage(message, level: info) with `contexts` set on its scope. */
export function reportMessage(
  message: string,
  contexts: Record<string, Record<string, unknown>> = {},
): void {
  Sentry.withScope(scope => {
    for (const [name, context] of Object.entries(contexts)) {
      scope.setContext(name, context);
    }
    Sentry.captureMessage(message, 'info');
  });
}

/**
 * Dart's `value.runtimeType.toString()`, for the breadcrumbs that record a message's or an
 * error's type: the class name (kept in release bundles: metro.config.js), or an exception's own
 * name where its class is generated (exceptions.ts).
 */
export function runtimeTypeName(value: unknown): string {
  if (value instanceof Error && value.name !== 'Error') {
    return value.name;
  }
  if (value !== null && typeof value === 'object') {
    return value.constructor?.name || 'Object';
  }
  return typeof value;
}

/** Sentry.addBreadcrumb(Breadcrumb(category, message, data, level)). */
export function reportBreadcrumb(breadcrumb: {
  category: string;
  message: string;
  data?: Record<string, unknown>;
  level: SeverityLevel;
}): void {
  Sentry.addBreadcrumb(breadcrumb);
}

/**
 * Sentry.captureFeedback(SentryFeedback(message, contactEmail, name)): the feedback panel's Submit
 * (components/user_feedback.dart). It goes to Sentry's User Feedback, not to Cartell's server.
 */
export function captureFeedback(feedback: {
  message: string;
  contactEmail: string;
  name: string;
}): void {
  Sentry.captureFeedback({
    message: feedback.message,
    email: feedback.contactEmail,
    name: feedback.name,
  });
}
