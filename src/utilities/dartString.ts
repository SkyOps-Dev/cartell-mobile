// Dart's toString() of a value, which is what Flutter's log lines print for `log.i(value)` and
// "$value" (dart:core: Object, List, Map, Set, bool, num, Null; the logger prints the message with
// "${event.message}"). The app's own classes print the way their Dart class does:
// - a class with its own toString (FirmwareUpdate, the UDP commands, the states' Equatable text in
//   genericBloc.ts) keeps it;
// - any other class instance is Object's "Instance of '<class>'" (class names are kept in release
//   bundles: metro.config.js);
// - an exception is its Dart text (exceptions.ts);
// - a plain object, which is what a decoded JSON object is here, prints as a Dart Map.
// A whole-number double decoded from JSON prints without Dart's ".0": JavaScript cannot tell it
// from an int.

import { dartExceptionText } from '../services/exceptions';

export function dartString(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value !== 'object') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(dartString).join(', ')}]`;
  }
  if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
    return `[${Array.from(value as Uint8Array).join(', ')}]`;
  }
  if (value instanceof Map) {
    return mapText(value.entries());
  }
  if (value instanceof Set) {
    return `{${Array.from(value, dartString).join(', ')}}`;
  }
  if (value instanceof Error) {
    return dartExceptionText(value);
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype === Object.prototype || prototype === null) {
    return mapText(Object.entries(value));
  }
  if (value.toString !== Object.prototype.toString) {
    return value.toString();
  }
  return `Instance of '${value.constructor?.name || 'Object'}'`;
}

/** Dart's Map.toString: "{key: value, key: value}". */
function mapText(entries: Iterable<[unknown, unknown]>): string {
  const pairs = Array.from(
    entries,
    ([key, entry]) => `${dartString(key)}: ${dartString(entry)}`,
  );
  return `{${pairs.join(', ')}}`;
}
