// Ports of the exception classes the app throws and reports (utilities/Exceptions/*,
// services/requests/exceptions.dart; spec 03 §3). Each carries the same name and `cause`, so the
// "Error Code xxxxx:" markers reach the error reporter unchanged. Add classes as parts need them.

export class CodedException extends Error {
  constructor(name: string, readonly cause: string) {
    super(cause);
    this.name = name;
  }

  /**
   * The Dart class's toString(), which is what Flutter's Sentry reports as the error's text and
   * what a screen shows with `e.toString()`. Most of the app's exception classes declare none, so
   * Object's "Instance of '<class>'": the "Error Code xxxxx:" never reaches the text.
   */
  dartToString(): string {
    return `Instance of '${this.name}'`;
  }
}

const coded = (name: string) =>
  class extends CodedException {
    constructor(cause: string) {
      super(name, cause);
    }
  };

/** A class whose Dart toString() is `<class>: <cause>`. */
const describedCoded = (name: string) =>
  class extends CodedException {
    constructor(cause: string) {
      super(name, cause);
    }
    dartToString() {
      return `${name}: ${this.cause}`;
    }
  };

/** Dart's async TimeoutException, as reported with the per-method timeout codes. */
export const TimeoutException = describedCoded('TimeoutException');
export const NoAccountInformationFoundException = describedCoded(
  'NoAccountInformationFoundException',
);
export const StoredCredentialsException = coded('StoredCredentialsException');
export const UpdateStoredCredentialsFailedException = coded(
  'UpdateStoredCredentialsFailedException',
);
export const InvalidTokensException = coded('InvalidTokensException');
export const AccountCreationFailedException = coded(
  'AccountCreationFailedException',
);
export const NoHubInformationAvailableException = coded(
  'NoHubInformationAvailableException',
);
export const UnableToGetWifiInfoException = coded(
  'UnableToGetWifiInfoException',
);
/** HubExceptions.dart: thrown by the sensor requests (sensor_requests.dart). */
export const UnableToUpdateSensorEventsException = coded(
  'UnableToUpdateSensorEventsException',
);
/** HubExceptions.dart: thrown by the event-history requests (event_requests.dart). */
export const UnableToUpdateExceptions = coded('UnableToUpdateExceptions');

/**
 * frontend/lib/utilities/Exceptions/HubExceptions.dart's GenericPairToWifiException: a hub Wi-Fi
 * pairing failure, with its code and the message shown.
 */
export class GenericPairToWifiException extends CodedException {
  constructor(cause: string, readonly errorMessage: string) {
    super('GenericPairToWifiException', cause);
  }
}
/** AccountExceptions.dart: the event-history and firmware requests' failed auth(). */
export const UpdateTokenFailedException = coded('UpdateTokenFailedException');
/** HubExceptions.dart: the firmware requests (firmware_requests.dart). */
export const ESP32UnableToGetLatestFirmware = coded(
  'ESP32UnableToGetLatestFirmware',
);
export const RFM6601UnableToGetLatestFirmware = coded(
  'RFM6601UnableToGetLatestFirmware',
);
export const UnrecognizedFirmwareUpdate = coded('UnrecognizedFirmwareUpdate');
/** HubExceptions.dart: the server refused to start an update, and said why (`cause`). */
export const FirmwareUpdateRejectedException = coded(
  'FirmwareUpdateRejectedException',
);

/**
 * Dart's `toString()` of an exception, as a screen shows it (`e.toString()`): most of the app's
 * exception classes declare none, so Object's "Instance of '<class>'"; any other error keeps its
 * own text.
 * Not copied: Dart's own texts for network failures (ClientException, SocketException) differ
 * (accepted difference, the developer's decision 2026-12-17, PARITY_ISSUES P60).
 */
export function dartExceptionText(error: unknown): string {
  return dartToString(error) ?? String(error);
}

/**
 * The text Flutter's Sentry reports for an error the app reports (sentry 8.14.2 sends Dart's
 * toString()), for the errors ported from a Dart class; undefined for any other, whose own message
 * stands.
 */
export function dartToString(error: unknown): string | undefined {
  if (error instanceof CodedException || error instanceof ReportedDartError) {
    return error.dartToString();
  }
  if (
    error instanceof TimeOutException ||
    error instanceof OnHUBNetworkException ||
    error instanceof SocketException ||
    error instanceof ArgumentError
  ) {
    return error.toString();
  }
  return undefined;
}

/**
 * An error Flutter reports from Dart or the Flutter framework itself, with its Dart type and
 * toString() (the "Verify Sentry Setup" test exception; the pairing dialog's route error, Q1).
 */
