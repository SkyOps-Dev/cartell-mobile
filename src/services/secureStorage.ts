// Port of frontend/lib/services/secure_storage.dart (spec 03 §4), on react-native-keychain
// (iOS Keychain, Android Keystore-encrypted storage). Every key is prefixed with the *current*
// environment name, so each server keeps its own sign-in.
//
// Only what the screens built so far use is here.
// PORT-GAP: the one-off migration that reads what the Flutter app stored (decision D4).

import * as Keychain from 'react-native-keychain';

import { getEnvironmentName } from '../config/environment';
import { getLogger } from '../utilities/logging';

const log = getLogger('secureStorage.ts');

const key = (suffix: string) => `${getEnvironmentName()}_${suffix}`;
const keys = {
  access: () => key('access'),
  refresh: () => key('refresh'),
  email: () => key('email'),
  password: () => key('password'),
  credsSaved: () => key('false'),
  userFeedback: () => key('feedbackToken'),
  biometricsEnabled: () => key('biometricsEnabled'),
  fcmToken: () => key('fcmToken'),
};

/** react-native-keychain's code (Android) for a value its key cannot decrypt or encrypt. */
const CRYPTO_FAILED = 'E_CRYPTO_FAILED';

/**
 * Runs `operation` on one stored value. If the value can no longer be decrypted, it is deleted
 * and the operation runs once more, so it counts as never stored. Android makes such values: its
 * backup restores the app's data on a reinstall, but not the keys, which went with the old
 * install. flutter_secure_storage does the same (resetOnError). Any other error is thrown.
 */
async function resettingUnreadable<T>(
  name: string,
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code !== CRYPTO_FAILED) {
      throw error;
    }
    log.w(`${name} could not be decrypted; deleting it`);
    await remove(name);
    return operation();
  }
}

async function read(name: string): Promise<string | null> {
  const entry = await resettingUnreadable(name, () =>
    Keychain.getGenericPassword({ service: name }),
  );
  return entry ? entry.password : null;
}

// flutter_secure_storage's write with a null value deletes the key.
async function write(
  name: string,
  value: string | null | undefined,
): Promise<void> {
  if (value === null || value === undefined) {
    await remove(name);
    return;
  }
  await resettingUnreadable(name, () =>
    Keychain.setGenericPassword(name, value, { service: name }),
  );
}

async function remove(name: string): Promise<void> {
  await Keychain.resetGenericPassword({ service: name });
}

/** An empty string is not a usable token but passes `!= null` checks. */
const emptyToNull = (value: string | null) =>
  value === null || value === '' ? null : value;

export const SecureStorage = {
  setAccessToken: (access: string | null | undefined) =>
    write(keys.access(), access),
  getAccessToken: async () => emptyToNull(await read(keys.access())),
  deleteAccessToken: () => remove(keys.access()),

  setRefreshToken: (refresh: string | null | undefined) =>
    write(keys.refresh(), refresh),
  getRefreshToken: async () => emptyToNull(await read(keys.refresh())),
  deleteRefreshToken: () => remove(keys.refresh()),

  /**
   * Clears the email, password and "creds saved" flag very old app versions stored. Nothing
   * writes these keys any more, so it is safe to call every time a session starts or ends.
   */
  purgeLegacyCredentials: async () => {
    await remove(keys.password());
    await remove(keys.email());
    await remove(keys.credsSaved());
  },

  /** One of the legacy keys; a successful password change deletes it on its own. */
  deletePassword: () => remove(keys.password()),

  /** Stored as "true" / "false", as Dart's bool.toString writes it. */
  setShowFeedback: (showFeedback: boolean) =>
    write(keys.userFeedback(), String(showFeedback)),
  /**
   * The feedback prompt's flag, false when never written. Read with Dart's bool.parse, which
   * accepts only "true" and "false" and throws on anything else.
   */
  getShowFeedback: async (): Promise<boolean> => {
    const raw = (await read(keys.userFeedback())) ?? 'false';
    if (raw === 'true') {
      return true;
    }
    if (raw === 'false') {
      return false;
    }
    throw new Error(`FormatException: Invalid boolean (${raw})`);
  },
  /** Flutter defines it and nothing calls it; ported for completeness. */
  deleteShowFeedback: () => remove(keys.userFeedback()),

  /**
   * Whether the user has opted into unlocking with a biometric. Three-valued on purpose: null
   * means they have never been asked, which is what stops the opt-in prompt reappearing after
   * they decline it. Only the Account Settings switch moves it back off false (shown when the
   * device can do it, the preference is on, or it could not be read). Deleting the account
   * deletes the preference too.
   */
  getBiometricsEnabled: async (): Promise<boolean | null> => {
    const raw = await read(keys.biometricsEnabled());
    if (raw === null || raw === '') {
      return null;
    }
    return raw === 'true';
  },
  setBiometricsEnabled: (enabled: boolean) =>
    write(keys.biometricsEnabled(), String(enabled)),
  deleteBiometricsEnabled: () => remove(keys.biometricsEnabled()),

  /**
   * The push token Firebase gave this phone (spec 09 §6). A null write deletes it; an empty value
   * reads as none. Log-out deletes it after the session; the purge of legacy keys keeps it.
   */
  setFCMToken: (fcmToken: string | null | undefined) =>
    write(keys.fcmToken(), fcmToken),
  getFCMToken: async () => emptyToNull(await read(keys.fcmToken())),
  deleteFCMToken: () => remove(keys.fcmToken()),
};
