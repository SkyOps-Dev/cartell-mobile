// Detect Location's permission steps (geolocator 13): on Android, both location permissions are
// asked for, and the answers map as geolocator_android 4.6.2's PermissionManager maps them; on iOS
// the app's own module answers.

import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

import {
  checkPermission,
  getCurrentPosition,
  isLocationServiceEnabled,
  requestPermission,
} from '../../src/services/geolocator';

const { GRANTED, DENIED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;
const FINE = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
const COARSE = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;

afterEach(() => jest.restoreAllMocks());

describe('Android', () => {
  beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));

  test('checkPermission: either permission granted is whileInUse', async () => {
    jest
      .spyOn(PermissionsAndroid, 'check')
      .mockImplementation(async p => p === COARSE);
    expect(await checkPermission()).toBe('whileInUse');
  });

  test('checkPermission: neither is denied, never deniedForever', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    expect(await checkPermission()).toBe('denied');
  });

  test.each([
    [GRANTED, DENIED, 'whileInUse'],
    [DENIED, GRANTED, 'whileInUse'],
    [DENIED, DENIED, 'denied'],
    [NEVER_ASK_AGAIN, DENIED, 'denied'],
    [NEVER_ASK_AGAIN, NEVER_ASK_AGAIN, 'deniedForever'],
  ])(
    'requestPermission asks for fine and coarse: %s / %s → %s',
    async (fine, coarse, expected) => {
      const request = jest
        .spyOn(PermissionsAndroid, 'requestMultiple')
        .mockResolvedValue({ [FINE]: fine, [COARSE]: coarse } as never);
      expect(await requestPermission()).toBe(expected);
      expect(request).toHaveBeenCalledWith([FINE, COARSE]);
    },
  );
});

describe('iOS', () => {
  beforeEach(() => jest.replaceProperty(Platform, 'OS', 'ios'));

  test('check and request come from CartellGeolocator', async () => {
    const native = NativeModules.CartellGeolocator;
    native.checkPermission.mockResolvedValueOnce('deniedForever');
    native.requestPermission.mockResolvedValueOnce('whileInUse');
    expect(await checkPermission()).toBe('deniedForever');
    expect(await requestPermission()).toBe('whileInUse');
  });
});

test('isLocationServiceEnabled comes from CartellGeolocator', async () => {
  NativeModules.CartellGeolocator.isLocationServiceEnabled.mockResolvedValueOnce(
    false,
  );
  expect(await isLocationServiceEnabled()).toBe(false);
});

test("getCurrentPosition watches for a high-accuracy fix with geolocator's request settings and no permission request", async () => {
  const Geolocation = jest.requireMock(
    '@react-native-community/geolocation',
  ).default;
  expect(await getCurrentPosition()).toEqual({
    latitude: 40.7127753,
    longitude: -74.0059728,
  });
  expect(Geolocation.setRNConfiguration).toHaveBeenCalledWith({
    skipPermissionRequests: true,
    authorizationLevel: 'whenInUse',
    locationProvider: 'playServices',
  });
  expect(Geolocation.watchPosition.mock.calls[0][2]).toEqual({
    enableHighAccuracy: true,
    interval: 5000,
    fastestInterval: 5000,
    distanceFilter: 0,
    maximumAge: 5000,
  });
  // The first position ends the watch.
  expect(Geolocation.clearWatch).toHaveBeenCalledWith(1000);
});

describe('getCurrentPosition waits as geolocator does', () => {
  type Ok = (p: { coords: { latitude: number; longitude: number } }) => void;
  type Fail = (e: { code: number; message: string }) => void;
  const Geolocation = () =>
    jest.requireMock('@react-native-community/geolocation').default;
  const flush = () => new Promise(resolve => setImmediate(resolve));
  let ok: Ok;
  let fail: Fail;
  beforeEach(() => {
    Geolocation().watchPosition.mockImplementationOnce((s: Ok, f: Fail) => {
      ok = s;
      fail = f;
      return 1001;
    });
    Geolocation().clearWatch.mockClear();
  });

  test('through "not available" while location stays on, to the first fix', async () => {
    let settled = false;
    const position = getCurrentPosition().finally(() => (settled = true));
    fail({
      code: 2,
      message: 'Location not available (FusedLocationProvider).',
    });
    await flush();
    fail({
      code: 2,
      message: 'Location not available (FusedLocationProvider).',
    });
    await flush();
    expect(settled).toBe(false);
    expect(Geolocation().clearWatch).not.toHaveBeenCalled();
    ok({ coords: { latitude: 31.5, longitude: 74.3 } });
    expect(await position).toEqual({ latitude: 31.5, longitude: 74.3 });
    expect(Geolocation().clearWatch).toHaveBeenCalledWith(1001);
  });

  test('"not available" with location turned off rejects', async () => {
    NativeModules.CartellGeolocator.isLocationServiceEnabled.mockResolvedValueOnce(
      false,
    );
    const position = getCurrentPosition();
    fail({
      code: 2,
      message: 'Location not available (FusedLocationProvider).',
    });
    await expect(position).rejects.toMatchObject({ code: 2 });
    expect(Geolocation().clearWatch).toHaveBeenCalledWith(1001);
  });

  test('a refused permission rejects at once', async () => {
    const position = getCurrentPosition();
    fail({ code: 1, message: 'Location permission was not granted.' });
    await expect(position).rejects.toMatchObject({ code: 1 });
    expect(Geolocation().clearWatch).toHaveBeenCalledWith(1001);
  });

  test('a later fix after it settled changes nothing', async () => {
    const position = getCurrentPosition();
    ok({ coords: { latitude: 1, longitude: 2 } });
    ok({ coords: { latitude: 3, longitude: 4 } });
    expect(await position).toEqual({ latitude: 1, longitude: 2 });
    expect(Geolocation().clearWatch).toHaveBeenCalledTimes(1);
  });
});
