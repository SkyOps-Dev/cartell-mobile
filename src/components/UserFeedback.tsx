// Port of frontend/lib/components/user_feedback.dart (spec 11 §9; docs/features/26-feedback.md):
// the feedback panel, and requestUserFeedback, the "Give Feedback" prompt in front of it.
//
// The panel (opened with showCupertinoModalPopup): Material → CupertinoPopupSurface →
// DefaultTextStyle(TextStyle()) → GestureDetector(tap: unfocus) → Container(grey[850], the window
// height × 0.75, or all of it at a big font) → FutureBuilder(setUser(), fetched once):
// - data: a scroll view of the heading (24, bold), five face buttons, the comment box, Close and
//   Submit;
// - error: 4aec9 reported, and padding 50 → centred FriendlyErrorView;
// - waiting: a centred spinner.
// Material (type canvas) paints the theme's canvas colour, #141218, as a plain rectangle behind
// the surface's rounded corners. DefaultTextStyle(TextStyle()) empties the ambient style, so the
// heading and the error message are drawn in the engine defaults (white, natural line height).
// Close and Submit run `after` first. Tapping above the panel or Android Back close it without
// `after`, as in Flutter.
// Submit sends to Sentry's user feedback, not to Cartell's server (captureFeedback).

import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import type { User } from '../models/user';
import { NoAccountInformationFoundException } from '../services/exceptions';
import {
  captureFeedback,
  reportError,
  reportUncaughtAsyncError,
} from '../services/reportError';
import { setUser } from '../services/requests/userRequests';
import { SecureStorage } from '../services/secureStorage';
import {
  ColorScheme,
  kCartellBlack,
  kCartellBlue,
  kCartellYellow,
  MaterialColors,
  withOpacity,
} from '../theme/colors';
import { M3, merge, toRN } from '../theme/typography';
import { useFutureSnapshot } from '../utilities/futureBuilder';
import { useBigFont, useScalingFactor } from '../utilities/scaling';
import { ElevatedButton } from './buttons/ElevatedButton';
import { RoundedButton } from './buttons/RoundedButton';
import { FriendlyErrorView } from './FriendlyErrorView';
import { Icon } from './icons/Icon';
import { FontAwesomeIcons, IconData } from './icons/iconData';
import {
  CupertinoPopupSurface,
  popModalPopup,
  showCupertinoModalPopup,
} from './popups/CupertinoModalPopup';
import { popPopup, showPopupMessage } from './popups/popups';
import { showToastPopup } from './popups/toasts';
import { CircularProgressIndicator } from './progress/CircularProgressIndicator';

/**
 * UserFeedback.requestUserFeedback: after a hub's Wi-Fi pairing and a firmware update. With the
 * stored flag on (and the caller still on screen), the "Give Feedback" popup:
 * - "No thanks": closes it, runs `after`, turns the flag off, and says where feedback can still be
 *   given;
 * - "Sure!": closes it and opens the panel, which runs `after` from Close or Submit.
 * Otherwise `after` at once. The flag starts off and only the Debug Info panel's Reset Show
 * Feedback turns it on, so store users never see the prompt (quirk Q32). `location` is unused:
 * the panel is always opened as "Contact Us" (also Q32).
 */
export async function requestUserFeedback(
  _location: string,
  after: () => void,
  isMounted: () => boolean = () => true,
): Promise<void> {
  try {
    if ((await SecureStorage.getShowFeedback()) && isMounted()) {
      showPopupMessage({
        title: 'Give Feedback',
        message:
          "Thank you for using the Cartell app! If you have a second, we'd appreciate any feedback you'd like to give!",
        cancelButtonLabel: 'No thanks',
        onCancel: () => {
          popPopup();
          after();
          SecureStorage.setShowFeedback(false).catch(reportUncaughtAsyncError);
          showToastPopup(
            "If you'd like to give feedback in the future, you can do so on the help screen.",
            MaterialColors.black,
            FontAwesomeIcons.check,
            true,
          );
        },
        okayButtonLabel: 'Sure!',
        onOkay: () => {
          popPopup();
          showCupertinoModalPopup(() => (
            <UserFeedback
              location="Contact Us"
              heading="How'd We Do?"
              placeholder="Let us know what you think of our app!"
              after={after}
            />
          ));
        },
      });
    } else {
      after();
    }
  } catch (error) {
    // An async void in Flutter: an error here goes to Sentry as uncaught.
    reportUncaughtAsyncError(error);
  }
}

