/* eslint-env jest */
/**
 * Jest 全局初始化：替换原生 AsyncStorage 为内存实现。
 *
 * @format
 */

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();

  const api = {
    getItem: jest.fn(async key => (store.has(key) ? store.get(key) : null)),
    setItem: jest.fn(async (key, value) => {
      store.set(key, String(value));
    }),
    removeItem: jest.fn(async key => {
      store.delete(key);
    }),
    clear: jest.fn(async () => {
      store.clear();
    }),
    getAllKeys: jest.fn(async () => Array.from(store.keys())),
    multiGet: jest.fn(async keys =>
      keys.map(key => [key, store.has(key) ? store.get(key) : null]),
    ),
    multiSet: jest.fn(async pairs => {
      pairs.forEach(([key, value]) => store.set(key, String(value)));
    }),
    multiRemove: jest.fn(async keys => {
      keys.forEach(key => store.delete(key));
    }),
  };

  return { __esModule: true, default: api, ...api };
});

jest.mock('react-native-fast-image', () => {
  const React = require('react');
  const { Image } = require('react-native');
  const FastImage = props => React.createElement(Image, props);
  FastImage.resizeMode = {
    contain: 'contain',
    cover: 'cover',
    stretch: 'stretch',
    center: 'center',
  };
  FastImage.priority = { low: 'low', normal: 'normal', high: 'high' };
  FastImage.cacheControl = {
    immutable: 'immutable',
    web: 'web',
    cacheOnly: 'cacheOnly',
  };
  return { __esModule: true, default: FastImage };
});

jest.mock('react-native-bootsplash', () => ({
  __esModule: true,
  default: {
    hide: jest.fn().mockResolvedValue(undefined),
    isVisible: jest.fn(() => false),
    useHideAnimation: jest.fn(),
  },
}));
