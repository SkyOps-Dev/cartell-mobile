/**
 * @format
 */

// Startup, in the order of frontend/lib/main.dart (spec 02 §3).

import * as Sentry from '@sentry/react-native';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import {
  config,
  getEnvironmentName,
  nodeBaseUrlHttp,
  sentryPublicId,
} from './src/config/environment';
import { assertHubAddressIsSendable } from './src/config/hubAddress';
import { readPackageInfoAtStartup } from './src/services/packageInfo';
import { initSentry } from './src/services/sentry';
import { registerServices } from './src/services/startServices';
import { debugPrint } from './src/utilities/logging';
import { initFirebase } from './src/utilities/notifications';

// Before Sentry starts, so these print in every build, as main.dart's do.
debugPrint(`Environment Name: ${getEnvironmentName()}`);
// Not Flutter's line ("Domain: <baseDomain>"): the developer chose to log the server the ported
// calls use (2026-10-27).
debugPrint(`Node domain: ${nodeBaseUrlHttp().replace(/^https?:\/\//, '')}`);
debugPrint(`Should use TLS? : ${config.shouldUseTLS}`);
debugPrint(`Is Sentry set up? : ${sentryPublicId !== ''}`);
debugPrint(
  `Hub: ${config.hubAddress}:${config.hubPort}, replies on ${config.hubReplyPort}`,
);

// Refuse to start on a hub address a socket cannot send to.
assertHubAddressIsSendable();

initFirebase();

// registerServices() (main.dart runs it before runApp) starts when the app's screen does, not here:
// with the app closed, a push makes @react-native-firebase run this file in the background just for
// its message handler, and Flutter's background handler runs without main(), so the 15 s session
// check must not start then. React Native asks for the root component only when it runs the app
// with a screen (AppRegistryImpl registerComponent), possibly again if the screen is recreated, so
// it runs once per process, as main() does. The first screen still comes after it, and the first
// check 15 s later, so nothing visible moves. (Decided with the developer, 2026-11-18.)
// SentryFlutter.init comes just before it, as in main.dart, and for the same reason here: Flutter's
// background handler never starts Sentry either.
let servicesRegistered = false;
let RootApp = App;
AppRegistry.registerComponent(appName, () => {
  if (!servicesRegistered) {
    servicesRegistered = true;
    initSentry();
    // SentryFlutter.init's LoadReleaseIntegration reads the package details here in Flutter
    // (main.dart sets no release), and package_info_plus keeps them: Help and the Debug Info panel
    // then have them from their first frame. Read here for the same reason (PARITY_ISSUES P56).
    readPackageInfoAtStartup();
    registerServices();
    // runApp(SentryWidget(MaterialApp(...))): the touch breadcrumbs. Nothing on screen changes.
    RootApp = Sentry.wrap(App);
  }
  return RootApp;
});