export class ReportedDartError extends Error {
  constructor(dartType: string, readonly dartText: string) {
    super(dartText);
    this.name = dartType;
  }
  dartToString(): string {
    return this.dartText;
  }
}
export const FailedToAutologinException = coded('FailedToAutologinException');
/** Thrown by the NavBar when no user has been fetched (AccountExceptions.dart). */
export const NoUserObjectFound = coded('NoUserObjectFound');
export const UnableToUpdateUserInformationException = coded(
  'UnableToUpdateUserInformationException',
);
export const UnableToDeleteUserAccountException = coded(
  'UnableToDeleteUserAccountException',
);
export const AccountInformationSetFailedException = coded(
  'AccountInformationSetFailedException',
);
/** Its Dart toString() adds `[statusCode]` when given one; the app never gives one. */
export const AccountFetchFailedException = describedCoded(
  'AccountFetchFailedException',
);
/** Sending the push token failed (sendFCMToken, "Error Code 938dc:"). */
export const SendTokenFailedException = coded('SendTokenFailedException');
/** SettingsExceptions.dart. */
export const FetchSettingsException = coded('FetchSettingsException');

export class AuthExpiredException extends CodedException {
  constructor(cause: string) {
    super('AuthExpiredException', cause);
  }
  toString() {
    return `AuthExpiredException: ${this.cause}`;
  }
  dartToString() {
    return this.toString();
  }
}

/** services/requests/exceptions.dart TimeOutException: the text users may see. */
export class TimeOutException extends Error {
  constructor() {
    super(
      'The request timed out. Check your internet connection and try again.',
    );
    this.name = 'TimeOutException';
  }
  toString() {
    return this.message;
  }
}

/** services/requests/exceptions.dart OnHUBNetworkException. */
export class OnHUBNetworkException extends Error {
  constructor() {
    super(
      "We detected you are on a HUB's network. Please connect to your own WiFi network and try again.",
    );
    this.name = 'OnHUBNetworkException';
  }
  toString() {
    return this.message;
  }
}

/** Dart's FormatException (dart:core), as DateTime.parse throws it. */
export const FormatException = describedCoded('FormatException');
/** json_parsing_exceptions.dart: what JsonParserErrorTracker turns a parse failure into. */
export const JsonStructureProblemException = coded(
  'JsonStructureProblemException',
);
export const TriedToConvertFromWrongJsonTypeException = coded(
  'TriedToConvertFromWrongJsonTypeException',
);
/** model_exceptions.dart: AbstractModel.updateModel given another type or id. */
export const IdDoesNotMatchForSomeReasonException = coded(
  'IdDoesNotMatchForSomeReasonException',
);
export const TypeDoesNotMatchForSomeReasonException = coded(
  'TypeDoesNotMatchForSomeReasonException',
);

/** dart:io's SocketException(message): a hub UDP send or bind that failed. */
export class SocketException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SocketException';
  }
  toString() {
    return `SocketException: ${this.message}`;
  }
}

/** Dart's ArgumentError(message) (dart:core), as Encryption.encryptDataBytes throws it. */
export class ArgumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ArgumentError';
  }
  toString() {
    return `Invalid argument(s): ${this.message}`;
  }
}

/**
 * Whether Dart would see this error as an Exception, which an `on Exception` clause catches, rather
 * than an Error (a fault in the code), which passes through it to whatever is above. JS throws a
 * fault as a TypeError, RangeError or ReferenceError (Dart's NoSuchMethodError, TypeError and
 * RangeError), and the port of ArgumentError is one too. Everything else is an Exception: the app's
 * own exception classes, a plain Error standing for `throw Exception(...)`, JSON.parse's SyntaxError
 * (jsonDecode's FormatException), a native module's rejection (PlatformException), and fetch's
 * "Network request failed" TypeError (package:http's ClientException).
 */
export function isDartException(error: unknown): boolean {
  if (error instanceof TypeError) {
    return /^Network request/.test(error.message);
  }
  return !(
    error instanceof RangeError ||
    error instanceof ReferenceError ||
    error instanceof ArgumentError
  );
}

/**
 * A caught error's StackTrace.toString(): the frames where it was thrown, one per line, without
 * the error's own message line. Empty when the value carries no stack.
 */
export function stackTraceText(error: unknown): string {
  const stack = error instanceof Error ? error.stack : undefined;
  if (!stack) {
    return '';
  }
  return stack
    .split('\n')
    .filter(line => /^\s+at /.test(line))
    .join('\n');
}
