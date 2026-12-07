import AsyncStorage from '@react-native-async-storage/async-storage';

import { createSeedState } from './seed';
import type { DbState } from './types';

const STORAGE_KEY = 'feel/mock-db/v1';

let state: DbState | null = null;

/** 读取 mock 库：首次从 AsyncStorage 恢复，没有则用种子数据初始化。 */
export async function loadDb(): Promise<DbState> {
  if (state) {
    return state;
  }

  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      state = JSON.parse(raw) as DbState;
    } catch {
      state = createSeedState();
    }
  } else {
    state = createSeedState();
    await saveDb();
  }

  return state;
}

export async function saveDb(): Promise<void> {
  if (state) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

/** 重置为种子数据（设置页「重置演示数据」用）。 */
export async function resetDb(): Promise<void> {
  state = createSeedState();
  await saveDb();
}
