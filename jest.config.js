module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // 这些依赖会以 ESM 形式发布，需要交给 babel-jest 转译（包含 preset 的默认白名单）。
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-native-async-storage|@react-native-vector-icons|@react-navigation|@tanstack|zustand)/)',
  ],
};
