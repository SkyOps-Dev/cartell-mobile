// Ported from frontend/test/components/hub_light_guide_test.dart: the names and descriptions of
// the lights the Hub Light Guide lists (src/screens/misc/HubLightsHelpScreen.tsx).

import {
  HubLightPatternMeta,
  hubLightConnectedToServer,
  hubLightConnectedToWifiButNotServer,
  hubLightNotConnectedToWifi,
  hubLightPairingMode,
  hubLightResetting,
  hubLightUnknown,
  hubLightWifiAccessPointMode,
} from '../../src/components/HubLightWidget';

/** Every pattern the Hub Light Guide offers the user, in the order that screen lists them. */
const guide: HubLightPatternMeta[] = [
  hubLightWifiAccessPointMode,
  hubLightPairingMode,
  hubLightConnectedToServer,
  hubLightConnectedToWifiButNotServer,
  hubLightNotConnectedToWifi,
  hubLightResetting,
  hubLightUnknown,
];

describe('the hub light guide', () => {
  test('no two lights share a name', () => {
    // The access-point pattern and the sensor-pairing pattern were both called "Wi-Fi Pairing
    // Mode", so the guide showed one name against two different lights.
    const names = guide.map(meta => meta.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test('no description just restates its own name', () => {
    // Letters only, so "Not Connected To Wifi" and "Not Connected to Wi-Fi" still count as the
    // same sentence.
    const letters = (value: string) =>
      value
        .toLowerCase()
        .split('')
        .filter(c => c >= 'a' && c <= 'z')
        .join('');

    for (const meta of guide) {
      expect(letters(meta.description)).not.toBe(letters(meta.name));
    }
  });

  test('every light says something', () => {
    for (const meta of guide) {
      expect(meta.name.trim()).not.toBe('');
      expect(meta.description.trim()).not.toBe('');
      // Stray whitespace ships to the screen.
      expect(meta.description).toBe(meta.description.trim());
    }
  });

  test('sensor pairing is not described as a wifi state', () => {
    // It is raised by setPairingMode in the add-sensor flow and has nothing to do with a network.
    expect(hubLightPairingMode.name.toLowerCase()).not.toContain('wi-fi');
    expect(hubLightPairingMode.description.toLowerCase()).not.toContain(
      'wi-fi',
    );
  });
});
