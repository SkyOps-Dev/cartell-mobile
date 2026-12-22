const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withSentryConfig } = require('@sentry/react-native/metro');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * withSentryConfig stamps each bundle and its source map with a debug ID, so Sentry can show
 * readable stack traces for release builds (Flutter's sentry_dart_plugin symbol upload).
 *
 * The minifier keeps class names: Sentry breadcrumbs record a hub message's or an error's type by
 * its class name, as Flutter records `runtimeType` (src/services/reportError.ts runtimeTypeName).
 * Everything else is Metro's default minifier configuration.
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  transformer: {
    minifierConfig: {
      keep_classnames: true,
      mangle: {
        toplevel: false,
        keep_classnames: true,
      },
      output: {
        ascii_only: true,
        quote_style: 3,
        wrap_iife: true,
      },
      sourceMap: {
        includeSources: false,
      },
      toplevel: false,
      compress: {
        reduce_funcs: false,
        keep_classnames: true,
      },
    },
  },
};

module.exports = withSentryConfig(
  mergeConfig(getDefaultConfig(__dirname), config),
);
