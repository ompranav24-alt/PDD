module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // react-native-reanimated 4.x no longer needs the babel plugin
    // The plugin is now bundled inside the library itself
  };
};
