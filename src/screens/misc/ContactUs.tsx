// Port of frontend/lib/screens/misc/contact_us.dart (spec 11 §6): the Help screen, from the side
// menu's Help and a flagged sensor's Contact Support.
//
// AppScaffold, actions: ✗ (FA xmark) → GoBackNStatesEvent(1), the screen before Help. Back and ←
// go to Hubs instead (PopScope canPop false → GoToHubsScreenEvent), so the two exits can differ
// (quirk Q29).
// Body: PopScope → Expanded → SafeArea → scroll → Column(centred):
// - Padding(left 10) → ← at the left;
// - Padding(35 above, 10 below) → "Help" (40, bold);
// - Padding(10 down and up) → "Version: …\nBuild: …\nEnv: …\nApp Name: …" (18, height 1.25,
//   centred). The package details are read once on the way in; until they land each reads "null",
//   as Dart prints a null String. Env is the environment's name (LIVE, TEST, BETA, DEVELOPMENT);
// - Padding(15 % of the width across once it is over 500, else 15) → the buttons: Customer
//   Support, FAQ, About Us (each opening its page in the in-app browser), Send Feedback (the
//   feedback panel, its `after` only a log line), Hub Light
//   Guide (debug builds only), and Alexa Voice Commands when the server's alexa_enabled setting is
//   on (asked again on every render, quirk Q34).

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '../../components/buttons/IconButton';
import { RoundedButton } from '../../components/buttons/RoundedButton';
import { ConditionalViewWidget } from '../../components/ConditionalViewWidget';
import { FontAwesomeIcons } from '../../components/icons/iconData';
import { AppScaffold } from '../../components/layout/AppScaffold';
import { PopScope } from '../../components/layout/PopScope';
import { SafeArea } from '../../components/layout/SafeArea';
import { showCupertinoModalPopup } from '../../components/popups/CupertinoModalPopup';
import { UserFeedback } from '../../components/UserFeedback';
import { ScaffoldScrollView } from '../../components/layout/ScaffoldScrollView';
import { getEnvironmentName } from '../../config/environment';
import { launchUrl } from '../../services/launchUrl';
import {
  PackageInfo,
  keptPackageInfo,
  packageInfoFromPlatform,
} from '../../services/packageInfo';
import { reportError } from '../../services/reportError';
import {
  alexaEnabledAccessKey,
  getSetting,
} from '../../services/requests/settingsRequests';
import {
  GoBackNStatesEvent,
  GoToAlexaHelpScreenState,
  GoToHubLightsHelpScreenEvent,
  GoToHubsScreenEvent,
} from '../../state/mainApp/mainAppBloc';
import { useMainAppBloc } from '../../state/mainApp/MainAppBlocContext';
import {
  ColorScheme,
  kAppBarActionsIconColor,
  kCartellBlack,
  kCartellBlue,
  kCartellYellow,
} from '../../theme/colors';
import { ambientTextStyle, merge, toRN } from '../../theme/typography';
import { useLayoutWidth } from '../../utilities/layoutWidth';
import { debugPrint } from '../../utilities/logging';

const CUSTOMER_SUPPORT_URL = 'https://www.cartell.com/hub-support';
const FAQ_URL = 'https://www.cartell.com/hub-faq';
const ABOUT_US_URL = 'https://cartell.com/about/';

