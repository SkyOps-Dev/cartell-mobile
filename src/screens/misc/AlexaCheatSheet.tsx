// Port of frontend/lib/screens/misc/alexa_cheat_sheet.dart (spec 11 §7): the Alexa voice command
// guide, from Help's Alexa Voice Commands (shown when the server's alexa_enabled setting is on).
//
// AppScaffold, actions: ✗ (FA xmark) → GoBackNStatesEvent(1). No PopScope of its own, so Android
// Back does nothing here (quirk Q28; the shell's PopScope keeps the page).
// Body: Expanded → SafeArea → scroll → Column(centred):
// - Padding(left 10) → ← at the left, also GoBackNStatesEvent(1);
// - Padding(25 above, 10 below) → Row(centred)["Alexa Voice Command Guide" (20), 5, a pill (green
//   #4CAF50 "Connected" when the profile's alexa_enabled is true, else red #F44336 "Not
//   Connected"; radius 10, padding 8 across and 2 down, text #25282A)];
// - Padding(15 % of the width across once it is over 500, else 15; 20 down) → Column(spacing 20):
//   an info box (#A2AAAD, black border, radius 10, padding 8: FA exclamation and its text, both
//   #25282A), four AdditionalInfoFields, SizedBox(20), and a full-width amber ElevatedButton "Link
//   to Cartell Skill" (#25282A) that opens Amazon's skill page in the in-app browser.
// The texts are Flutter's, mistakes included (quirk Q8: "will automatically be send", and Last
// Event described as sensors with low battery).

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ElevatedButton } from '../../components/buttons/ElevatedButton';
import { IconButton } from '../../components/buttons/IconButton';
import { AdditionalInfoField } from '../../components/forms/AdditionalInfoField';
import { Icon } from '../../components/icons/Icon';
import { FontAwesomeIcons } from '../../components/icons/iconData';
import { AppScaffold } from '../../components/layout/AppScaffold';
import { SafeArea } from '../../components/layout/SafeArea';
import { ScaffoldScrollView } from '../../components/layout/ScaffoldScrollView';
import { launchUrl } from '../../services/launchUrl';
import { GoBackNStatesEvent } from '../../state/mainApp/mainAppBloc';
import { useMainAppBloc } from '../../state/mainApp/MainAppBlocContext';
import {
  ColorScheme,
  kAppBarActionsIconColor,
  kCartellBlack,
  kCartellLightGray,
  kCartellYellow,
  MaterialColors,
} from '../../theme/colors';
import { ambientTextStyle, merge, toRN } from '../../theme/typography';
import { useLayoutWidth } from '../../utilities/layoutWidth';

/** constants.dart alexaSkillUri: the Cartell skill's page in Amazon's skill store. */
const ALEXA_SKILL_URI =
  'https://skills-store.amazon.com/deeplink/tvt/8cced6bf7cdd287168eb40ed18ebe1f633e1248b1d2a50e3a5cbe5797fa911c617b9fada9ed4672765b44eb17781ac6a6124ecd9b88c95552279b33922539d46a935b4a4b67a9f4eb113ecd1a90b1fe91d7829279ba54427006add38331cfa67e191bba00e995c5c2acf103e4325b5';

const NOTIFICATIONS_NOTE =
  'Notifications will automatically be send to Alexa when a sensor is triggered';

type Props = {
  isConnected: boolean;
};

export function AlexaCheatSheet({ isConnected }: Props) {
  const mainAppBloc = useMainAppBloc();
  const [width, onLayout] = useLayoutWidth();
  const goBack = () => {
    mainAppBloc.add(new GoBackNStatesEvent(1));
  };
  const contentPadding = {
    paddingHorizontal: width > 500 ? width * 0.15 : 15,
  };
  const pillColor = isConnected ? MaterialColors.green : MaterialColors.red;

  return (
    <AppScaffold
      actions={
        <IconButton
          icon={FontAwesomeIcons.xmark}
          color={kAppBarActionsIconColor}
          onPressed={goBack}
        />
      }
      body={
        <SafeArea style={styles.expanded}>
          <View style={styles.expanded} onLayout={onLayout}>
            <ScaffoldScrollView>
              <View style={styles.column}>
                <View style={styles.backRow}>
                  <IconButton
                    icon={FontAwesomeIcons.arrowLeftLong}
                    color={ColorScheme.onSurfaceVariant}
                    onPressed={goBack}
                  />
                </View>
                <View style={styles.titleRow}>
                  <Text style={titleText}>Alexa Voice Command Guide</Text>
                  <View
                    style={[
                      styles.pill,
                      { backgroundColor: pillColor, borderColor: pillColor },
                    ]}
                  >
                    <Text style={blackText}>
                      {isConnected ? 'Connected' : 'Not Connected'}
                    </Text>
                  </View>
                </View>
                <View style={[styles.content, contentPadding]}>
                  <View style={styles.infoBox}>
                    <Icon
                      icon={FontAwesomeIcons.exclamation}
                      color={kCartellBlack}
                    />
                    <Text style={[blackText, styles.flexible]}>
                      {NOTIFICATIONS_NOTE}
                    </Text>
                  </View>
                  <AdditionalInfoField
                    title={'Hub Status - "Tell me about my hubs"'}
                    additionalInfo="This command gives you information on the hubs connected to your account."
                  />
                  <AdditionalInfoField
                    title={'Sensor Status - "Tell me about my sensors"'}
                    additionalInfo="This command gives you information on the sensors connected to each of the hubs on your account."
                  />
                  <AdditionalInfoField
                    title={'Last Event - "When was my last event"'}
                    additionalInfo="This command gives information on sensors with low battery."
                  />
                  <AdditionalInfoField
                    title={'Trigger Integrator - "Open my gates"'}
                    additionalInfo="This command opens integrator paired to each of the hubs on your account."
                  />
                  <View style={styles.sizedBox20} />
                  <ElevatedButton
                    label="Link to Cartell Skill"
                    labelColor={kCartellBlack}
                    backgroundColor={kCartellYellow}
                    onPressed={() => {
                      launchUrl(ALEXA_SKILL_URI);
                    }}
                  />
                </View>
              </View>
            </ScaffoldScrollView>
          </View>
        </SafeArea>
      }
    />
  );
}

const titleText = {
  ...toRN(merge(ambientTextStyle, { fontSize: 20, fontWeight: '400' })),
  includeFontPadding: false,
};
const blackText = {
  ...toRN(merge(ambientTextStyle, { color: kCartellBlack })),
  includeFontPadding: false,
};

const styles = StyleSheet.create({
  expanded: { flex: 1, alignSelf: 'stretch' },
  column: { alignItems: 'center' },
  backRow: { alignSelf: 'stretch', paddingLeft: 10, alignItems: 'flex-start' },
  titleRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 25,
    paddingBottom: 10,
  },
  pill: {
    marginLeft: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  // Column(spacing: 20); every child is as wide as the column, as in Flutter.
  content: { alignSelf: 'stretch', paddingVertical: 20, gap: 20 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: MaterialColors.black,
    borderRadius: 10,
    backgroundColor: kCartellLightGray,
    padding: 8,
  },
  flexible: { flexShrink: 1 },
  sizedBox20: { height: 20 },
});
