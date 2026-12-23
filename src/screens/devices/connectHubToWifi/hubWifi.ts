// Port of frontend/lib/screens/devices/connect_hub_to_wifi/hub_wifi.dart: the Wi-Fi hop, in one
// place so local testing can skip it.
//
// With skipWifiHandoff set (`npm run env:simulator`), every call does nothing and the rest of
// pairing runs unchanged against hubAddress (a simulated hub on the dev machine). A testing aid,
// not a product mode: it skips exactly the step where pairing fails in practice.

import { skipWifiHandoff } from '../../../config/environment';
import { WiFiForIoTPlugin } from '../../../services/wifiIot';
import { hubSsidPrefix, hubWifiPassword } from './connectionConstants';
import { pairingLog } from './pairingLog';
import { getLogger } from '../../../utilities/logging';

const log = getLogger('hubWifi.ts');

export const HubWifi = {
  /**
   * Joins the hub's own network, join-once and local-only. The answer is not checked: the
   * plugin sometimes reports false for a join that worked.
   */
  async joinHubNetwork(macAddress: string): Promise<void> {
    if (skipWifiHandoff) {
      log.i(`skipWifiHandoff: not joining the hub AP for ${macAddress}`);
      return;
    }
    const ssid = `${hubSsidPrefix}${macAddress}`;
    pairingLog.joinStarted(ssid);
    try {
      const joined = await WiFiForIoTPlugin.connect(ssid, {
        password: hubWifiPassword,
        security: 'WPA',
        joinOnce: true,
      });
      pairingLog.joinFinished(joined);
      pairingLog.phoneAddressAfterJoin(joined);
    } catch (error) {
      pairingLog.joinFailed(error);
      throw error;
    }
  },

  /** Routes traffic over Wi-Fi rather than mobile data while on the hub's network. */
  async forceWifiUsage(use: boolean): Promise<void> {
    if (skipWifiHandoff) {
      return;
    }
    const done = await WiFiForIoTPlugin.forceWifiUsage(use);
    const action = use ? 'tie traffic to Wi-Fi' : 'untie traffic';
    pairingLog.line('BIND', `${done ? '✅' : '❌'} ${action}`);
    if (use) {
      pairingLog.addressAfterBind();
    }
  },

  /** Leaves the hub's network, so the phone rejoins its own. */
  async leaveHubNetwork(): Promise<void> {
    if (skipWifiHandoff) {
      log.i('skipWifiHandoff: not leaving the hub AP');
      return;
    }
    const released = await WiFiForIoTPlugin.disconnect();
    pairingLog.line(
      'LEAVE',
      released
        ? "✅ told the phone we are done with the hub's Wi-Fi"
        : '⚠️ nothing to leave',
    );
  },

  /** Whether the phone holds a Wi-Fi connection; false when skipping (nothing to leave). */
  async isConnected(): Promise<boolean> {
    if (skipWifiHandoff) {
      return false;
    }
    return WiFiForIoTPlugin.isConnected();
  },
};