/** The faces, left to right, with what Submit calls each. */
const FACES: readonly { icon: IconData; label: string }[] = [
  { icon: FontAwesomeIcons.faceAngry, label: 'Very Bad' },
  { icon: FontAwesomeIcons.faceFrown, label: 'Bad' },
  { icon: FontAwesomeIcons.faceMeh, label: 'Neutral' },
  { icon: FontAwesomeIcons.faceLaugh, label: 'Good' },
  { icon: FontAwesomeIcons.faceGrinStars, label: 'Very Good' },
];

type Props = {
  location: string;
  heading: string;
  placeholder: string;
  after: () => void;
};

export function UserFeedback({ location, heading, placeholder, after }: Props) {
  // MediaQuery.of(context).size.height: the whole window.
  const { height: screenHeight } = useWindowDimensions();
  const bigFont = useBigFont(18);
  const [futureUser] = useState(() => setUser());
  const snapshot = useFutureSnapshot(futureUser);
  const [feelingSelected, setFeelingSelected] = useState(-1);
  // The TextEditingController: typing does not redraw the panel.
  const feedbackText = useRef('');

  useEffect(() => {
    if (snapshot.hasError) {
      reportError(new NoAccountInformationFoundException('Error Code 4aec9:'));
    }
  }, [snapshot.hasError]);

  const submitFeedback = (user: User) => {
    const selected = FACES[feelingSelected]?.label ?? 'No Option Selected';
    captureFeedback({
      message: `Location: ${location}\nUser Selected: ${selected}\n\t${feedbackText.current}`,
      contactEmail: user.email,
      name: `${user.firstName} ${user.lastName}`,
    });
  };

  const user = snapshot.data;
  let content: React.ReactNode;
  if (user !== null) {
    content = (
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={styles.headingPadding}>
          <Text style={styles.heading}>{heading}</Text>
        </View>
        <View style={styles.faces}>
          {FACES.map((face, index) => {
            const selected = feelingSelected === index;
            return (
              <ElevatedButton
                key={face.label}
                padding={20}
                backgroundColor={selected ? kCartellYellow : kCartellBlue}
                onPressed={() => {
                  setFeelingSelected(index);
                }}
              >
                <Icon
                  icon={face.icon}
                  color={MaterialColors.white}
                  size={selected ? 35 : 25}
                />
              </ElevatedButton>
            );
          })}
        </View>
        <View style={styles.fieldPadding}>
          <FeedbackTextField
            maxLines={Math.ceil(screenHeight / (bigFont ? 150 : 125))}
            hintText={placeholder}
            hintFontSize={screenHeight / 60}
            onChangeText={text => {
              feedbackText.current = text;
            }}
          />
        </View>
        <View>
          <RoundedButton
            padding={styles.buttonPadding}
            title="Close"
            buttonTitleColor={kCartellBlack}
            buttonColor={kCartellBlue}
            onPressed={() => {
              after();
              popModalPopup();
            }}
          />
          <RoundedButton
            padding={styles.buttonPadding}
            title="Submit"
            buttonTitleColor={kCartellBlack}
            buttonColor={kCartellYellow}
            onPressed={() => {
              after();
              submitFeedback(user);
              popModalPopup();
              showToastPopup(
                'Thank you for your feedback!',
                MaterialColors.black,
                FontAwesomeIcons.check,
                true,
              );
            }}
          />
        </View>
      </ScrollView>
    );
  } else if (snapshot.hasError) {
    content = (
      <View style={styles.errorPadding}>
        <ScrollView
          style={styles.errorScroll}
          contentContainerStyle={styles.centre}
        >
          <FriendlyErrorView
            error={snapshot.error ?? new Error('unknown')}
            messageStyle={plainMessageStyle}
          />
        </ScrollView>
      </View>
    );
  } else {
    content = (
      <View style={styles.centreFill}>
        <CircularProgressIndicator />
      </View>
    );
  }

  return (
    <View style={styles.material}>
      <CupertinoPopupSurface>
        <Pressable
          accessible={false}
          android_disableSound
          onPress={() => {
            Keyboard.dismiss();
          }}
          style={[
            styles.container,
            { height: bigFont ? screenHeight : screenHeight * 0.75 },
          ]}
        >
          {content}
        </Pressable>
      </CupertinoPopupSurface>
    </View>
  );
}

// --- the comment box -----------------------------------------------------------------------

