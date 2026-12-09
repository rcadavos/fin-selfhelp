const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// `@shared/*` (see tsconfig.json) resolves to the web app's `src/lib/shared`, which sits
// outside this project — Metro only bundles files inside its watch folders.
// Otto's drawings are bundled straight from the web's `public/mascot`, the folder his
// generator writes to, so the app never keeps copies that could drift from the web's.
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "../src/lib/shared"),
  path.resolve(__dirname, "../public/mascot"),
];

module.exports = withNativeWind(config, { input: "./src/global.css" });
