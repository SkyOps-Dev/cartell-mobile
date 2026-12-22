/* eslint-env jest */
// Test stand-ins for native modules that do not exist under Jest.

// react-native-keychain: an in-memory store keyed by service, so storage behaviour is testable.
jest.mock('react-native-keychain', () => {
  const store = new Map();
  return {
    __store: store,
    setGenericPassword: jest.fn(async (username, password, { service }) => {
      store.set(service, { username, password, service });
      return true;
    }),
    getGenericPassword: jest.fn(
      async ({ service }) => store.get(service) ?? false,
    ),
    resetGenericPassword: jest.fn(async ({ service }) => store.delete(service)),
  };
});

// @sentry/react-native: its native side does not exist here. Each call is a spy, so a test can
// check what was reported; withScope hands its callback a scope that records the same way.
jest.mock('@sentry/react-native', () => {
  const scope = {
    setLevel: jest.fn(),
    setContext: jest.fn(),
    addEventProcessor: jest.fn(),
  };
  return {
    __scope: scope,
    init: jest.fn(),
    wrap: jest.fn(component => component),
    captureException: jest.fn(),
    captureMessage: jest.fn(),
    captureFeedback: jest.fn(),
    addBreadcrumb: jest.fn(),
    withScope: jest.fn(callback => callback(scope)),
    breadcrumbsIntegration: jest.fn(() => ({ name: 'Breadcrumbs' })),
    reactNativeTracingIntegration: jest.fn(() => ({
      name: 'ReactNativeTracing',
    })),
    Mask: ({ children }) => children,
  };
});

jest.mock('react-native-inappbrowser-reborn', () => ({
  InAppBrowser: {
    isAvailable: jest.fn(async () => true),
    open: jest.fn(async () => ({ type: 'cancel' })),
  },
}));

// react-native-gesture-handler (its published jestSetup.js mocks its native module) asks Worklets
// for the UI runtime as it loads; Worklets' test build has none and throws. Any object will do,
// since the mocked module ignores it.
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: () => ({}),
}));

// Keyboard animation: keyboard-controller's published mock. Reanimated runs its own JS
// implementation under Jest (set up in jest.setupAfterEnv.js).
jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest'),
);

// The app's own version reader (src/services/packageInfo.ts), answering what the build declares.
require('react-native').NativeModules.CartellPackageInfo = {
  fromPlatform: jest.fn(async () => ({
    version: '1.12.5',
    buildNumber: '193',
    appName: 'Cartell',
  })),
};

// The biometric prompt (src/services/localAuth.ts): by default a phone with no screen lock and no
// biometrics, so nothing is offered. Biometric tests replace these.
require('react-native').NativeModules.CartellLocalAuth = {
  isDeviceSupported: jest.fn(async () => false),
  getEnrolledBiometrics: jest.fn(async () => []),
  authenticate: jest.fn(async () => 'failure'),
};

// The history screens' rotation setting (src/services/phoneRotationManager.ts).
require('react-native').NativeModules.CartellOrientation = {
  allowAll: jest.fn(),
};

// The app's own alert (src/services/notifications.ts): permission granted, every alert accepted.
require('react-native').NativeModules.CartellNotifications = {
  initialize: jest.fn(async () => true),
  show: jest.fn(async () => undefined),
};

// The iPhone's model name for the push token (src/utilities/deviceInfo.ts).
require('react-native').NativeModules.CartellDeviceInfo = {
  modelName: jest.fn(async () => 'iPhone 15'),
};

// Firebase Cloud Messaging (@react-native-firebase/messaging): a fixed token, no messages. Push
// tests drive the listeners through the captured callbacks.
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(async () => 'test-fcm-token'),
  deleteToken: jest.fn(async () => undefined),
  onMessage: jest.fn(() => () => undefined),
  onTokenRefresh: jest.fn(() => () => undefined),
  setBackgroundMessageHandler: jest.fn(),
}));

// Detect Location (src/services/geolocator.ts): by default location on, permission granted, and a
// fix at a fixed point. Edit Coordinates tests replace these.
require('react-native').NativeModules.CartellGeolocator = {
  isLocationServiceEnabled: jest.fn(async () => true),
  checkPermission: jest.fn(async () => 'whileInUse'),
  requestPermission: jest.fn(async () => 'whileInUse'),
};
jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    watchPosition: jest.fn(success => {
      success({ coords: { latitude: 40.7127753, longitude: -74.0059728 } });
      return 1000;
    }),
    clearWatch: jest.fn(),
  },
}));

// Hub pairing's Wi-Fi hop (src/services/wifiIot.ts): Wi-Fi on, every join, bind and leave
// succeeding, and the phone on a Wi-Fi network. Pairing tests replace these.
require('react-native').NativeModules.CartellWifiIot = {
  isEnabled: jest.fn(async () => true),
  setEnabled: jest.fn(async () => null),
  connect: jest.fn(async () => true),
  forceWifiUsage: jest.fn(async () => true),
  isConnected: jest.fn(async () => true),
  disconnect: jest.fn(async () => true),
};
// The Wi-Fi name (src/services/networkInfo.ts, read before every server request): unknown, as on
// a phone without location permission.
require('react-native').NativeModules.CartellNetworkInfo = {
  getWifiName: jest.fn(async () => null),
};
// The hub pairing socket: in-memory sockets driven through __tests__/helpers/udpMock.ts.
jest.mock('react-native-udp', () => ({
  __esModule: true,
  default: require('./__tests__/helpers/udpMock').default,
}));

// react-native-vision-camera and its barcode scanner are Nitro native modules; tests drive the
// stand-ins in __tests__/helpers/visionCameraMock.tsx.
jest.mock('react-native-vision-camera', () => {
  const mock = require('./__tests__/helpers/visionCameraMock');
  return {
    Camera: mock.Camera,
    useCameraPermission: mock.useCameraPermission,
  };
});
jest.mock('react-native-vision-camera-barcode-scanner', () => ({
  useBarcodeScannerOutput: require('./__tests__/helpers/visionCameraMock')
    .useBarcodeScannerOutput,
}));

// The app's log lines and debugPrint (src/utilities/logging.ts) print in debug builds, and Jest
// runs as one: every request would print its response. They are silenced here; any other console
// output stays.
require('./src/utilities/logging').silenceLogForTesting();
