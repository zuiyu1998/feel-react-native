import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEMO_PASSWORD, hashPassword } from './password';
import { COMMUNITY, createSeedState } from './seed';

// 启动时冻结一份种子快照；每次初始化都从 JSON 还原，避免共享对象被用例/用户操作污染。
const SEED_JSON = JSON.stringify(createSeedState());

function createFreshSeed(): DbState {
  return JSON.parse(SEED_JSON) as DbState;
}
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
      const parsed = JSON.parse(raw) as Partial<DbState>;
      const seed = createFreshSeed();
      const now = new Date().toISOString();
      // 兼容旧版本持久化数据：补齐后续新增的字段，避免 undefined 崩溃或规则扫描不到文章。
      state = {
        ...seed,
        ...parsed,
        articles: (parsed.articles ?? seed.articles).map(article => ({
          ...article,
          status: article.status ?? 'published',
          publishedAt: article.publishedAt ?? article.updatedAt ?? now,
          updatedAt: article.updatedAt ?? article.publishedAt ?? now,
          kind: article.kind ?? 'article',
          coverColor: article.coverColor ?? '#334155',
          coverUrl: article.coverUrl ?? null,
          durationSeconds: article.durationSeconds ?? null,
        })),
        stats: (parsed.stats ?? seed.stats).map(item => ({
          ...item,
          likes: item.likes ?? 0,
        })),
        users: (parsed.users ?? seed.users).map(user => ({
          ...user,
          nicknameChangedAt: user.nicknameChangedAt ?? null,
        })),
        accounts: (parsed.accounts ?? seed.accounts).map(account => ({
          ...account,
          // 旧版本 mock 账号没有密码：本地迁移为演示密码，避免升级后无法登录
          passwordHash: account.passwordHash ?? hashPassword(DEMO_PASSWORD),
        })),
        communities: parsed.communities ?? seed.communities,
        communityMembers: parsed.communityMembers ?? seed.communityMembers,
        announcements: parsed.announcements ?? seed.announcements,
        communityPins: parsed.communityPins ?? seed.communityPins,
        communitySanctions: parsed.communitySanctions ?? [],
        reports: (parsed.reports ?? seed.reports).map(report => ({
          ...report,
          communityId: report.communityId ?? COMMUNITY.id,
        })),
        signedIn: parsed.signedIn ?? true,
        // 旧版本没有 comments 字段：回填种子评论（显式空数组则尊重用户删除结果）。
        comments: parsed.comments ?? seed.comments,
        likedArticleIds: parsed.likedArticleIds ?? [],
        viewed: parsed.viewed ?? [],
        savedArticleIds: parsed.savedArticleIds ?? [],
        lastDispatch: parsed.lastDispatch ?? null,
      };
    } catch {
      state = createFreshSeed();
    }
  } else {
    state = createFreshSeed();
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
  state = createFreshSeed();
  await saveDb();
}
