// Port of showPopupMessage (frontend/lib/components/popups.dart; spec 07 §5, §3.1) and the
// dialog route it opens (showDialog, barrierDismissible: false). Also showGeneralDialog's route, for
// teast_popups' banners (teastPopups.tsx), in the same stack.
//
// - AlertDialog: background #25282A, radius 16, inset 40/24, min width 280, as wide as its
//   content (IntrinsicWidth), content padding 24 left/right/bottom and 16 top, no shadow.
// - showDialog's useSafeArea: true: the dialog is centred within the safe area (between the status
//   and navigation bars), not the whole screen. Measured on the RMX5070 (2026-10-14): its centre
//   sits 13 px above the screen's.
// - Barrier Colors.black54, not dismissible by tapping. Android Back closes the top popup, as it
//   pops a Flutter dialog route.
// - Enter/exit: fade, 150 ms, Curves.easeOut.
// - Pushing the dialog route takes focus, so an open keyboard closes; when the dialog closes,
//   focus returns to the field that had it (verify against the Flutter reference).
//
// Also a plain AlertDialog (showAlertDialog: title, content, actions, barrierDismissible: true),
// Material 3's defaults (dialog.dart AlertDialog, _DialogDefaultsM3): radius 28, title in
// headlineSmall padded 24/24/24/0, content in bodyMedium padded 24/16/24/24, actions at the end
// padded 24/24/24 (left, right, bottom) with 8 between; the left, right and title-top paddings
// shrink with the text scale (_scalePadding: from 1 at 1.0 to 1/3 at 2.0). Tapping the barrier
// closes it.
//
// Popups render inside the app tree (PopupHost), under the EnvBanner, so the red server tag stays
// above them as it does in Flutter. `popPopup()` is the equivalent of Navigator.pop(context) from
// inside a dialog: custom onOkay / onCancel handlers must call it themselves, as in Flutter.

import React, { useContext, useEffect, useSyncExternalStore } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
} from 'react-native';

import {
  kCartellBlack,
  kCartellBlue,
  kCartellDarkGray,
  kCartellLightGray,
  kCartellYellow,
  MaterialColors,
} from '../../theme/colors';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ambientTextStyle, merge, toRN, M3 } from '../../theme/typography';
import { useScalingFactor } from '../../utilities/scaling';
import { MaterialPill } from '../buttons/MaterialPill';
import { Icon } from '../icons/Icon';
import { FontAwesomeIcons, IconData } from '../icons/iconData';

const TRANSITION_MS = 150;
// Dialog.insetPadding (Material 3 default).
const INSET_HORIZONTAL = 40;
const INSET_VERTICAL = 24;
// Curves.easeOut = Cubic(0.0, 0.0, 0.58, 1.0)
const easeOut = Easing.bezier(0.0, 0.0, 0.58, 1.0);

export type PopupOptions = {
  title: string;
  message: string;
  okayButtonLabel?: string;
  onOkay?: () => void;
  cancelButtonLabel?: string;
  onCancel?: () => void;
  body?: React.ReactNode;
  icon?: IconData;
  showCancel?: boolean;
};

/** showDialog(builder: AlertDialog(...)) with the default barrierDismissible: true. */
export type AlertDialogOptions = {
  title: string;
  content: string;
  actions: React.ReactNode;
  backgroundColor: string;
};

type FocusedInput = Parameters<typeof TextInput.State.focusTextInput>[0];

/**
 * showGeneralDialog's route (RawDialogRoute, no transitionBuilder): the page fades in linearly over
 * `transitionMs`, over a barrier in `barrierColor` that fades on Curves.ease. Not dismissible by
 * tapping; Android Back closes it, as it pops the route.
 */
export type GeneralDialogOptions = {
  pageBuilder: () => React.ReactNode;
  barrierColor?: string;
  transitionMs?: number;
};

type Entry = {
  id: number;
  options?: PopupOptions;
  general?: Required<GeneralDialogOptions>;
  alert?: AlertDialogOptions;
  opacity: Animated.Value;
  closing: boolean;
  resolve: () => void;
  restoreFocus: FocusedInput;
};

// showGeneralDialog's defaults: Color(0x80000000), 200 ms.
const GENERAL_BARRIER = 'rgba(0, 0, 0, 0.502)';
const GENERAL_TRANSITION_MS = 200;
// Curves.ease = Cubic(0.25, 0.1, 0.25, 1.0), ModalRoute's barrierCurve. React Native samples an
// interpolation's easing for the native driver itself (AnimatedInterpolation, since 0.8x).
const ease = Easing.bezier(0.25, 0.1, 0.25, 1.0);