export function ContactUs() {
  const mainAppBloc = useMainAppBloc();
  const [width, onLayout] = useLayoutWidth();
  const [packageInfo, setPackageInfo] = useState<PackageInfo | null>(
    keptPackageInfo,
  );

  useEffect(() => {
    packageInfoFromPlatform().then(setPackageInfo, reportError);
  }, []);

  const goToHubs = () => {
    mainAppBloc.add(new GoToHubsScreenEvent());
  };
  const buttonsPadding = { paddingHorizontal: width > 500 ? width * 0.15 : 15 };

  return (
    <AppScaffold
      actions={
        <IconButton
          icon={FontAwesomeIcons.xmark}
          color={kAppBarActionsIconColor}
          onPressed={() => {
            mainAppBloc.add(new GoBackNStatesEvent(1));
          }}
        />
      }
      body={
        <PopScope canPop={false} onPopInvoked={goToHubs}>
          <SafeArea style={styles.expanded}>
            <View style={styles.expanded} onLayout={onLayout}>
              <ScaffoldScrollView>
                <View style={styles.column}>
                  <View style={styles.backRow}>
                    <IconButton
                      icon={FontAwesomeIcons.arrowLeftLong}
                      color={ColorScheme.onSurfaceVariant}
                      onPressed={goToHubs}
                    />
                  </View>
                  <Text style={titleText}>Help</Text>
                  <Text style={versionText}>
                    {`Version: ${dartString(packageInfo?.version)}\n` +
                      `Build: ${dartString(packageInfo?.buildNumber)}\n` +
                      `Env: ${getEnvironmentName()}\n` +
                      `App Name: ${dartString(packageInfo?.appName)}`}
                  </Text>
                  <View style={[styles.buttons, buttonsPadding]}>
                    <RoundedButton
                      onPressed={() => {
                        launchUrl(CUSTOMER_SUPPORT_URL);
                      }}
                      title="Customer Support"
                      buttonColor={kCartellBlue}
                      buttonTitleColor={kCartellBlack}
                      icon={FontAwesomeIcons.headset}
                      iconColor={kCartellBlack}
                    />
                    <RoundedButton
                      onPressed={() => {
                        launchUrl(FAQ_URL);
                      }}
                      title="FAQ"
                      buttonColor={kCartellYellow}
                      buttonTitleColor={kCartellBlack}
                      icon={FontAwesomeIcons.circleQuestion}
                      iconColor={kCartellBlack}
                    />
                    <RoundedButton
                      onPressed={() => {
                        launchUrl(ABOUT_US_URL);
                      }}
                      title="About Us"
                      buttonColor={kCartellBlue}
                      buttonTitleColor={kCartellBlack}
                      icon={FontAwesomeIcons.circleInfo}
                      iconColor={kCartellBlack}
                    />
                    <RoundedButton
                      title="Send Feedback"
                      buttonColor={kCartellYellow}
                      buttonTitleColor={kCartellBlack}
                      icon={FontAwesomeIcons.comment}
                      iconColor={kCartellBlack}
                      onPressed={openFeedbackPanel}
                    />
                    {__DEV__ && (
                      <RoundedButton
                        onPressed={() => {
                          mainAppBloc.add(new GoToHubLightsHelpScreenEvent());
                        }}
                        title="Hub Light Guide"
                        buttonColor={kCartellBlue}
                        buttonTitleColor={kCartellBlack}
                        icon={FontAwesomeIcons.satelliteDish}
                        iconColor={kCartellBlack}
                      />
                    )}
                    <ConditionalViewWidget
                      shouldRender={async () =>
                        (
                          await getSetting({
                            settingKey: alexaEnabledAccessKey,
                          })
                        ).value
                      }
                    >
                      <RoundedButton
                        onPressed={() => {
                          mainAppBloc.add(new GoToAlexaHelpScreenState());
                        }}
                        title="Alexa Voice Commands"
                        buttonColor={kCartellBlue}
                        buttonTitleColor={kCartellBlack}
                        icon={FontAwesomeIcons.amazon}
                        iconColor={kCartellBlack}
                      />
                    </ConditionalViewWidget>
                  </View>
                </View>
              </ScaffoldScrollView>
            </View>
          </SafeArea>
        </PopScope>
      }
    />
  );
}

/** Send Feedback: the feedback panel, its `after` Flutter's debugPrint("UserFeedbackSubmitted"). */
function openFeedbackPanel() {
  showCupertinoModalPopup(() => (
    <UserFeedback
      location="Contact Us"
      heading="How'd We Do?"
      placeholder="Let us know what you think of our app!"
      after={() => {
        debugPrint('UserFeedbackSubmitted');
      }}
    />
  ));
}

/** A String? in Dart string interpolation: null prints as "null". */
function dartString(value: string | null | undefined): string {
  return value ?? 'null';
}

const titleText = {
  ...toRN(merge(ambientTextStyle, { fontSize: 40, fontWeight: 'bold' })),
  includeFontPadding: false,
  paddingTop: 35,
  paddingBottom: 10,
};
const versionText = {
  ...toRN(merge(ambientTextStyle, { fontSize: 18, height: 1.25 })),
  textAlign: 'center' as const,
  includeFontPadding: false,
  paddingVertical: 10,
};

const styles = StyleSheet.create({
  expanded: { flex: 1, alignSelf: 'stretch' },
  column: { alignItems: 'center' },
  backRow: { alignSelf: 'stretch', paddingLeft: 10, alignItems: 'flex-start' },
  buttons: { alignSelf: 'stretch' },
});
