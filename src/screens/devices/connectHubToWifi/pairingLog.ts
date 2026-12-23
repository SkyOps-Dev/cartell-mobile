// Not from Flutter: the [PAIR] lines, a step-by-step trace of hub pairing for DevTools (type [PAIR]
// in the console's filter). Debug builds only; a release build prints nothing and sends nothing
// extra. A line reads "[PAIR +7.9s] 4 JOIN   ✅ joined": seconds since the join began (before
// it, since the wizard opened), the wizard's
// step, what is acting, what happened.
//
// It only watches: no wait, decision or message of the pairing flow depends on it. The one thing it
// adds is confirmSavedServerAddress's single question to the hub.
//
// What the phone can only guess is worded as a guess. Android never says that its Wi-Fi prompt was
// shown or that it remembered the hub, so both are read from whether another screen covered the app.
// The native modules (WifiIotModule.kt / .m) add their own lines through the CartellPairingLog event.

import { AppState, DeviceEventEmitter, Platform } from 'react-native';

import { config, nodeBaseUrlHttp } from '../../../config/environment';
import type { Device } from '../../../models/device';
import { WiFiForIoTPlugin } from '../../../services/wifiIot';
import {
  AbstractUdpCommand,
  ReadWebsocketUri,
  ReadWebsocketUriReply,
  SaveWebsocketUri,
} from '../../../udpCommands/commands';
import type {
  Observer,
  UDPConnection,
} from '../../../udpCommands/udpConnection';
import { dartString } from '../../../utilities/dartString';
import { debugPrint, isDebugLogOn } from '../../../utilities/logging';

type Tag =
  | 'READY'
  | 'START'
  | 'JOIN'
  | 'BIND'
  | 'SOCKET'
  | 'VERIFY'
  | 'SERVER'
  | 'SCAN'
  | 'CREDS'
  | 'LEAVE'
  | 'POLL'
  | 'PROBE'
  | 'PHONE'
  | 'NET'
  | 'ERROR'
  | 'END';

/** The tags that belong to one step whenever they appear; the rest take the step in progress. */
const stepOfTag: Partial<Record<Tag, number>> = {
  VERIFY: 4,
  SERVER: 4,
  SCAN: 5,
  CREDS: 6,
  POLL: 7,
  PROBE: 7,
};

/** How long the hub has to answer the saved-address question; it may be busy scanning. */
const addressReplyTimeoutMs = 10_000;

let startedAt = 0;
let currentStep = 4;
/** Between start and end: the only time phone events are worth a line. */
let active = false;
let watching = false;
/** When another screen covered the app, or null while it is visible. */
let coveredSince: number | null = null;
let joining = false;
let coveredDuringJoin = false;

const secondsSince = (time: number) =>
  `${((Date.now() - time) / 1000).toFixed(1)}s`;

function line(tag: Tag, message: string): void {
  if (!isDebugLogOn()) {
    return;
  }
  const time = `[PAIR +${secondsSince(startedAt)}]`.padEnd(15);
  const step = stepOfTag[tag] ?? currentStep;
  debugPrint(`${time} ${step} ${tag.padEnd(6)} ${message}`);
}

/**
 * Whether `address` (the phone's own, on a Wi-Fi network) is in the hub's range, 192.168.4.x, so
 * on the hub's Wi-Fi. A home router that uses the same range looks the same.
 */
function isOnHubNetwork(address: string): boolean {
  const range = config.hubAddress.slice(
    0,
    config.hubAddress.lastIndexOf('.') + 1,
  );
  return address.startsWith(range);
}

/** Prints what `describe` makes of the phone's Wi-Fi addresses, without the flow waiting. */
function logAddresses(
  tag: Tag,
  describe: (connected: string[], tied: string | null) => string,
): void {
  if (!isDebugLogOn()) {
    return;
  }
  WiFiForIoTPlugin.wifiAddresses().then(
    ({ connected, tied }) => line(tag, describe(connected, tied)),
    error => line(tag, `Wi-Fi address not readable: ${dartString(error)}`),
  );
}

/** Follows the app being covered, and the native modules' lines. Set up once per launch. */
function watchPhone(): void {
  if (watching) {
    return;
  }
  watching = true;
  AppState.addEventListener('change', state => {
    if (!active) {
      return;
    }
    if (state !== 'active' && coveredSince === null) {
      coveredSince = Date.now();
      coveredDuringJoin = joining;
      line(
        'PHONE',
        joining
          ? "another screen covers the app (probably the system's Wi-Fi prompt)"
          : 'the app left the screen',
      );
    } else if (state === 'active' && coveredSince !== null) {
      line('PHONE', `app visible again after ${secondsSince(coveredSince)}`);
      coveredSince = null;
    }
  });
  DeviceEventEmitter.addListener(
    'CartellPairingLog',
    ({ tag, message }: { tag: Tag; message: string }) => line(tag, message),
  );
}