/** The entry's own fade: showDialog's easeOut over 150 ms, or a general dialog's linear one. */
function fade(entry: Entry, toValue: number) {
  return Animated.timing(entry.opacity, {
    toValue,
    duration: entry.general?.transitionMs ?? TRANSITION_MS,
    easing: entry.general ? Easing.linear : easeOut,
    useNativeDriver: true,
  });
}

// --- store -------------------------------------------------------------------------------

let entries: Entry[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => entries;

/** Pushes an entry; resolves when it has been closed. */
function push(
  content: Pick<Entry, 'options' | 'general' | 'alert'>,
): Promise<void> {
  return new Promise(resolve => {
    const restoreFocus = TextInput.State.currentlyFocusedInput() ?? undefined;
    if (restoreFocus) {
      TextInput.State.blurTextInput(restoreFocus);
    }
    const entry: Entry = {
      id: nextId++,
      ...content,
      opacity: new Animated.Value(0),
      closing: false,
      resolve,
      restoreFocus,
    };
    entries = [...entries, entry];
    emit();
    fade(entry, 1).start();
  });
}

/** Opens a popup. Resolves when it has been closed, like `await showDialog(...)`. */
export function showPopupMessage(options: PopupOptions): Promise<void> {
  return push({ options });
}

/**
 * showGeneralDialog(context, pageBuilder, barrierDismissible: false): the page over a barrier, in
 * the same stack as the popups, so popPopup() (Navigator.pop) closes whichever is on top.
 */
export function showGeneralDialog({
  pageBuilder,
  barrierColor = GENERAL_BARRIER,
  transitionMs = GENERAL_TRANSITION_MS,
}: GeneralDialogOptions): Promise<void> {
  return push({ general: { pageBuilder, barrierColor, transitionMs } });
}

/** Opens a plain AlertDialog (see the top of this file). Resolves when it has been closed. */
export function showAlertDialog(options: AlertDialogOptions): Promise<void> {
  return push({ alert: options });
}

/** showGenericErrorPopup: the catch-all "An error occurred." popup with one Okay. */
export function showGenericErrorPopup(): Promise<void> {
  return showPopupMessage({
    title: 'An error occurred.',
    message: 'Please try again. Contact support if errors persist.',
  });
}

/** Tests only: drops every popup at once, so none outlives its test. */
export function resetPopupsForTests(): void {
  entries = [];
  emit();
}

/** Closes the top-most popup (Navigator.pop from inside a dialog). */
export function popPopup(): void {
  const entry = [...entries].reverse().find(e => !e.closing);
  if (!entry) {
    return;
  }
  entry.closing = true;
  // A new array, so the host re-renders and the closing popup stops taking touches.
  entries = [...entries];
  emit();
  fade(entry, 0).start(() => {
    entries = entries.filter(e => e.id !== entry.id);
    emit();
    if (entry.restoreFocus) {
      TextInput.State.focusTextInput(entry.restoreFocus);
    }
    entry.resolve();
  });
}

// --- host --------------------------------------------------------------------------------

/** Renders open popups above `children`. Mount once, inside the EnvBanner. */
export function PopupHost({ children }: { children: React.ReactNode }) {
  const open = useSyncExternalStore(subscribe, snapshot);

  const hasOpen = open.some(e => !e.closing);
  useEffect(() => {
    if (!hasOpen) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        popPopup();
        return true;
      },
    );
    return () => subscription.remove();
  }, [hasOpen]);

  return (
    <View style={styles.root}>
      {children}
      {open.map(entry => (
        <PopupRoute key={entry.id} entry={entry} />
      ))}
    </View>
  );
}

