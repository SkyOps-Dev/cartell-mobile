// Port of package_info_plus's PackageInfo.fromPlatform(), for the fields the app reads: version
// and build number (welcome_screen.dart's Debug Info panel; contact_us.dart's Help screen) and the
// app name (Help). `appName` is null only on iOS with no bundle name at all, as in the plugin.
// The values come from the app's own native module: android/.../PackageInfoModule.kt and
// ios/Cartell/PackageInfoModule.m.
//
// The first answer is kept, as the plugin keeps it (a failed read is not kept, so the next one
// asks again). Flutter's first read happens at startup, in Sentry's LoadReleaseIntegration
// (sentry_flutter 8.14.2; main.dart sets no release), so Help and the Debug Info panel find the
// details already there and never show them filling in (PARITY_ISSUES P56). RN makes the same
// read at startup (readPackageInfoAtStartup), and the screens draw their first frame from
// keptPackageInfo().

import { NativeModules } from 'react-native';

export type PackageInfo = {
  version: string;
  buildNumber: string;
  appName: string | null;
};

type PackageInfoNative = { fromPlatform(): Promise<PackageInfo> };

let kept: PackageInfo | null = null;
let reading: Promise<PackageInfo> | null = null;

export function packageInfoFromPlatform(): Promise<PackageInfo> {
  if (kept) {
    return Promise.resolve(kept);
  }
  if (!reading) {
    reading = readFromNative().then(
      info => {
        kept = info;
        return info;
      },
      error => {
        reading = null;
        throw error;
      },
    );
  }
  return reading;
}

/** The kept answer, or null before the first read has finished. */
export function keptPackageInfo(): PackageInfo | null {
  return kept;
}

/**
 * The startup read that Flutter's Sentry makes. Its failure is only logged there (the integration
 * catches it), so it is dropped here: the screens read again and report their own failure.
 */
export function readPackageInfoAtStartup(): void {
  packageInfoFromPlatform().catch(() => {});
}

export function resetPackageInfoForTests(): void {
  kept = null;
  reading = null;
}

function readFromNative(): Promise<PackageInfo> {
  const native = NativeModules.CartellPackageInfo as
    | PackageInfoNative
    | undefined;
  if (!native) {
    return Promise.reject(new Error('CartellPackageInfo is not linked'));
  }
  return native.fromPlatform();
}
