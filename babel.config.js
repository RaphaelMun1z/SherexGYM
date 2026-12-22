function inlineExpoBaseUrl({ types }) {
  return {
    visitor: {
      MemberExpression(path) {
        const { object, property, computed } = path.node;
        if (
          !computed &&
          types.isIdentifier(property, { name: 'EXPO_BASE_URL' }) &&
          types.isMemberExpression(object) &&
          !object.computed &&
          types.isIdentifier(object.object, { name: 'process' }) &&
          types.isIdentifier(object.property, { name: 'env' })
        ) {
          const baseUrl = (process.env.EXPO_BASE_URL ?? '').replace(/^\/+|\/+$/g, '');
          path.replaceWith(types.stringLiteral(baseUrl));
        }
      },
    },
  };
}

module.exports = function configureBabel(api) {
  api.cache.using(() => process.env.EXPO_BASE_URL ?? '');
  return {
    presets: ['babel-preset-expo'],
    plugins: [inlineExpoBaseUrl],
  };
};
