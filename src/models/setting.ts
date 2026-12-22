// Port of frontend/lib/models/setting_model.dart (spec 05): one row of the server's ConfigItem
// table, whose value is always text.

import { trackParse } from './jsonParser';

/**
 * A class, as Flutter's is, so a log line prints it as Dart does: "Instance of 'Setting'". Flutter's
 * extends AbstractModel, whose cache this app does not use for settings.
 */
export class Setting {
  constructor(public id: number, public key: string, public value: boolean) {}
}

/**
 * SettingParser.fromJson. The value is read with Dart's `bool.tryParse(value.toString())`, which
 * is case-sensitive: only "true" is true; "True", "1" and anything else are false. Through
 * JsonParserErrorTracker, as the app's parser registry wraps it.
 */
export function parseSetting(json: Record<string, unknown>): Setting {
  return trackParse(
    'Setting',
    json,
    j =>
      new Setting(
        (j.id as number | null | undefined) ?? 0,
        (j.key as string | null | undefined) ?? '',
        dartToString(j.value) === 'true',
      ),
  );
}

/** Dart's toString for a decoded JSON value, as far as "true" can come out of it. */
function dartToString(value: unknown): string {
  return value === null || value === undefined ? 'null' : String(value);
}
