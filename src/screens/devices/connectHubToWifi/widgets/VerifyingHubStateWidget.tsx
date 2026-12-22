// Port of frontend/lib/screens/devices/connect_hub_to_wifi/widgets/verifying_hub_state_widget.dart:
// step 3, "Check the Light on Your Hub".
//
// Hero: the hub light playing Wi-Fi Pairing Mode. "(The light should be located next to the
// antenna)" (14, padded 14 across and 10 down), then "Yes" (amber, FA check) → "Connect to Your
// Hub"; "It blinks differently" (blue, FA rotate) → "Reset Your Hub?" (Keep trying / Reset the hub
// → the reset step); "I can't find the light" (blue, FA circleQuestion) → the help. Help (also the
// FAB): "Finding the Light on Your Hub" (Look again / Contact support). Exit: "Cancel".

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RoundedButton } from '../../../../components/buttons/RoundedButton';
import {
  hubLightWifiAccessPointMode,
  HubLightWidget,
} from '../../../../components/HubLightWidget';
import { FontAwesomeIcons } from '../../../../components/icons/iconData';
import { PairingStepScaffold } from '../../../../components/pairing/PairingStepScaffold';
import {
  popPopup,
  showPopupMessage,
} from '../../../../components/popups/popups';
import { ReportedDartError } from '../../../../services/exceptions';
import { reportUncaughtFlutterError } from '../../../../services/reportError';
import {
  kCartellBlack,
  kCartellBlue,
  kCartellYellow,
  MaterialColors,
} from '../../../../theme/colors';
import {
  HubIsNotInTheCorrectStateEvent,
  VerifyThatHubIsReadyToPairToWifiEvent,
} from '../events/hubSetupEvents';
import type { HubConnectionBloc } from '../hubConnectionBloc';
import { useHubConnectionBloc } from '../HubConnectionBlocContext';
import { pairingText } from './pairingText';

/** A factory reset wipes a hub that may be working, so the consequence is named first. */
function confirmReset(bloc: HubConnectionBloc) {
  showPopupMessage({
    title: 'Reset Your Hub?',
    message:
      'Resetting erases the Wi-Fi settings stored on your hub so it ' +
      'can start pairing again. Your account and your sensors are not ' +
      'affected.\n\n' +
      'If your hub is already working on another network, resetting it ' +
      'will disconnect it.',
    okayButtonLabel: 'Keep trying',
    cancelButtonLabel: 'Reset the hub',
    onCancel: () => {
      popPopup();
      bloc.add(new HubIsNotInTheCorrectStateEvent());
    },
  });
}

/**
 * The error popAndPushNamed('contact_us') throws, which Sentry's FlutterError handler reports.
 * Debug builds: widgets/app.dart _onUnknownRoute's assert (Flutter 3.41.9). Release builds skip
 * the assert and fail on widget.onUnknownRoute!.
 */
function unknownRouteError(): ReportedDartError {
  return __DEV__
    ? new ReportedDartError('FlutterError', UNKNOWN_ROUTE_MESSAGE)
    : new ReportedDartError(
        '_TypeError',
        'Null check operator used on a null value',
      );
}

// Kept as one string with escapes: "generate " ends in a space, as in Flutter's.
const UNKNOWN_ROUTE_MESSAGE =
  'Could not find a generator for route RouteSettings("contact_us", null) in the _WidgetsAppState.\n' +
  'Make sure your root app widget has provided a way to generate \n' +
  'this route.\n' +
  'Generators for routes are searched for in the following order:\n' +
  ' 1. For the "/" route, the "home" property, if non-null, is used.\n' +
  ' 2. Otherwise, the "routes" table is used, if it has an entry for the route.\n' +
  ' 3. Otherwise, onGenerateRoute is called. It should return a non-null value for any valid route not handled by "home" and "routes".\n' +
  ' 4. Finally if all else fails onUnknownRoute is called.\n' +
  'Unfortunately, onUnknownRoute was not set.';

function showHelpDialog() {
  showPopupMessage({
    title: 'Finding the Light on Your Hub',
    message:
      'The light sits next to the antenna. It is small, and in ' +
      'daylight you may need to shade it with your hand.\n\n' +
      'Make sure the hub is plugged in and has had a few seconds to ' +
      'start up. If you still cannot see any light at all, contact ' +
      'support.',
    okayButtonLabel: 'Look again',
    cancelButtonLabel: 'Contact support',
    onCancel: () => {
      // Flutter's Navigator.popAndPushNamed(context, ContactUs.id) closes the dialog and then
      // throws: the app has no named routes, so Help never opens and the error goes to Sentry
      // (quirk Q1). Only the closing is copied.
      popPopup();
      reportUncaughtFlutterError(unknownRouteError());
    },
  });
}

export function VerifyingHubStateWidget() {
  const bloc = useHubConnectionBloc();
  return (
    <PairingStepScaffold
      exitLabel="Cancel"
      title="Check the Light on Your Hub"
      subtitle="Does your Hub's light blink like this?"
      hero={
        <HubLightWidget
          pattern={hubLightWifiAccessPointMode.pattern}
          semanticLabel={hubLightWifiAccessPointMode.name}
        />
      }
      help={showHelpDialog}
    >
      <View style={styles.notePadding}>
        <Text style={noteText}>
          (The light should be located next to the antenna)
        </Text>
      </View>
      <RoundedButton
        onPressed={() => {
          bloc.add(new VerifyThatHubIsReadyToPairToWifiEvent());
        }}
        title="Yes"
        buttonTitleColor={MaterialColors.black}
        buttonColor={kCartellYellow}
        icon={FontAwesomeIcons.check}
        iconColor={kCartellBlack}
      />
      <RoundedButton
        onPressed={() => confirmReset(bloc)}
        title="It blinks differently"
        buttonTitleColor={MaterialColors.black}
        buttonColor={kCartellBlue}
        icon={FontAwesomeIcons.rotate}
        iconColor={kCartellBlack}
      />
      <RoundedButton
        onPressed={showHelpDialog}
        title="I can't find the light"
        buttonTitleColor={MaterialColors.black}
        buttonColor={kCartellBlue}
        icon={FontAwesomeIcons.circleQuestion}
        iconColor={kCartellBlack}
      />
    </PairingStepScaffold>
  );
}

const noteText = pairingText({ fontSize: 14 }, 'center');

const styles = StyleSheet.create({
  notePadding: { paddingHorizontal: 14, paddingVertical: 10 },
});
