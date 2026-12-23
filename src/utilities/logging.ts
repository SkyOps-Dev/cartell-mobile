// Port of frontend/lib/utilities/logging.dart (logger 2.7.0), with constants.dart's LOG_LEVEL and
// SHOULD_LOG, and of Flutter's debugPrint as this app's Sentry set-up changes it.
//
// Each file names its logger after itself: `const log = getLogger('authRequests.ts')`. (Not Flutter's
// names, such as request.dart: the developer's choice, 2026-12-23, so a line leads to the file that
// wrote it.) A line reads "12/16/2026 19:05:21.123 - authRequests.ts - INFO - <message>", the
// message as Dart's toString() prints it (dartString.ts), the time in the phone's time zone.
//
// - Debug builds keep info and above (LOG_LEVEL) and print them to the console: Metro, and logcat
//   under ReactNativeJS, where Flutter's go under "flutter". Sentry records none of them: sentry_flutter
//   records printed lines only inside its own zone, which it does not use on Android or iOS.
// - Release builds keep warnings and errors only, since info lines carry FCM tokens, sign-in tokens
//   and server responses. Once Sentry has started they are never printed: sentry_flutter's
//   DebugPrintIntegration turns every debugPrint into a breadcrumb (category console, type debug,
//   level debug) instead, so they show only in the trail of a Sentry report. It does so with an
//   empty DSN too, where the breadcrumb goes nowhere. Before Sentry starts (the start-up lines in
//   index.js) and where it never does (a push handled with the app closed), they print, as
//   Flutter's do.
// - Debug-level lines are below both cut-offs and never print, as in Flutter.
// RN's Sentry would also record every console line as a breadcrumb; sentry.ts switches that off,
// so this is the only path, as debugPrint is Flutter's.
//
// As in logger, a line below the cut-off is dropped before it is formatted. The filter's whitelist
// and blacklist are both empty in Flutter, so they are left out.

import * as Sentry from '@sentry/react-native';
import { dartString } from './dartString';

/** logger's Level values. */
enum Level {
  debug = 2000,
  info = 3000,
  warning = 4000,
  error = 5000,
}

const LEVEL_NAMES: Record<Level, string> = {
  [Level.debug]: 'DEBUG',
  [Level.info]: 'INFO',
  [Level.warning]: 'WARNING',
  [Level.error]: 'ERROR',
};

// constants.dart
const LOG_LEVEL = Level.info;
const SHOULD_LOG = true;

/** kReleaseMode ? Level.warning : LOG_LEVEL */
const effectiveLogLevel = __DEV__ ? LOG_LEVEL : Level.warning;

let printsToSentry = false;
let silenced = false;

/** For tests only: Jest runs as a debug build, and every request would print its response. */
export function silenceLogForTesting(): void {
  silenced = true;
}

/** Whether developer-only traces (pairingLog.ts) run: debug builds, and not under Jest. */
export function isDebugLogOn(): boolean {
  return __DEV__ && !silenced;
}

/** sentry_flutter's DebugPrintIntegration, which SentryFlutter.init installs in release builds. */
export function routeDebugPrintToSentry(): void {
  if (!__DEV__) {
    printsToSentry = true;
  }
}

/**
 * Flutter's debugPrint under sentry_flutter: printed, or a Sentry breadcrumb in a release build
 * once Sentry has started.
 */
export function debugPrint(message: string): void {
  if (silenced) {
    return;
  }
  if (!printsToSentry) {
    console.log(message);
    return;
  }
  Sentry.addBreadcrumb({
    category: 'console',
    type: 'debug',
    level: 'debug',
    message,
  });
}

export class Logger {
  constructor(readonly name: string) {}

  d(message: unknown): void {
    this.log(Level.debug, message);
  }

  i(message: unknown): void {
    this.log(Level.info, message);
  }

  w(message: unknown): void {
    this.log(Level.warning, message);
  }

  e(message: unknown): void {
    this.log(Level.error, message);
  }

  private log(level: Level, message: unknown): void {
    if (level < effectiveLogLevel || !SHOULD_LOG) {
      return;
    }
    debugPrint(
      `${timestamp()} - ${this.name} - ${LEVEL_NAMES[level]} - ${dartString(
        message,
      )}`,
    );
  }
}

export function getLogger(name: string): Logger {
  return new Logger(name);
}

/** DateFormat('MM/dd/yyyy HH:mm:ss.SSS').format(DateTime.now()) */
function timestamp(): string {
  const now = new Date();
  const pad = (value: number, width = 2) => String(value).padStart(width, '0');
  return (
    `${pad(now.getMonth() + 1)}/${pad(now.getDate())}/${pad(
      now.getFullYear(),
      4,
    )} ` +
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
      now.getSeconds(),
    )}.` +
    pad(now.getMilliseconds(), 3)
  );
}