function PopupRoute({ entry }: { entry: Entry }) {
  // SafeArea around the dialog (useSafeArea), outside its own inset padding. No provider, no insets.
  const safe = useContext(SafeAreaInsetsContext);
  if (entry.general) {
    return <GeneralDialogRoute entry={entry} general={entry.general} />;
  }
  if (entry.alert) {
    return <AlertDialogRoute entry={entry} alert={entry.alert} />;
  }
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { opacity: entry.opacity }]}
      pointerEvents={entry.closing ? 'none' : 'auto'}
    >
      <View
        style={[StyleSheet.absoluteFill, styles.barrier]}
        onStartShouldSetResponder={() => true}
      />
      <View
        style={[
          styles.inset,
          safe && {
            paddingTop: safe.top + INSET_VERTICAL,
            paddingBottom: safe.bottom + INSET_VERTICAL,
            paddingLeft: safe.left + INSET_HORIZONTAL,
            paddingRight: safe.right + INSET_HORIZONTAL,
          },
        ]}
        pointerEvents="box-none"
        testID="popup-inset"
      >
        <View style={styles.dialog} accessibilityViewIsModal>
          <ScrollView
            bounces={false}
            contentContainerStyle={styles.content}
            style={styles.scroll}
          >
            {entry.options && <PopupContent options={entry.options} />}
          </ScrollView>
        </View>
      </View>
    </Animated.View>
  );
}

/** A plain AlertDialog: the popup's route, but the barrier closes it when tapped. */
function AlertDialogRoute({
  entry,
  alert,
}: {
  entry: Entry;
  alert: AlertDialogOptions;
}) {
  const safe = useContext(SafeAreaInsetsContext);
  // _scalePadding of textScaler.scale(14) / 14: lerp(1, 1/3, clamp(scale, 1, 2) − 1).
  const textScale = useScalingFactor(14);
  const scale = 1 + (1 / 3 - 1) * (Math.min(Math.max(textScale, 1), 2) - 1);
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { opacity: entry.opacity }]}
      pointerEvents={entry.closing ? 'none' : 'auto'}
    >
      <View
        style={[StyleSheet.absoluteFill, styles.barrier]}
        onStartShouldSetResponder={() => true}
        onResponderRelease={popPopup}
        testID="popup-barrier"
      />
      <View
        style={[
          styles.inset,
          safe && {
            paddingTop: safe.top + INSET_VERTICAL,
            paddingBottom: safe.bottom + INSET_VERTICAL,
            paddingLeft: safe.left + INSET_HORIZONTAL,
            paddingRight: safe.right + INSET_HORIZONTAL,
          },
        ]}
        pointerEvents="box-none"
      >
        <View
          style={[styles.alert, { backgroundColor: alert.backgroundColor }]}
          accessibilityViewIsModal
        >
          <View
            style={{
              paddingLeft: 24 * scale,
              paddingRight: 24 * scale,
              paddingTop: 24 * scale,
            }}
          >
            <Text style={alertTitleStyle}>{alert.title}</Text>
          </View>
          <View
            style={[
              styles.alertContent,
              { paddingLeft: 24 * scale, paddingRight: 24 * scale },
            ]}
          >
            <Text style={alertContentStyle}>{alert.content}</Text>
          </View>
          <View style={styles.alertActions}>{alert.actions}</View>
        </View>
      </View>
    </Animated.View>
  );
}

/** A general dialog: the barrier (Curves.ease) and the page (linear) fade on one clock. */
function GeneralDialogRoute({
  entry,
  general,
}: {
  entry: Entry;
  general: Required<GeneralDialogOptions>;
}) {
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={entry.closing ? 'none' : 'auto'}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: general.barrierColor,
            opacity: entry.opacity.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
              easing: ease,
            }),
          },
        ]}
        onStartShouldSetResponder={() => true}
      />
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: entry.opacity }]}
        pointerEvents="box-none"
        accessibilityViewIsModal
      >
        {general.pageBuilder()}
      </Animated.View>
    </View>
  );
}

// AlertDialog content inherits bodyMedium; Text styles in popups.dart merge over it.
const titleStyle = toRN(
  merge(ambientTextStyle, {
    fontSize: 20,
    fontWeight: 'bold',
    color: MaterialColors.white,
  }),
);
const messageStyle = toRN(
  merge(ambientTextStyle, {
    fontSize: 14,
    color: kCartellLightGray,
    height: 1.4,
  }),
);
// AlertDialog's DefaultTextStyles: headlineSmall and bodyMedium, in onSurface.
const alertTitleStyle = toRN(merge(ambientTextStyle, M3.headlineSmall));
const alertContentStyle = toRN(ambientTextStyle);
// MaterialButton labels inherit labelLarge.
const okayLabelStyle = toRN(
  merge(M3.labelLarge, {
    fontSize: 16,
    fontWeight: '600',
    color: kCartellBlack,
  }),
);
const cancelLabelStyle = toRN(
  merge(M3.labelLarge, {
    fontSize: 16,
    fontWeight: '600',
    color: MaterialColors.white,
  }),
);

