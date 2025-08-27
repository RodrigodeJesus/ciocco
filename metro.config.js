// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname, {
  // Enable CSS support
  isCSSEnabled: true,
});

// Add any custom config to be passed to Metro
config.resolver = {
  ...config.resolver,
  sourceExts: ['js', 'jsx', 'json', 'ts', 'tsx', 'cjs', 'mjs'],
  assetExts: ['glb', 'gltf', 'png', 'jpg', 'ttf'],
  extraNodeModules: {
    'react-hook-form': __dirname + '/node_modules/react-hook-form',
  },
};

// Prevent Metro from processing anonymous files
config.watcher = {
  ...config.watcher,
  watchman: {
    ignore: ['**/node_modules/**', '**/<anonymous>/**'],
  },
};

module.exports = config;
