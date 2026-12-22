// Port of frontend/lib/components/forms/additional_info_field.dart (spec 11 §7): a titled box
// that opens to show a line of explanation. Used by the Alexa voice command guide.
//
// Container(black border 1, radius 10, #54585A) → Padding(8) → Column:
// - Row(spaceBetween)[Flexible(title, 16), IconButton(caret right, or caret down while open)];
// - while open, Row[Flexible(the explanation, ambient style)].
// Closed on every new build of the screen, as Flutter's State starts with `expanded = false`.

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  ColorScheme,
  kCartellDarkGray,
  MaterialColors,
} from '../../theme/colors';
import { ambientTextStyle, merge, toRN } from '../../theme/typography';
import { IconButton } from '../buttons/IconButton';
import { FontAwesomeIcons } from '../icons/iconData';

type Props = {
  title: string;
  additionalInfo: string;
};

export function AdditionalInfoField({ title, additionalInfo }: Props) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.box}>
      <View style={styles.titleRow}>
        <Text style={[titleText, styles.flexible]}>{title}</Text>
        <IconButton
          icon={
            expanded ? FontAwesomeIcons.caretDown : FontAwesomeIcons.caretRight
          }
          color={ColorScheme.onSurfaceVariant}
          onPressed={() => {
            setExpanded(value => !value);
          }}
        />
      </View>
      {expanded && (
        <View style={styles.infoRow}>
          <Text style={[infoText, styles.flexible]}>{additionalInfo}</Text>
        </View>
      )}
    </View>
  );
}

const infoText = { ...toRN(ambientTextStyle), includeFontPadding: false };
const titleText = {
  ...toRN(merge(ambientTextStyle, { fontSize: 16 })),
  includeFontPadding: false,
};

const styles = StyleSheet.create({
  box: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: MaterialColors.black,
    borderRadius: 10,
    backgroundColor: kCartellDarkGray,
    padding: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoRow: { flexDirection: 'row' },
  // Flexible: as wide as the text needs, at most what the row has left.
  flexible: { flexShrink: 1 },
});