/**
 * An empty Flutter Text still takes one line of its style's height (font size × height). An empty
 * React Native Text measures taller than its line height on Android, so the line is a plain box.
 * Measured on the RMX5070 (2026-10-14, Test Connection: empty title and message): within 1 px.
 */
function EmptyLine({ style }: { style: TextStyle }) {
  return (
    <View style={{ height: style.lineHeight }} testID="popup-empty-line" />
  );
}

function PopupContent({ options }: { options: PopupOptions }) {
  const {
    title,
    message,
    okayButtonLabel,
    onOkay,
    cancelButtonLabel,
    onCancel,
    body,
    icon = FontAwesomeIcons.circleExclamation,
    showCancel,
  } = options;
  const renderCancel =
    showCancel ?? (cancelButtonLabel !== undefined || onCancel !== undefined);
  const okay = () => (onOkay ? onOkay() : popPopup());
  const cancel = () => (onCancel ? onCancel() : popPopup());

  return (
    <>
      <View style={styles.iconSlot}>
        <Icon icon={icon} color={kCartellYellow} size={48} />
      </View>
      <View style={styles.titleSlot}>
        {title === '' ? (
          <EmptyLine style={titleStyle} />
        ) : (
          <Text style={[titleStyle, styles.centre]}>{title}</Text>
        )}
      </View>
      <View style={styles.messageSlot}>
        {message === '' ? (
          <EmptyLine style={messageStyle} />
        ) : (
          <Text style={[messageStyle, styles.centre]}>{message}</Text>
        )}
      </View>
      {body !== undefined && <View style={styles.bodySlot}>{body}</View>}
      {renderCancel ? (
        <View style={styles.row}>
          <View style={styles.cancelCell}>
            <MaterialPill
              color={kCartellDarkGray}
              elevation={3}
              minWidth="stretch"
              height={10}
              onPress={cancel}
            >
              <Text style={cancelLabelStyle}>
                {cancelButtonLabel ?? 'Cancel'}
              </Text>
            </MaterialPill>
          </View>
          <View style={styles.okayCell}>
            <MaterialPill
              color={kCartellBlue}
              elevation={3}
              minWidth="stretch"
              height={10}
              onPress={okay}
            >
              <Text style={okayLabelStyle}>{okayButtonLabel ?? 'Okay'}</Text>
            </MaterialPill>
          </View>
        </View>
      ) : (
        <MaterialPill
          color={kCartellBlue}
          elevation={3}
          minWidth={200}
          height={10}
          onPress={okay}
        >
          <Text style={okayLabelStyle}>{okayButtonLabel ?? 'Okay'}</Text>
        </MaterialPill>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  barrier: { backgroundColor: MaterialColors.black54 },
  inset: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: INSET_HORIZONTAL,
    paddingVertical: INSET_VERTICAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialog: {
    backgroundColor: kCartellBlack,
    borderRadius: 16,
    minWidth: 280,
    maxWidth: '100%',
    maxHeight: '100%',
    overflow: 'hidden',
  },
  scroll: { flexGrow: 0 },
  alert: {
    borderRadius: 28,
    minWidth: 280,
    maxWidth: '100%',
    maxHeight: '100%',
  },
  alertContent: { paddingTop: 16, paddingBottom: 24, flexShrink: 1 },
  alertActions: {
    paddingLeft: 24,
    paddingRight: 24,
    paddingBottom: 24,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    columnGap: 8,
  },
  content: {
    paddingLeft: 24,
    paddingRight: 24,
    paddingTop: 16,
    paddingBottom: 24,
    alignItems: 'center',
  },
  iconSlot: { paddingBottom: 16 },
  titleSlot: { paddingBottom: 12, alignSelf: 'stretch' },
  messageSlot: { paddingBottom: 24, alignSelf: 'stretch' },
  // Flutter's Column gives the body loose constraints the dialog's width: a body that sizes to
  // its content is centred, one that takes all it is given (a TextField, `alignSelf: 'stretch'`
  // here) spans the dialog.
  bodySlot: { paddingBottom: 16, alignSelf: 'stretch', alignItems: 'center' },
  centre: { textAlign: 'center' },
  row: { flexDirection: 'row', alignSelf: 'stretch' },
  cancelCell: { flex: 1, paddingRight: 8 },
  okayCell: { flex: 1, paddingLeft: 8 },
});