export const pairingLog = {
  line,

  /** The wizard opened: shows that the log works before anything is asked of the hub. */
  opened(device: Device): void {
    startedAt = Date.now();
    currentStep = 1;
    line('READY', `log is working, hub=${device.device.macAddress}`);
  },

  /** One of the screens before the join, by its number in the wizard. */
  screen(step: number, name: string): void {
    currentStep = step;
    line('READY', `on screen: ${name}`);
  },

  /** The join is about to begin: the clock starts again here. */
  start(device: Device): void {
    if (!isDebugLogOn()) {
      return;
    }
    watchPhone();
    startedAt = Date.now();
    currentStep = 4;
    active = true;
    coveredSince = null;
    line('START', `hub=${device.device.macAddress} id=${device.id}`);
    line('START', `app→server ${nodeBaseUrlHttp()}`);
    line('START', `hub→server ${SaveWebsocketUri.generate().uri}`);
  },

  /** The wizard moved on to `step`. */
  step(step: number): void {
    currentStep = step;
  },

  /** How the pairing ended. Only the first ending after a start prints. */
  end(result: string): void {
    if (active) {
      line('END', `${result} (last step ${currentStep})`);
      active = false;
    }
  },

  joinStarted(ssid: string): void {
    joining = true;
    coveredDuringJoin = false;
    line('JOIN', `asking the phone for "${ssid}"`);
  },

  /** `joined` is the system's own answer to the join. */
  joinFinished(joined: boolean): void {
    joining = false;
    if (joined) {
      line(
        'JOIN',
        coveredDuringJoin
          ? '✅ joined, after a prompt'
          : '✅ joined, no prompt seen (the phone probably remembered this hub)',
      );
    } else {
      line(
        'JOIN',
        coveredDuringJoin
          ? '❌ not joined, after a prompt (hub not listed, nothing tapped, cancelled, or the join failed)'
          : '❌ not joined, no prompt seen (Wi-Fi off, or the phone failed without asking)',
      );
    }
  },

  /** Which Wi-Fi the phone is really on, whatever the join answered. */
  phoneAddressAfterJoin(joined: boolean): void {
    logAddresses('JOIN', connected => {
      if (connected.length === 0) {
        return "phone's Wi-Fi address: none, it is on no Wi-Fi";
      }
      const onHub = connected.some(isOnHubNetwork);
      const verdict = onHub
        ? joined
          ? "on the hub's Wi-Fi"
          : "⚠️ ON THE HUB'S WI-FI although the join was reported as failed"
        : joined
        ? "⚠️ not in the hub's range although the join was reported as done"
        : "not the hub's Wi-Fi, so the failure is real";
      return `phone's Wi-Fi address: ${connected.join(', ')} → ${verdict}`;
    });
  },

  /** Which network the app's traffic is now tied to. iOS ties it to none. */
  addressAfterBind(): void {
    if (Platform.OS === 'ios') {
      return;
    }
    logAddresses('BIND', (_connected, tied) => {
      if (tied === null) {
        return '⚠️ tied to no network with an address';
      }
      return isOnHubNetwork(tied)
        ? `✅ tied to the hub's Wi-Fi (phone is ${tied})`
        : `⚠️ tied to ANOTHER Wi-Fi (phone is ${tied}): the hub cannot be reached`;
    });
  },

  joinFailed(error: unknown): void {
    joining = false;
    line('JOIN', `❌ the join call failed: ${dartString(error)}`);
  },

  /** Reports how a send went, without taking part in it: the caller still handles its result. */
  sent(tag: Tag, sending: Promise<void>, message: string): void {
    if (isDebugLogOn()) {
      sending.then(
        () => line(tag, `${message} sent`),
        error => line(tag, `❌ ${message} not sent: ${dartString(error)}`),
      );
    }
  },

  /**
   * Asks the hub, once, which server address it has stored, after the writes that set it. Debug
   * builds only. Nothing waits for the answer, and the flow's own listeners ignore it.
   */
  confirmSavedServerAddress(socket: UDPConnection): void {
    if (!isDebugLogOn()) {
      return;
    }
    const expected = SaveWebsocketUri.generate().uri;
    const listener: Observer<AbstractUdpCommand> = {
      receive(message) {
        if (message instanceof ReadWebsocketUriReply) {
          stop();
          line(
            'SERVER',
            message.uri === expected
              ? `✅ hub saved ${message.uri}`
              : `❌ hub has "${message.uri}", expected "${expected}"`,
          );
        }
      },
    };
    const timer = setTimeout(() => {
      stop();
      line(
        'SERVER',
        '⚠️ not confirmed: no answer from the hub (the message may just be lost)',
      );
    }, addressReplyTimeoutMs);
    const stop = () => {
      clearTimeout(timer);
      socket.removeListener(listener);
    };
    socket.addListener(listener);
    pairingLog.sent(
      'SERVER',
      socket.send(ReadWebsocketUri.generate()),
      'question "which address did you save?"',
    );
  },
};
