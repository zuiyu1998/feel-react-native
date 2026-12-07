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
