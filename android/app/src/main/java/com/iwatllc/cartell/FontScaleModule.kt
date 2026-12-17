package com.iwatllc.cartell

import android.util.TypedValue
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

// Port of the Flutter engine's font scaling on Android 14+ (Flutter 3.41.9, FlutterJNI
// .getScaledFontSize): textScaler.scale(size) asks Android how big text of that size is drawn,
// TypedValue.applyDimension(COMPLEX_UNIT_SP, size, metrics) / density. From Android 14 (API 34)
// that follows the system's non-linear font scaling: large sizes grow less than small ones.
// Called only on API 34+ from src/utilities/scaling.ts, which keeps the engine's per-size cache
// and its interpolation. iOS has no half: Flutter's engine scales linearly there, as RN does.
class FontScaleModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "CartellFontScale"

  @ReactMethod(isBlockingSynchronousMethod = true)
  fun scaleFontSize(fontSize: Double): Double {
    val resources =
        reactApplicationContext.currentActivity?.resources ?: reactApplicationContext.resources
    val metrics = resources.displayMetrics
    return (TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, fontSize.toFloat(), metrics) /
            metrics.density)
        .toDouble()
  }
}