// A TextField(multiline, maxLines) with InputDecoration(OutlineInputBorder(radius 10), filled,
// fillColor grey[850], hintText, hintStyle(white, screenHeight / 60)); everything else is Material
// 3's default (input_decorator.dart _InputDecoratorDefaultsM3, Flutter 3.41.9). Flutter builds it
// inline in this panel only, so it lives here.
// - Height: maxLines lines however much is typed (minLines defaults to maxLines,
//   editable.dart _preferredHeight), of bodyLarge (16 × 1.5 = 24 per line, with 16 scaled by
//   textScaler.scale, as the text is).
// - Padding: 12 + the outline's gap 4 at the sides; the outlined default 20 above and 12 below,
//   with the text centred in the box (TextAlignVertical.center for outlines): 15 above.
// - Border: outline #938F99 1, primary #D0BCFF 2 while focused, drawn over the box (it takes no
//   room, as Flutter paints it).
// - Text bodyLarge in onSurface; hint bodyLarge in white at the given size, up to maxLines lines
//   ending in "…" (hintMaxLines defaults to maxLines), shown while the box is empty.
const INPUT_LINE_HEIGHT = M3.bodyLarge.fontSize * M3.bodyLarge.height;
const FIELD_SIDE = 12 + 4;
const FIELD_TOP = 15;
const FIELD_BOTTOM = 20 + 12 - FIELD_TOP;

function FeedbackTextField({
  maxLines,
  hintText,
  hintFontSize,
  onChangeText,
}: {
  maxLines: number;
  hintText: string;
  hintFontSize: number;
  onChangeText: (text: string) => void;
}) {
  const lineScale = useScalingFactor(M3.bodyLarge.fontSize);
  const [focused, setFocused] = useState(false);
  const [empty, setEmpty] = useState(true);
  const hintStyle = toRN(
    merge(M3.bodyLarge, {
      color: MaterialColors.white,
      fontSize: hintFontSize,
    }),
  );
  return (
    <View style={styles.fieldBox}>
      <TextInput
        multiline
        onChangeText={text => {
          setEmpty(text.length === 0);
          onChangeText(text);
        }}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        cursorColor={ColorScheme.primary}
        selectionColor={withOpacity(ColorScheme.primary, 0.4)}
        underlineColorAndroid="transparent"
        textAlignVertical="top"
        style={[
          inputStyle,
          styles.input,
          { height: maxLines * INPUT_LINE_HEIGHT * lineScale },
        ]}
      />
      {empty && (
        <View pointerEvents="none" style={styles.hintBox}>
          <Text
            numberOfLines={maxLines}
            ellipsizeMode="tail"
            style={[hintStyle, styles.noFontPadding]}
          >
            {hintText}
          </Text>
        </View>
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.fieldBorder,
          focused ? styles.fieldBorderFocused : styles.fieldBorderEnabled,
        ]}
      />
    </View>
  );
}

const inputStyle = toRN(merge(M3.bodyLarge, { color: ColorScheme.onSurface }));

/** The engine's defaults under DefaultTextStyle(TextStyle()): white, 14, natural line height. */
const plainMessageStyle = {
  color: MaterialColors.white,
  fontSize: 14,
  includeFontPadding: false,
};

const styles = StyleSheet.create({
  // Material(type canvas): the theme's canvasColor, a plain rectangle the panel's width.
  material: { alignSelf: 'stretch', backgroundColor: ColorScheme.surface },
  container: { backgroundColor: MaterialColors.grey850 },
  headingPadding: { paddingLeft: 15, paddingTop: 20, paddingBottom: 20 },
  heading: {
    color: MaterialColors.white,
    fontSize: 24,
    fontWeight: 'bold',
    includeFontPadding: false,
  },
  faces: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 15,
  },
  fieldPadding: { paddingHorizontal: 15, paddingBottom: 10 },
  buttonPadding: { paddingLeft: 15, paddingRight: 15, paddingBottom: 20 },
  // Padding(50) → Center → a scroll view as tall as its content (at most the room left).
  errorPadding: { flex: 1, padding: 50, justifyContent: 'center' },
  errorScroll: { flexGrow: 0 },
  centre: { alignItems: 'center' },
  centreFill: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fieldBox: {
    borderRadius: 10,
    backgroundColor: MaterialColors.grey850,
    paddingHorizontal: FIELD_SIDE,
    paddingTop: FIELD_TOP,
    paddingBottom: FIELD_BOTTOM,
  },
  input: {
    padding: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
    includeFontPadding: false,
  },
  hintBox: {
    position: 'absolute',
    top: FIELD_TOP,
    left: FIELD_SIDE,
    right: FIELD_SIDE,
  },
  noFontPadding: { includeFontPadding: false },
  fieldBorder: { borderRadius: 10 },
  fieldBorderEnabled: { borderColor: ColorScheme.outline, borderWidth: 1 },
  fieldBorderFocused: { borderColor: ColorScheme.primary, borderWidth: 2 },
});
