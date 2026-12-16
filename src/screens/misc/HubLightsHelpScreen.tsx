// Port of frontend/lib/screens/misc/hub_lights.dart (spec 11 §8): the hub light guide, from Help's
// Hub Light Guide (debug builds only).
//
// AppScaffold, actions: ✗ (FA xmark) → GoBackNStatesEvent(1). No PopScope of its own, so Android
// Back does nothing here (quirk Q28).
// Body: Expanded → SafeArea → scroll → Padding(15 % of the width across once it is over 500, else
// 15) → Column(centred):
// - Padding(35 above, 10 below) → "Hub Light Guide" (40, bold);
// - seven HubLightDescriptionEntry rows, in Flutter's order;
// - RoundedButton "Return" (amber, FA leftLong) → GoBackNStatesEvent(1).

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '../../components/buttons/IconButton';
import { RoundedButton } from '../../components/buttons/RoundedButton';
import {
  HubLightPatternMeta,
  hubLightConnectedToServer,
  hubLightConnectedToWifiButNotServer,
  hubLightNotConnectedToWifi,
  hubLightPairingMode,
  hubLightResetting,
  hubLightUnknown,
  HubLightWidget,
  hubLightWifiAccessPointMode,
} from '../../components/HubLightWidget';
import { FontAwesomeIcons } from '../../components/icons/iconData';
import { AppScaffold } from '../../components/layout/AppScaffold';
import { SafeArea } from '../../components/layout/SafeArea';
import { ScaffoldScrollView } from '../../components/layout/ScaffoldScrollView';
import { GoBackNStatesEvent } from '../../state/mainApp/mainAppBloc';
import { useMainAppBloc } from '../../state/mainApp/MainAppBlocContext';
import {
  kAppBarActionsIconColor,
  kCartellBlack,
  kCartellYellow,
} from '../../theme/colors';
import { ambientTextStyle, merge, toRN } from '../../theme/typography';
import { useLayoutWidth } from '../../utilities/layoutWidth';

/** Every light the guide lists, in Flutter's order. */
const hubLightGuide: readonly HubLightPatternMeta[] = [
  hubLightWifiAccessPointMode,
  hubLightPairingMode,
  hubLightConnectedToServer,
  hubLightConnectedToWifiButNotServer,
  hubLightNotConnectedToWifi,
  hubLightResetting,
  hubLightUnknown,
];

export function HubLightsHelpScreen() {
  const mainAppBloc = useMainAppBloc();
  const [width, onLayout] = useLayoutWidth();
  const goBack = () => {
    mainAppBloc.add(new GoBackNStatesEvent(1));
  };
  const contentPadding = {
    paddingHorizontal: width > 500 ? width * 0.15 : 15,
  };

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
              <View style={[styles.column, contentPadding]}>
                <Text style={titleText}>Hub Light Guide</Text>
                {hubLightGuide.map(meta => (
                  <HubLightDescriptionEntry
                    key={meta.name}
                    patternMeta={meta}
                  />
                ))}
                <RoundedButton
                  onPressed={goBack}
                  title="Return"
                  buttonColor={kCartellYellow}
                  buttonTitleColor={kCartellBlack}
                  icon={FontAwesomeIcons.leftLong}
                  iconColor={kCartellBlack}
                />
              </View>
            </ScaffoldScrollView>
          </View>
        </SafeArea>
      }
    />
  );
}

/** Padding(8) → Row(spaceBetween)[the light, its name (14, centred)]. */
function HubLightDescriptionEntry({
  patternMeta,
}: {
  patternMeta: HubLightPatternMeta;
}) {
  return (
    <View style={styles.entry}>
      <HubLightWidget
        pattern={patternMeta.pattern}
        semanticLabel={patternMeta.name}
      />
      <Text style={nameText}>{patternMeta.name}</Text>
    </View>
  );
}

const titleText = {
  ...toRN(merge(ambientTextStyle, { fontSize: 40, fontWeight: 'bold' })),
  includeFontPadding: false,
  paddingTop: 35,
  paddingBottom: 10,
};
const nameText = {
  ...toRN(merge(ambientTextStyle, { fontSize: 14 })),
  textAlign: 'center' as const,
  includeFontPadding: false,
};

const styles = StyleSheet.create({
  expanded: { flex: 1, alignSelf: 'stretch' },
  column: { alignItems: 'center' },
  entry: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
  },
});
