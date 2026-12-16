// Port of Material 3's default ElevatedButton (elevated_button.dart _ElevatedButtonDefaultsM3;
// spec 07 §3.1). Used unstyled by "Open Debug Info", which is why it is the app's only lavender
// element (Q41): background surfaceContainerLow (#1D1B20), label primary (#D0BCFF), elevation 1,
// stadium, padding horizontal 24, minimum 64 × 40, overlay primary at 0.1, labelLarge, tap target
// padded to 48 in layout. `backgroundColor` is a ButtonStyle(backgroundColor:
// WidgetStateProperty.all(c)) override, the same in every state (the Alexa guide's amber "Link to
// Cartell Skill"); everything else keeps the defaults.
//
// `children` replaces the label (the feedback panel's face buttons: ElevatedButton.styleFrom(shape:
// CircleBorder(), padding: EdgeInsets.all(20), backgroundColor) around an Icon). `padding` sets
// all four sides. A circle and a stadium are the same shape on a square button, and an icon plus
// equal padding is square once it is at least 64 wide (the minimum width), so the stadium is kept.
// The tap target is padded to 48 only when the button is shorter than that, as Flutter's
// _InputPadding does.

import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { ColorScheme, withOpacity } from '../../theme/colors';
import { M3, textStyle } from '../../theme/typography';
import { InkWell } from '../ink/InkWell';

type Props = {
  label?: string;
  /** In place of the label: the button's child (an Icon). */
  children?: React.ReactNode;
  /** ButtonStyle's padding, the same on every side (replaces horizontal 24). */
  padding?: number;
  onPressed?: (() => void) | null;
  /** The label Text's own colour (it wins over the button's foreground while enabled). */
  labelColor?: string;
  /** ButtonStyle's backgroundColor, for every state. */
  backgroundColor?: string;
};

export function ElevatedButton({
  label,
  children,
  padding,
  onPressed,
  labelColor,
  backgroundColor,
}: Props) {
  const enabled = onPressed !== null && onPressed !== undefined;
  const overlay = withOpacity(ColorScheme.primary, 0.1);
  return (
    <View style={styles.tapTarget}>
      <View
        style={[
          styles.surface,
          enabled ? styles.raised : null,
          backgroundColor !== undefined ? { backgroundColor } : null,
        ]}
      >
        <InkWell
          accessibilityRole="button"
          accessibilityState={{ disabled: !enabled }}
          disabled={!enabled}
          onPress={enabled ? onPressed : undefined}
          hitSlop={children === undefined ? { top: 4, bottom: 4 } : undefined}
          borderRadius={1000}
          highlightColor={overlay}
          splashColor={overlay}
          style={[
            styles.button,
            // Both axes: paddingHorizontal outranks a plain padding in React Native.
            padding !== undefined
              ? { paddingHorizontal: padding, paddingVertical: padding }
              : null,
          ]}
        >
          {children ?? (
            <Text
              style={textStyle(M3.labelLarge, {
                color:
                  labelColor ??
                  (enabled
                    ? ColorScheme.primary
                    : withOpacity(ColorScheme.onSurface, 0.38)),
              })}
            >
              {label}
            </Text>
          )}
        </InkWell>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // At least 48 tall, the button centred (a 40-tall one gets 4 above and below).
  tapTarget: { minHeight: 48, justifyContent: 'center' },
  surface: {
    backgroundColor: ColorScheme.surfaceContainerLow,
    borderRadius: 1000,
  },
  raised:
    Platform.OS === 'android'
      ? { elevation: 1 }
      : {
          shadowColor: '#000000',
          shadowOpacity: 0.3,
          shadowRadius: 1,
          shadowOffset: { width: 0, height: 1 },
        },
  button: {
    minWidth: 64,
    minHeight: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
