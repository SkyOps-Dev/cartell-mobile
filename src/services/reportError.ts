// Stand-ins for Sentry.captureException and Sentry.captureMessage. Every call site already passes
// the same exception and "Error Code xxxxx:" marker (or the same message and context) as the
// Flutter app.
// PORT-GAP: connect these functions to Sentry.captureException, Sentry.captureMessage and
// Sentry.captureFeedback.
// PORT-GAP: the developer log (utilities/logging.dart). The ported files leave out Flutter's
// log lines so far; they go back in, file by file, when logging is ported.

// Logged, not warned: Sentry reports silently, and a console.warn would put React Native's debug
// warning box on screen, which the Flutter app never shows.
export function reportError(error: unknown): void {
  if (__DEV__) {
    console.log('[reportError]', String(error));
  }
}

/** Sentry.captureMessage(message, level: info) with `contexts` set on its scope. */
export function reportMessage(
  message: string,
  contexts: Record<string, Record<string, unknown>> = {},
): void {
  if (__DEV__) {
    console.log('[reportMessage]', message, JSON.stringify(contexts));
  }
}

/**
 * Sentry.captureFeedback(SentryFeedback(message, contactEmail, name)): the feedback panel's Submit
 * (components/user_feedback.dart). It goes to Sentry's user feedback, not to Cartell's server.
 */
export function captureFeedback(feedback: {
  message: string;
  contactEmail: string;
  name: string;
}): void {
  if (__DEV__) {
    console.log('[captureFeedback]', JSON.stringify(feedback));
  }
}
