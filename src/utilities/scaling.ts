// Port of frontend/lib/utilities/scaling.dart (spec 18 §1): how much the OS font size enlarges text
// of a given size, for the screens that reflow at a threshold.
//
// Flutter's textScaler.scale(size) is the engine's PlatformDispatcher.scaleFontSize (Flutter
// 3.41.9): on Android 14 (API 34) and later it asks Android how big each whole size is drawn
// (CartellFontScale, FontScaleModule.kt), which follows the system's non-linear font scaling, and
// interpolates between the two whole sizes around a fractional one. Everywhere else, and whenever
// that answer is missing, it multiplies by the font scale. React Native's own text is drawn by
// Android's SP conversion too, so this matches what is on screen.

import { NativeModules, Platform, useWindowDimensions } from 'react-native';

type FontScaleNative = { scaleFontSize(fontSize: number): number };

const native = (): FontScaleNative | undefined =>
  NativeModules.CartellFontScale as FontScaleNative | undefined;

// _cachedFontSizes: whole size → scaled size, cleared when the font scale changes.
let cachedScale: number | undefined;
let cachedSizes = new Map<number, number>();

/** _scaleAndMemoize: Android's size for a whole font size, or null when it has none. */
function scaleWhole(fontSize: number, fontScale: number): number | null {
  if (!(Platform.OS === 'android' && Platform.Version >= 34)) {
    return null;
  }
  if (cachedScale !== fontScale) {
    cachedScale = fontScale;
    cachedSizes = new Map();
  }
  const cached = cachedSizes.get(fontSize);
  if (cached !== undefined) {
    return cached;
  }
  const scaled = native()?.scaleFontSize(fontSize);
  if (scaled === undefined || !(scaled >= 0)) {
    return null;
  }
  cachedSizes.set(fontSize, scaled);
  return scaled;
}

/** PlatformDispatcher.scaleFontSize(unscaledFontSize), for the given font scale. */
export function scaleFontSize(fontSize: number, fontScale: number): number {
  if (fontScale === 1) {
    return fontSize;
  }
  const floor = Math.floor(fontSize);
  const ceil = Math.ceil(fontSize);
  if (floor === ceil) {
    return scaleWhole(floor, fontScale) ?? fontSize * fontScale;
  }
  const lower = scaleWhole(floor, fontScale);
  const upper = scaleWhole(ceil, fontScale);
  if (lower === null || upper === null) {
    return fontSize * fontScale;
  }
  return lower + (upper - lower) * (fontSize - floor);
}

/** getScalingFactor(context, fontSize): textScaler.scale(fontSize) / fontSize. */
export function useScalingFactor(fontSize: number): number {
  const { fontScale } = useWindowDimensions();
  return scaleFontSize(fontSize, fontScale) / fontSize;
}

/** bigFont(context, fontSize): the scaling factor at that size is above 1.4. */
export function useBigFont(fontSize: number): boolean {
  return useScalingFactor(fontSize) > 1.4;
}
