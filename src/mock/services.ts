import { loadDb, resetDb as resetMockDb, saveDb } from './db';
import { SMS_MOCK_CODE, hashPassword, isValidPassword } from './password';
import { dispatchGrants, isMutual, topBadges } from './engine';
import type {
  ActivityEvent,
  Announcement,
  Article,
  ArticleStats,
  ArticleView,
  BadgeDetail,
  CommentThread,
  CommentWithAuthor,
  Community,
  CommunityMember,
  CommunityMemberRanking,
  CommunityPin,
  CommunityRecommendation,
  CommunityRecord,
  CommunityRole,
  CommunitySanction,
  CommunityStats,
  CommunityWorkRanking,
  ContentKind,
  DbState,
  Media,
  MyCommunity,
  MyProfile,
  PersonDetail,
  ReactionKind,
  Report,
  ReportTarget,
  Permission,
  Session,
  User,
  UserRole,
  WorkListItem,
} from './types';

const NETWORK_DELAY_MS = 180;

const delay = () =>
  new Promise<void>(resolve => setTimeout(resolve, NETWORK_DELAY_MS));

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export type ListQuery = { limit?: number; cursor?: string | null };
export type MyWorksStatus = 'published' | 'draft' | 'all';

function windowList<T>(items: T[], query: ListQuery = {}): T[] {
  const limit = query.limit ?? DEFAULT_LIMIT;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new Error(`limit 需在 1–${MAX_LIMIT} 之间`);
  }
  let offset = 0;
  if (query.cursor != null && query.cursor !== '') {
    if (/^\d+$/.test(query.cursor)) {
      offset = Number(query.cursor);
    } else {
      // 契约游标是「上一页最后一条」的不透明字符串；mock 用该条目的 id 表示。
      const cursor = query.cursor;
      const index = items.findIndex(item => {
        const record = item as { id?: unknown } | null;
        return (
          !!record && typeof record.id === 'string' && record.id === cursor
        );
      });
      if (index < 0) {
        throw new Error('cursor 无效');
      }
      offset = index + 1;
    }
  }
  return items.slice(offset, offset + limit);
}

function totalBadges(grants: { userId: string }[], userId: string): number {
  return grants.filter(grant => grant.userId === userId).length;
}

function excerptOf(body: string): string {
  return body.replace(/\s+/g, ' ').slice(0, 60);
}

function emptyStats(articleId: string): ArticleStats {
  return { articleId, views: 0, uniqueViews: 0, savedBy: 0, likes: 0 };
}

function statsOf(stats: ArticleStats[], articleId: string): ArticleStats {
  return (
    stats.find(item => item.articleId === articleId) ?? emptyStats(articleId)
  );
}

function isDeleted(deletedWorkIds: string[], articleId: string): boolean {
  return deletedWorkIds.includes(articleId);
}

/** 软删除作品；若删除的是问题，则级联软删除其下所有回答（v4.7）。 */
function softDeleteWorkInDb(db: DbState, articleId: string): void {
  if (!db.deletedWorkIds.includes(articleId)) {
    db.deletedWorkIds.push(articleId);
  }
  const target = db.articles.find(item => item.id === articleId);
  if (target?.kind === 'question') {
    for (const answer of db.articles) {
      if (
        answer.kind === 'answer' &&
        answer.questionId === articleId &&
        !db.deletedWorkIds.includes(answer.id)
      ) {
        db.deletedWorkIds.push(answer.id);
      }
    }
  }
}

const DEFAULT_COMMUNITY_ID = 'c-run';
const MAX_COMMUNITIES_PER_USER = 5;
const MAX_PINS_PER_COMMUNITY = 3;
const COMMUNITY_ROLES: CommunityRole[] = [
  'owner',
  'admin',
  'moderator',
  'member',
];
const CONTENT_KINDS: ContentKind[] = ['article', 'video', 'question', 'answer'];

function findCommunityRecord(
  db: DbState,
  communityId: string,
): CommunityRecord | undefined {
  return db.communities.find(item => item.id === communityId);
}

function requireCommunityRecord(
  db: DbState,
  communityId: string,
): CommunityRecord {
  const record = findCommunityRecord(db, communityId);
  if (!record) {
    throw new Error('社区不存在');
  }
  return record;
}

function communityNameOf(db: DbState, communityId: string): string {
  return findCommunityRecord(db, communityId)?.name ?? '社区';
}

function primaryCommunityId(
  db: DbState,
  userId: string = db.currentUserId,
): string {
  return (
    db.users.find(user => user.id === userId)?.communityId ??
    DEFAULT_COMMUNITY_ID
  );
}

function actorOf(db: DbState): User | null {
  return db.users.find(user => user.id === db.currentUserId) ?? null;
}

function requireSignedInUser(db: DbState): User {
  if (!db.signedIn) {
    throw new Error('请先登录');
  }
  const user = actorOf(db);
  if (!user) {
    throw new Error('找不到当前用户');
  }
  return user;
}

function membershipOf(db: DbState, communityId: string, userId: string) {
  return db.communityMembers.find(
    item => item.communityId === communityId && item.userId === userId,
  );
}

function communityRoleFor(
  db: DbState,
  communityId: string,
  userId: string,
): CommunityRole | null {
  return membershipOf(db, communityId, userId)?.role ?? null;
}

function toCommunity(db: DbState, record: CommunityRecord): Community {
  const membership = membershipOf(db, record.id, db.currentUserId);
  const announcements = db.announcements
    .filter(item => item.communityId === record.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    id: record.id,
    name: record.name,
    description: record.description,
    avatarColor: record.avatarColor,
    rules: record.rules,
    status: record.status,
    memberCount: db.communityMembers.filter(
      item => item.communityId === record.id,
    ).length,
    workCount: db.articles.filter(
      article =>
        article.communityId === record.id &&
        article.status === 'published' &&
        !isDeleted(db.deletedWorkIds, article.id),
    ).length,
    createdAt: record.createdAt,
    joined: !!membership,
    myRole: membership?.role ?? null,
    latestAnnouncement: announcements[0] ?? null,
  };
}

function communityMembersList(
  db: DbState,
  communityId: string,
  options: ListQuery & { role?: CommunityRole; q?: string } = {},
): CommunityMember[] {
  requireCommunityRecord(db, communityId);
  if (options.role && !COMMUNITY_ROLES.includes(options.role)) {
    throw new Error('role 参数无效');
  }
  const keyword = options.q?.trim().toLowerCase() ?? '';

  const items = db.communityMembers
    .filter(item => item.communityId === communityId)
    .map(item => {
      const user = db.users.find(u => u.id === item.userId);
      if (!user) {
        return null;
      }
      return {
        user,
        badgeCount: totalBadges(db.grants, user.id),
        lastActiveAt: user.lastActiveAt,
        role: item.role,
        joinedAt: item.joinedAt,
      };
    })
    .filter((item): item is CommunityMember => item !== null)
    .filter(item => !options.role || item.role === options.role)
    .filter(
      item => !keyword || item.user.nickname.toLowerCase().includes(keyword),
    )
    .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));

  return windowList(items, options);
}

function communityWorksList(
  db: DbState,
  communityId: string,
  options: ListQuery & {
    kind?: ContentKind;
    feed?: 'latest' | 'pinned' | 'featured';
    q?: string;
  } = {},
): WorkListItem[] {
  requireCommunityRecord(db, communityId);
  const feed = options.feed ?? 'latest';
  if (!['latest', 'pinned', 'featured'].includes(feed)) {
    throw new Error('feed 参数无效');
  }
  if (options.kind && !CONTENT_KINDS.includes(options.kind)) {
    throw new Error('kind 参数无效');
  }

  const base = db.articles.filter(
    article =>
      article.communityId === communityId &&
      article.status === 'published' &&
      !isDeleted(db.deletedWorkIds, article.id),
  );

  let ordered: Article[];
  if (feed === 'latest') {
    ordered = [...base].sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    );
  } else {
    ordered = db.communityPins
      .filter(
        pin =>
          pin.communityId === communityId &&
          pin.kind === (feed === 'pinned' ? 'pin' : 'feature'),
      )
      .sort((a, b) => b.pinnedAt.localeCompare(a.pinnedAt))
      .map(pin => base.find(article => article.id === pin.workId))
      .filter((article): article is Article => !!article);
  }

  const kindFiltered = options.kind
    ? ordered.filter(article => article.kind === options.kind)
    : ordered;

  const keyword = options.q?.trim().toLowerCase() ?? '';
  if (keyword.length > 50) {
    throw new Error('搜索词最多 50 字');
  }
  const filtered = keyword
    ? kindFiltered.filter(
        article =>
          article.title.toLowerCase().includes(keyword) ||
          article.body.toLowerCase().includes(keyword),
      )
    : kindFiltered;

  const items = filtered
    .map(article => {
      const author = db.users.find(user => user.id === article.authorId);
      return author
        ? toListItem(article, statsOf(db.stats, article.id), author)
        : null;
    })
    .filter((item): item is WorkListItem => item !== null);

  return windowList(items, options);
}

function recommendedWorksForCommunity(
  db: DbState,
  communityId: string,
  limit = 20,
): WorkListItem[] {
  requireCommunityRecord(db, communityId);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error('limit 需在 1–50 之间');
  }
  return db.articles
    .filter(
      article =>
        article.communityId === communityId &&
        article.status === 'published' &&
        !isDeleted(db.deletedWorkIds, article.id),
    )
    .map(article => {
      const stats = statsOf(db.stats, article.id);
      return {
        article,
        stats,
        score: stats.uniqueViews + stats.savedBy * 5,
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return (b.article.publishedAt ?? b.article.updatedAt).localeCompare(
        a.article.publishedAt ?? a.article.updatedAt,
      );
    })
    .slice(0, limit)
    .map(item => {
      const author = db.users.find(user => user.id === item.article.authorId);
      return author ? toListItem(item.article, item.stats, author) : null;
    })
    .filter((item): item is WorkListItem => item !== null);
}

function assertCanParticipate(
  db: DbState,
  communityId: string,
  user: User,
  action: 'post' | 'comment',
): void {
  if (!membershipOf(db, communityId, user.id)) {
    throw new Error(
      action === 'post'
        ? '请先加入该社区后再发布内容'
        : '请先加入该社区后再评论',
    );
  }
  if (findCommunityRecord(db, communityId)?.status === 'archived') {
    throw new Error('社区已归档，只读');
  }
  const sanction = db.communitySanctions.find(
    item => item.communityId === communityId && item.userId === user.id,
  );
  if (sanction?.banned) {
    throw new Error('你已被该社区封禁');
  }
  if (
    sanction?.mutedUntil &&
    new Date(sanction.mutedUntil).getTime() > Date.now()
  ) {
    throw new Error('你已被该社区禁言');
  }
}

function canManageCommunity(
  db: DbState,
  communityId: string,
  user: User,
): boolean {
  if (user.role === 'operator') {
    return true;
  }
  const role = communityRoleFor(db, communityId, user.id);
  return role === 'owner' || role === 'admin';
}

function canModerateCommunity(
  db: DbState,
  communityId: string,
  user: User,
): boolean {
  if (user.role === 'operator') {
    return true;
  }
  const role = communityRoleFor(db, communityId, user.id);
  return role === 'owner' || role === 'admin' || role === 'moderator';
}

function requireCommunityManager(db: DbState, communityId: string): User {
  const user = requireSignedInUser(db);
  if (!canManageCommunity(db, communityId, user)) {
    throw new Error('没有权限管理该社区');
  }
  return user;
}

function requireCommunityModerator(db: DbState, communityId: string): User {
  const user = requireSignedInUser(db);
  if (!canModerateCommunity(db, communityId, user)) {
    throw new Error('没有权限管理该社区');
  }
  return user;
}

function managedCommunityIds(db: DbState, user: User): string[] {
  if (user.role === 'moderator' || user.role === 'operator') {
    return db.communities.map(item => item.id);
  }
  return db.communityMembers
    .filter(
      item =>
        item.userId === user.id &&
        (item.role === 'owner' ||
          item.role === 'admin' ||
          item.role === 'moderator'),
    )
    .map(item => item.communityId);
}

function toListItem(
  article: Article,
  stats: ArticleStats,
  author: User,
): WorkListItem {
  return {
    id: article.id,
    authorId: article.authorId,
    communityId: article.communityId,
    title: article.title,
    excerpt: excerptOf(article.body),
    status: article.status,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    kind: article.kind,
    coverColor: article.coverColor,
    coverUrl: article.coverUrl,
    durationSeconds: article.durationSeconds,
    questionId: article.questionId,
    stats,
    author,
  };
}

/** 兼容旧接口：主社区成员列表（v5 新客户端用 fetchCommunityMembersOf）。 */
export async function fetchCommunityMembers(): Promise<CommunityMember[]> {
  const db = await loadDb();
  await delay();
  return communityMembersList(db, primaryCommunityId(db));
}

/** 兼容旧接口：主社区作品列表（v5 新客户端用 fetchCommunityWorks）。 */
export async function fetchCommunityArticles(
  query: ListQuery = {},
): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();
  return communityWorksList(db, primaryCommunityId(db), query);
}

export async function fetchPersonDetail(userId: string): Promise<PersonDetail> {
  const db = await loadDb();
  await delay();

  const user = db.users.find(item => item.id === userId);
  if (!user) {
    throw new Error('找不到这个玩家');
  }

  const viewerId = db.currentUserId;
  const badges = topBadges(db.grants, db.rules, userId, 20);
  const connected = db.connections.some(
    connection =>
      connection.userIds.includes(viewerId) &&
      connection.userIds.includes(userId),
  );
  const alreadyReacted = db.reactions.some(
    reaction =>
      reaction.fromUserId === viewerId &&
      reaction.onUserId === userId &&
      reaction.kind !== 'pass',
  );

  return {
    user,
    badges,
    totalBadges: totalBadges(db.grants, userId),
    connected,
    alreadyReacted,
    communityName: communityNameOf(db, primaryCommunityId(db, userId)),
  };
}

export async function sendFeedback(
  userId: string,
  kind: ReactionKind,
): Promise<{ connected: boolean }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能反馈');
  }

  const viewerId = db.currentUserId;
  db.reactions = db.reactions.filter(
    reaction =>
      !(reaction.fromUserId === viewerId && reaction.onUserId === userId),
  );
  db.reactions.push({
    fromUserId: viewerId,
    onUserId: userId,
    kind,
    createdAt: new Date().toISOString(),
  });

  let connected = false;
  if (kind !== 'pass' && isMutual(db.reactions, viewerId, userId)) {
    const exists = db.connections.some(
      connection =>
        connection.userIds.includes(viewerId) &&
        connection.userIds.includes(userId),
    );
    if (!exists) {
      db.connections.push({
        id: `c-${viewerId}-${userId}`,
        userIds: [viewerId, userId],
        createdAt: new Date().toISOString(),
      });
    }
    connected = true;
  }

  await saveDb();
  return { connected };
}

export async function resetMockData(): Promise<void> {
  await resetMockDb();
}

// ── 作品（发布链路 + 详情） ──────────────────────────

export async function fetchArticle(articleId: string): Promise<ArticleView> {
  const db = await loadDb();
  await delay();

  if (isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }

  const article = db.articles.find(item => item.id === articleId);
  if (!article) {
    throw new Error('作品不存在或已被删除');
  }
  const author = db.users.find(item => item.id === article.authorId);
  if (!author) {
    throw new Error('作者不存在');
  }
  const stats = statsOf(db.stats, articleId);

  return {
    article,
    author,
    stats,
    saved: db.savedArticleIds.includes(articleId),
    liked: db.likedArticleIds.includes(articleId),
    communityName: communityNameOf(db, article.communityId),
  };
}

/** 创建草稿（v1.2）：标题 1–100，正文 ≤20000，视频必须有时长。 */
export async function createWork(input: {
  title: string;
  body: string;
  kind: Article['kind'];
  coverColor: string;
  coverUrl?: string | null;
  durationSeconds?: number | null;
  questionId?: string | null;
  communityId?: string | null;
}): Promise<Article> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能创作');
  }
  const author = actorOf(db);
  if (!author) {
    throw new Error('找不到当前用户');
  }

  const title = input.title.trim();
  if (title.length < 1 || title.length > 100) {
    throw new Error('标题需要 1–100 个字符');
  }
  if (input.body.length > 20000) {
    throw new Error('正文最多 20000 字');
  }
  if (!input.coverColor || input.coverColor.length > 32) {
    throw new Error('封面色无效');
  }
  if (input.kind === 'video' && !input.durationSeconds) {
    throw new Error('视频作品需要时长');
  }
  if (input.kind === 'question' && input.durationSeconds != null) {
    throw new Error('提问不接受时长');
  }
  let targetCommunityId =
    input.communityId ?? primaryCommunityId(db, author.id);
  if (input.kind === 'answer') {
    if (!input.questionId) {
      throw new Error('回答必须指定问题');
    }
    const question = db.articles.find(item => item.id === input.questionId);
    if (
      !question ||
      question.kind !== 'question' ||
      isDeleted(db.deletedWorkIds, question.id)
    ) {
      throw new Error('问题不存在或已被删除');
    }
    if (input.communityId && input.communityId !== question.communityId) {
      throw new Error('回答必须与问题属于同一社区');
    }
    targetCommunityId = question.communityId;
  } else if (input.questionId) {
    throw new Error('只有回答可以指定问题');
  }
  requireCommunityRecord(db, targetCommunityId);
  assertCanParticipate(db, targetCommunityId, author, 'post');

  const now = new Date().toISOString();
  const article: Article = {
    id: `w-${Date.now()}`,
    authorId: db.currentUserId,
    communityId: targetCommunityId,
    title,
    body: input.body,
    status: 'draft',
    publishedAt: null,
    updatedAt: now,
    kind: input.kind,
    coverColor: input.coverColor,
    coverUrl: input.coverUrl ?? null,
    durationSeconds:
      input.kind === 'video' ? input.durationSeconds ?? null : null,
    questionId: input.kind === 'answer' ? input.questionId ?? null : null,
  };

  db.articles.push(article);
  db.stats.push(emptyStats(article.id));
  await saveDb();
  return article;
}

/** 编辑自己的草稿（v1.2）；已发布返回 work_locked。 */
export async function updateWork(
  articleId: string,
  patch: Partial<{
    title: string;
    body: string;
    coverColor: string;
    coverUrl: string | null;
    durationSeconds: number | null;
  }>,
): Promise<Article> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能编辑');
  }

  const article = db.articles.find(item => item.id === articleId);
  if (!article || isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }
  if (article.authorId !== db.currentUserId) {
    throw new Error('只能编辑自己的作品');
  }
  if (article.status === 'published') {
    throw new Error('已发布的作品不能编辑');
  }

  if (patch.title !== undefined) {
    const title = patch.title.trim();
    if (title.length < 1 || title.length > 100) {
      throw new Error('标题需要 1–100 个字符');
    }
    article.title = title;
  }
  if (patch.body !== undefined) {
    if (patch.body.length > 20000) {
      throw new Error('正文最多 20000 字');
    }
    article.body = patch.body;
  }
  if (patch.coverColor !== undefined) {
    article.coverColor = patch.coverColor;
  }
  if (patch.coverUrl !== undefined) {
    article.coverUrl = patch.coverUrl;
  }
  if (patch.durationSeconds !== undefined) {
    article.durationSeconds = patch.durationSeconds;
  }

  article.updatedAt = new Date().toISOString();
  await saveDb();
  return article;
}

/** 发布自己的草稿（v1.2）。 */
export async function publishWork(articleId: string): Promise<Article> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能发布');
  }

  const article = db.articles.find(item => item.id === articleId);
  if (!article || isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }
  if (article.authorId !== db.currentUserId) {
    throw new Error('只能发布自己的作品');
  }
  if (findCommunityRecord(db, article.communityId)?.status === 'archived') {
    throw new Error('社区已归档，只读');
  }
  if (article.status === 'published') {
    throw new Error('作品已发布');
  }

  const now = new Date().toISOString();
  article.status = 'published';
  article.publishedAt = now;
  article.updatedAt = now;

  await saveDb();
  return article;
}

/** 下架自己的作品（v3.0）。 */
export async function unpublishWork(articleId: string): Promise<Article> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能下架');
  }

  const article = db.articles.find(item => item.id === articleId);
  if (!article || isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }
  if (article.authorId !== db.currentUserId) {
    throw new Error('只能下架自己的作品');
  }
  if (article.status !== 'published') {
    throw new Error('作品尚未发布');
  }

  article.status = 'draft';
  article.publishedAt = null;
  article.updatedAt = new Date().toISOString();

  await saveDb();
  return article;
}

/** 软删除自己的作品（v3.0）；之后读取一律 not_found。 */
export async function deleteWork(articleId: string): Promise<void> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能删除');
  }

  const article = db.articles.find(item => item.id === articleId);
  if (!article || isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }
  if (article.authorId !== db.currentUserId) {
    throw new Error('只能删除自己的作品');
  }

  softDeleteWorkInDb(db, articleId);
  await saveDb();
}

/** 进入作品详情计一次 UV；同一账号同一天只计一次（D-01 简化版）。 */
export async function recordArticleView(
  articleId: string,
): Promise<{ counted: boolean }> {
  const db = await loadDb();
  await delay();

  if (isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }

  const today = new Date().toISOString().slice(0, 10);
  const seen = db.viewed.some(
    item => item.articleId === articleId && item.date === today,
  );

  if (!seen) {
    db.viewed.push({ articleId, date: today });
    const stats = db.stats.find(item => item.articleId === articleId);
    if (stats) {
      stats.views += 1;
      stats.uniqueViews += 1;
    }
    await saveDb();
  }

  return { counted: !seen };
}

export async function toggleArticleSave(
  articleId: string,
): Promise<{ saved: boolean }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能收藏');
  }
  if (
    isDeleted(db.deletedWorkIds, articleId) ||
    !db.articles.some(item => item.id === articleId)
  ) {
    throw new Error('作品不存在或已被删除');
  }

  const stats = db.stats.find(item => item.articleId === articleId);
  const saved = db.savedArticleIds.includes(articleId);

  if (saved) {
    db.savedArticleIds = db.savedArticleIds.filter(id => id !== articleId);
    if (stats && stats.savedBy > 0) {
      stats.savedBy -= 1;
    }
  } else {
    db.savedArticleIds.push(articleId);
    if (stats) {
      stats.savedBy += 1;
    }
  }

  await saveDb();
  return { saved: !saved };
}

/** 点赞 / 取消点赞作品（情绪表达，不产徽章）。 */
export async function toggleArticleLike(
  articleId: string,
): Promise<{ liked: boolean }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能点赞');
  }
  if (
    isDeleted(db.deletedWorkIds, articleId) ||
    !db.articles.some(item => item.id === articleId)
  ) {
    throw new Error('作品不存在或已被删除');
  }

  const stats = db.stats.find(item => item.articleId === articleId);
  const liked = db.likedArticleIds.includes(articleId);

  if (liked) {
    db.likedArticleIds = db.likedArticleIds.filter(id => id !== articleId);
    if (stats && stats.likes > 0) {
      stats.likes -= 1;
    }
  } else {
    db.likedArticleIds.push(articleId);
    if (stats) {
      stats.likes += 1;
    }
  }

  await saveDb();
  return { liked: !liked };
}

/** 我的作品（v1.3 支持 status + 分页；返回 WorkSummary）。 */
export async function fetchMyWorks(
  options: ListQuery & { status?: MyWorksStatus } = {},
): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();

  const status = options.status ?? 'published';
  if (!['published', 'draft', 'all'].includes(status)) {
    throw new Error('status 参数无效');
  }

  const author = db.users.find(user => user.id === db.currentUserId);
  if (!author) {
    throw new Error('找不到当前用户');
  }

  const items = db.articles
    .filter(article => article.authorId === db.currentUserId)
    .filter(article => !isDeleted(db.deletedWorkIds, article.id))
    .filter(article => status === 'all' || article.status === status)
    .sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    )
    .map(article => toListItem(article, statsOf(db.stats, article.id), author));

  return windowList(items, options);
}

/** 问题的回答列表（v4.7）：已发布回答，按发布时间倒序，keyset 分页。 */
export async function fetchQuestionAnswers(
  questionId: string,
  query: ListQuery = {},
): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();

  const question = db.articles.find(item => item.id === questionId);
  if (
    !question ||
    question.kind !== 'question' ||
    isDeleted(db.deletedWorkIds, questionId)
  ) {
    throw new Error('问题不存在或已被删除');
  }

  const items = db.articles
    .filter(
      article =>
        article.kind === 'answer' &&
        article.questionId === questionId &&
        article.status === 'published' &&
        !isDeleted(db.deletedWorkIds, article.id),
    )
    .sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    )
    .map(article => {
      const author = db.users.find(user => user.id === article.authorId);
      return author
        ? toListItem(article, statsOf(db.stats, article.id), author)
        : null;
    })
    .filter((item): item is WorkListItem => item !== null);

  return windowList(items, query);
}

/** 当前用户的徽章（按影响力降序，最多 20 枚）——开发面板演示用。 */
export async function fetchMyBadges() {
  const db = await loadDb();
  await delay();

  return topBadges(db.grants, db.rules, db.currentUserId, 20);
}

// ── 徽章 ──────────────────────────────────────────────

export async function fetchBadgeDetail(grantId: string): Promise<BadgeDetail> {
  const db = await loadDb();
  await delay();

  const grant = db.grants.find(item => item.id === grantId);
  if (!grant) {
    throw new Error('徽章不存在');
  }
  const rule = db.rules.find(item => item.id === grant.ruleId);
  if (!rule) {
    throw new Error('徽章规则不存在');
  }
  const article = db.articles.find(item => item.id === grant.articleId);

  return {
    badge: {
      grantId: grant.id,
      ruleId: grant.ruleId,
      name: rule.name,
      influence: rule.influence,
      awardedAt: grant.awardedAt,
      articleId: grant.articleId,
    },
    rule,
    article: article ? { id: article.id, title: article.title } : null,
    snapshot: grant.snapshot,
    awardedAt: grant.awardedAt,
  };
}

// ── 我的 ──────────────────────────────────────────────

export async function fetchMyProfile(): Promise<MyProfile> {
  const db = await loadDb();
  await delay();

  const user = db.users.find(item => item.id === db.currentUserId);
  if (!user) {
    throw new Error('找不到当前用户');
  }

  const wall = topBadges(db.grants, db.rules, db.currentUserId, 100);

  const myWorks = db.articles
    .filter(
      article =>
        article.authorId === db.currentUserId &&
        article.status === 'published' &&
        !isDeleted(db.deletedWorkIds, article.id),
    )
    .sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    );

  const stats = myWorks.reduce(
    (acc, article) => {
      const item = statsOf(db.stats, article.id);

      return {
        workCount: acc.workCount + 1,
        articleCount: acc.articleCount + (article.kind === 'article' ? 1 : 0),
        videoCount: acc.videoCount + (article.kind === 'video' ? 1 : 0),
        totalUniqueViews: acc.totalUniqueViews + item.uniqueViews,
        totalSaves: acc.totalSaves + item.savedBy,
      };
    },
    {
      workCount: 0,
      articleCount: 0,
      videoCount: 0,
      totalUniqueViews: 0,
      totalSaves: 0,
    },
  );

  return {
    user,
    preview: wall.slice(0, 20),
    wall,
    stats,
  };
}

export const MAX_COMMENT_LENGTH = 200;

function decorateComments(
  db: Awaited<ReturnType<typeof loadDb>>,
  articleId: string,
): CommentWithAuthor[] {
  return db.comments
    .filter(comment => comment.articleId === articleId)
    .map(comment => {
      const author = db.users.find(user => user.id === comment.authorId);
      if (!author) {
        return null;
      }
      const replyTo = comment.replyToUserId
        ? db.users.find(user => user.id === comment.replyToUserId)
        : null;
      return {
        ...comment,
        author,
        replyToNickname: replyTo?.nickname ?? null,
        liked: db.likedCommentIds.includes(comment.id),
      };
    })
    .filter((item): item is CommentWithAuthor => item !== null);
}

/** 作品评论：两级楼中楼（一级倒序、回复正序）；v1.3 支持分页。 */
export async function fetchArticleComments(
  articleId: string,
  query: ListQuery = {},
): Promise<CommentThread[]> {
  const db = await loadDb();
  await delay();

  if (
    isDeleted(db.deletedWorkIds, articleId) ||
    !db.articles.some(item => item.id === articleId)
  ) {
    throw new Error('作品不存在或已被删除');
  }

  const withAuthor = decorateComments(db, articleId);

  const threads = withAuthor
    .filter(comment => !comment.parentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(comment => ({
      comment,
      replies: withAuthor
        .filter(reply => reply.parentId === comment.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }));

  return windowList(threads, query);
}

/**
 * 发表评论 / 回复：情绪表达，不产徽章；仅登录用户可发。
 * parentId 传被回复的那条评论（一级或回复），统一挂到一级评论下，只做两层。
 */
export async function addComment(
  articleId: string,
  body: string,
  parentId?: string | null,
): Promise<CommentWithAuthor> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能评论');
  }

  const author = db.users.find(user => user.id === db.currentUserId);
  if (!author) {
    throw new Error('找不到当前用户');
  }

  const content = body.trim();
  if (content.length === 0) {
    throw new Error('评论不能为空');
  }
  if (content.length > MAX_COMMENT_LENGTH) {
    throw new Error(`评论最多 ${MAX_COMMENT_LENGTH} 字`);
  }
  const targetWork = db.articles.find(article => article.id === articleId);
  if (!targetWork || isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }
  assertCanParticipate(db, targetWork.communityId, author, 'comment');

  let rootId: string | null = null;
  let replyToUserId: string | null = null;
  if (parentId) {
    const parent = db.comments.find(item => item.id === parentId);
    if (!parent || parent.articleId !== articleId) {
      throw new Error('回复的评论不存在');
    }
    rootId = parent.parentId ?? parent.id;
    replyToUserId = parent.authorId;
  }

  const comment = {
    id: `comment-${Date.now()}`,
    articleId,
    authorId: db.currentUserId,
    parentId: rootId,
    replyToUserId,
    body: content,
    likes: 0,
    editedAt: null,
    createdAt: new Date().toISOString(),
  };

  db.comments.push(comment);
  await saveDb();
  return {
    ...comment,
    author,
    replyToNickname: replyToUserId
      ? db.users.find(user => user.id === replyToUserId)?.nickname ?? null
      : null,
    liked: false,
  };
}

/** 删除自己的评论（一级评论级联删除回复）。 */
export async function deleteComment(
  commentId: string,
): Promise<{ deleted: boolean }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能删除评论');
  }

  const comment = db.comments.find(item => item.id === commentId);
  if (!comment) {
    throw new Error('评论不存在');
  }
  if (comment.authorId !== db.currentUserId) {
    throw new Error('只能删除自己的评论');
  }

  db.comments = db.comments.filter(
    item => item.id !== commentId && item.parentId !== commentId,
  );
  await saveDb();
  return { deleted: true };
}

/** 编辑自己的评论（v3.0，1–200 字，写入 editedAt）。 */
export async function updateComment(
  commentId: string,
  body: string,
): Promise<CommentWithAuthor> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能编辑评论');
  }

  const comment = db.comments.find(item => item.id === commentId);
  if (!comment) {
    throw new Error('评论不存在');
  }
  if (comment.authorId !== db.currentUserId) {
    throw new Error('只能编辑自己的评论');
  }

  const content = body.trim();
  if (content.length === 0) {
    throw new Error('评论不能为空');
  }
  if (content.length > MAX_COMMENT_LENGTH) {
    throw new Error(`评论最多 ${MAX_COMMENT_LENGTH} 字`);
  }

  comment.body = content;
  comment.editedAt = new Date().toISOString();

  const author = db.users.find(user => user.id === comment.authorId);
  if (!author) {
    throw new Error('找不到作者');
  }

  await saveDb();
  return {
    ...comment,
    author,
    replyToNickname: comment.replyToUserId
      ? db.users.find(user => user.id === comment.replyToUserId)?.nickname ??
        null
      : null,
    liked: db.likedCommentIds.includes(comment.id),
  };
}

/** 点赞 / 取消点赞评论（v3.0，幂等切换）。 */
export async function toggleCommentLike(
  commentId: string,
): Promise<{ liked: boolean }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能点赞');
  }

  const comment = db.comments.find(item => item.id === commentId);
  if (!comment) {
    throw new Error('评论不存在');
  }

  const liked = db.likedCommentIds.includes(commentId);
  if (liked) {
    db.likedCommentIds = db.likedCommentIds.filter(id => id !== commentId);
    if (comment.likes > 0) {
      comment.likes -= 1;
    }
  } else {
    db.likedCommentIds.push(commentId);
    comment.likes += 1;
  }

  await saveDb();
  return { liked: !liked };
}

// ── 举报 / 审核 ──────────────────────────────────────

function createReport(
  db: Awaited<ReturnType<typeof loadDb>>,
  targetType: Report['targetType'],
  targetId: string,
  reason: string,
  communityId: string,
  target: ReportTarget,
): Report {
  const content = reason.trim();
  if (content.length === 0) {
    throw new Error('举报理由不能为空');
  }
  if (content.length > 200) {
    throw new Error('举报理由最多 200 字');
  }
  const exists = db.reports.some(
    report =>
      report.targetType === targetType &&
      report.targetId === targetId &&
      report.reporterId === db.currentUserId &&
      report.status === 'pending',
  );
  if (exists) {
    throw new Error('你已提交过举报，等待处理');
  }

  const report: Report = {
    id: `report-${Date.now()}`,
    communityId,
    targetType,
    targetId,
    reason: content,
    status: 'pending',
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    note: null,
    reporterId: db.currentUserId,
    target,
  };
  db.reports.push(report);
  return report;
}

/** 举报评论（v3.0）。 */
export async function reportComment(
  commentId: string,
  reason: string,
): Promise<Report> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能举报');
  }
  const comment = db.comments.find(item => item.id === commentId);
  if (!comment) {
    throw new Error('评论不存在');
  }
  const work = db.articles.find(item => item.id === comment.articleId);
  const report = createReport(
    db,
    'comment',
    commentId,
    reason,
    work?.communityId ?? DEFAULT_COMMUNITY_ID,
    {
      type: 'comment',
      workId: work?.id ?? null,
      workTitle: work?.title ?? null,
      authorId: comment.authorId,
      body: comment.body,
      excerpt: null,
    },
  );
  await saveDb();
  return report;
}

/** 举报作品（v4.0）。 */
export async function reportWork(
  articleId: string,
  reason: string,
): Promise<Report> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能举报');
  }
  const work = db.articles.find(item => item.id === articleId);
  if (!work || isDeleted(db.deletedWorkIds, articleId)) {
    throw new Error('作品不存在或已被删除');
  }

  const report = createReport(db, 'work', articleId, reason, work.communityId, {
    type: 'work',
    workId: work.id,
    workTitle: work.title,
    authorId: work.authorId,
    body: null,
    excerpt: excerptOf(work.body),
  });
  await saveDb();
  return report;
}

function requireModerator(db: Awaited<ReturnType<typeof loadDb>>): User {
  if (!db.signedIn) {
    throw new Error('登录后才能审核');
  }
  const user = db.users.find(item => item.id === db.currentUserId);
  if (!user || (user.role !== 'moderator' && user.role !== 'operator')) {
    throw new Error('没有审核权限');
  }
  return user;
}

/** 举报列表（v5.1）：平台 moderator/operator 可见全部；社区 owner/admin/moderator 仅见其管理社区。 */
export async function listModerationReports(
  options: ListQuery & {
    status?: Report['status'];
    communityId?: string;
  } = {},
): Promise<Report[]> {
  const db = await loadDb();
  await delay();

  const user = requireSignedInUser(db);
  const managed = managedCommunityIds(db, user);
  if (managed.length === 0) {
    throw new Error('没有审核权限');
  }

  const status = options.status ?? 'pending';
  if (!['pending', 'resolved', 'dismissed'].includes(status)) {
    throw new Error('status 参数无效');
  }
  if (options.communityId && !managed.includes(options.communityId)) {
    throw new Error('没有审核权限');
  }

  const list = db.reports
    .filter(report => report.status === status)
    .filter(report => managed.includes(report.communityId))
    .filter(
      report =>
        !options.communityId || report.communityId === options.communityId,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return windowList(list, options);
}

/** 处理举报（v4.0）：dismiss / delete_comment / delete_work。 */
export async function resolveReport(
  reportId: string,
  decision: 'dismiss' | 'delete_comment' | 'delete_work',
  note?: string | null,
): Promise<Report> {
  const db = await loadDb();
  await delay();

  const reviewer = requireSignedInUser(db);
  const managed = managedCommunityIds(db, reviewer);

  const report = db.reports.find(item => item.id === reportId);
  if (!report) {
    throw new Error('举报不存在');
  }
  if (!managed.includes(report.communityId)) {
    throw new Error('没有审核权限');
  }
  if (report.status !== 'pending') {
    throw new Error('举报已处理');
  }
  if (decision === 'delete_comment' && report.targetType !== 'comment') {
    throw new Error('处理决定与举报对象不匹配');
  }
  if (decision === 'delete_work' && report.targetType !== 'work') {
    throw new Error('处理决定与举报对象不匹配');
  }

  if (decision === 'delete_comment') {
    db.comments = db.comments.filter(
      item => item.id !== report.targetId && item.parentId !== report.targetId,
    );
    report.status = 'resolved';
  } else if (decision === 'delete_work') {
    softDeleteWorkInDb(db, report.targetId);
    report.status = 'resolved';
  } else {
    report.status = 'dismissed';
  }

  report.reviewedAt = new Date().toISOString();
  report.note = note ?? null;
  report.reporterId = report.reporterId || reviewer.id;

  await saveDb();
  return report;
}

/** 用户列表（v4.6，仅 roles:manage = operator），支持 role 筛选与分页。 */
export async function listModerationUsers(
  options: ListQuery & { role?: UserRole } = {},
): Promise<User[]> {
  const db = await loadDb();
  await delay();

  requireModerator(db);
  const viewer = db.users.find(item => item.id === db.currentUserId);
  if (!viewer || viewer.role !== 'operator') {
    throw new Error('没有角色管理权限');
  }

  const list = db.users
    .filter(user => !options.role || user.role === options.role)
    .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));

  return windowList(list, options);
}

/** 修改用户角色（v4.0，仅 operator，不能改自己）。 */
export async function setUserRole(
  userId: string,
  role: UserRole,
): Promise<User> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能操作');
  }
  const operator = db.users.find(item => item.id === db.currentUserId);
  if (!operator || operator.role !== 'operator') {
    throw new Error('只有运营可以修改角色');
  }
  if (userId === db.currentUserId) {
    throw new Error('不能修改自己的角色');
  }
  const target = db.users.find(item => item.id === userId);
  if (!target) {
    throw new Error('用户不存在');
  }

  target.role = role;
  await saveDb();
  return target;
}

// ── 媒体上传 / 导入草稿（v4.3） ──────────────────────

/** 上传图片（mock：只记录元数据，不存二进制）。 */
export async function uploadMedia(input: {
  mime: string;
  size: number;
  dataUrl?: string;
  uri?: string;
  name?: string;
}): Promise<Media> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能上传');
  }
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!allowed.includes(input.mime)) {
    throw new Error('不支持的图片格式');
  }
  if (!Number.isFinite(input.size) || input.size <= 0) {
    throw new Error('图片大小无效');
  }
  if (input.size > 5 * 1024 * 1024) {
    throw new Error('图片过大');
  }

  const id = `media-${Date.now()}`;
  const media: Media = {
    id,
    url: `/media/${id}`,
    mime: input.mime,
    size: input.size,
  };
  db.media.push(media);
  await saveDb();
  return media;
}

/** 读取媒体元数据（mock：无二进制内容）。 */
export async function fetchMedia(mediaId: string): Promise<Media> {
  const db = await loadDb();
  await delay();

  const media = db.media.find(item => item.id === mediaId);
  if (!media) {
    throw new Error('媒体不存在');
  }
  return media;
}

/** 导入 Markdown / 纯文本生成草稿（v4.3）：首行标题、其余正文。 */
export async function importWork(input: {
  format: 'markdown' | 'text';
  content: string;
  coverColor?: string;
  uri?: string;
  name?: string;
  coverUri?: string;
}): Promise<Article> {
  if (!['markdown', 'text'].includes(input.format)) {
    throw new Error('不支持的导入格式');
  }
  if (input.content.length > 256 * 1024) {
    throw new Error('文件过大');
  }

  const lines = input.content.replace(/\r\n/g, '\n').split('\n');
  const first = lines[0]?.trim() ?? '';
  const title =
    input.format === 'markdown'
      ? first.replace(/^#+\s*/, '').trim() || '导入的草稿'
      : first || '导入的草稿';
  const body = lines.slice(1).join('\n').trim();

  return createWork({
    title: title.slice(0, 100),
    body,
    kind: 'article',
    coverColor: input.coverColor ?? '#2f6fed',
  });
}

// ── 推荐 / 动态 ──────────────────────────────────────

/** 推荐作品：已发布作品按热度排序（去重阅读 + 收藏 ×5），固定前 20。 */
/** 兼容旧接口：当前用户主社区的推荐（v5 新客户端用 fetchRecommendedCommunityWorks）。 */
export async function fetchRecommendedArticles(): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();
  return recommendedWorksForCommunity(db, primaryCommunityId(db), 20);
}

/** 动态：已连接或互动过的人的作品发布与徽章派发，最近 30 条。 */
export async function fetchActivityFeed(
  query: ListQuery & { communityId?: string } = {},
): Promise<ActivityEvent[]> {
  const db = await loadDb();
  await delay();

  const me = db.currentUserId;
  const related = new Set<string>();

  for (const connection of db.connections) {
    if (connection.userIds.includes(me)) {
      connection.userIds.filter(id => id !== me).forEach(id => related.add(id));
    }
  }
  for (const reaction of db.reactions) {
    if (reaction.fromUserId === me) {
      related.add(reaction.onUserId);
    }
    if (reaction.onUserId === me) {
      related.add(reaction.fromUserId);
    }
  }
  related.delete(me);

  const events: ActivityEvent[] = [];

  for (const article of db.articles) {
    if (
      article.status !== 'published' ||
      !related.has(article.authorId) ||
      !article.publishedAt ||
      isDeleted(db.deletedWorkIds, article.id)
    ) {
      continue;
    }
    const user = db.users.find(item => item.id === article.authorId);
    if (!user) {
      continue;
    }
    if (query.communityId && article.communityId !== query.communityId) {
      continue;
    }
    const stats = statsOf(db.stats, article.id);
    events.push({
      id: `article:${article.id}`,
      kind: 'article',
      at: article.publishedAt,
      user,
      article: {
        id: article.id,
        title: article.title,
        excerpt: excerptOf(article.body),
        coverUrl: article.coverUrl,
        coverColor: article.coverColor,
        kind: article.kind,
        uniqueViews: stats.uniqueViews,
        savedBy: stats.savedBy,
        likes: stats.likes,
      },
    });
  }

  for (const grant of db.grants) {
    if (!related.has(grant.userId)) {
      continue;
    }
    const user = db.users.find(item => item.id === grant.userId);
    const rule = db.rules.find(item => item.id === grant.ruleId);
    if (!user || !rule) {
      continue;
    }
    const evidence = db.articles.find(item => item.id === grant.articleId);
    if (query.communityId && evidence?.communityId !== query.communityId) {
      continue;
    }
    events.push({
      id: `badge:${grant.id}`,
      kind: 'badge',
      at: grant.awardedAt,
      user,
      badge: {
        grantId: grant.id,
        name: rule.name,
        influence: rule.influence,
        description: rule.description,
        articleTitle: evidence?.title ?? null,
      },
    });
  }

  return windowList(
    events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30),
    query,
  );
}

// ── 会话 / 资料 ──────────────────────────────────────

/** 资料编辑可选的头像颜色（系统生成的几何头像，不做照片墙）。 */
export const AVATAR_COLORS = [
  '#F97316',
  '#EF4444',
  '#8B5CF6',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#64748B',
] as const;

const PHONE_PATTERN = /^1\d{10}$/;

function permissionsFor(role: UserRole): Permission[] {
  if (role === 'operator') {
    return ['reports:read', 'reports:resolve', 'roles:manage'];
  }
  if (role === 'moderator') {
    return ['reports:read', 'reports:resolve'];
  }
  return [];
}

function newToken(): string {
  return `mock-token-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function fetchSession(): Promise<Session> {
  const db = await loadDb();
  await delay();

  const user = db.users.find(item => item.id === db.currentUserId) ?? null;
  return {
    signedIn: db.signedIn,
    user,
    token: db.token ?? undefined,
    permissions: user ? permissionsFor(user.role) : [],
  };
}

/** mock 登录（v4.8）：手机号 + 密码；未注册 / 密码错误分别报错。 */
export async function login(input: {
  phone: string;
  password: string;
}): Promise<Session> {
  if (!PHONE_PATTERN.test(input.phone.trim())) {
    throw new Error('请输入 11 位手机号');
  }

  const db = await loadDb();
  await delay();

  const account = db.accounts.find(item => item.phone === input.phone.trim());
  if (!account) {
    throw new Error('该手机号尚未注册，请先注册');
  }
  if (account.passwordHash !== hashPassword(input.password)) {
    throw new Error('手机号或密码不正确');
  }

  db.currentUserId = account.userId;
  db.signedIn = true;
  db.token = newToken();
  await saveDb();

  const user = db.users.find(item => item.id === db.currentUserId) ?? null;
  return {
    signedIn: true,
    user,
    token: db.token,
    permissions: user ? permissionsFor(user.role) : [],
  };
}

/** 注册新用户（v4.8）：手机号 + 昵称 + 密码，成功后自动登录。 */
export async function register(input: {
  phone: string;
  nickname: string;
  password: string;
}): Promise<Session> {
  const phone = input.phone.trim();
  if (!PHONE_PATTERN.test(phone)) {
    throw new Error('请输入 11 位手机号');
  }
  const nickname = input.nickname.trim();
  if (nickname.length < 2 || nickname.length > 20) {
    throw new Error('昵称需要 2–20 个字符');
  }
  if (!isValidPassword(input.password)) {
    throw new Error('密码需要 8–64 个字符');
  }

  const db = await loadDb();
  await delay();

  if (db.accounts.some(item => item.phone === phone)) {
    throw new Error('该手机号已注册');
  }
  if (db.users.some(item => item.nickname === nickname)) {
    throw new Error('这个昵称已被占用');
  }

  const now = new Date().toISOString();
  const user: User = {
    id: `u-${Date.now()}`,
    nickname,
    initial: nickname.slice(0, 1),
    avatarColor: AVATAR_COLORS[db.users.length % AVATAR_COLORS.length],
    communityId: DEFAULT_COMMUNITY_ID,
    lastActiveAt: now,
    commentCount: 0,
    repliesReceived: 0,
    nicknameChangedAt: null,
    role: 'member',
  };

  db.users.push(user);
  db.accounts.push({
    userId: user.id,
    phone,
    passwordHash: hashPassword(input.password),
  });
  db.communityMembers.push({
    communityId: DEFAULT_COMMUNITY_ID,
    userId: user.id,
    role: 'member',
    joinedAt: now,
  });
  db.currentUserId = user.id;
  db.signedIn = true;
  db.token = newToken();
  await saveDb();

  return {
    signedIn: true,
    user,
    token: db.token,
    permissions: user ? permissionsFor(user.role) : [],
  };
}

/** 刷新 token（v4.1）：轮换，旧 token 立即失效。 */
export async function refreshSession(): Promise<Session> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录已失效，请重新登录');
  }

  db.token = newToken();
  await saveDb();

  const user = db.users.find(item => item.id === db.currentUserId) ?? null;
  return {
    signedIn: true,
    user,
    token: db.token,
    permissions: user ? permissionsFor(user.role) : [],
  };
}

export async function logout(): Promise<void> {
  const db = await loadDb();
  await delay();

  db.signedIn = false;
  db.token = null;
  await saveDb();
}

/** 忘记密码重置（v4.9）：手机号 + 验证码 + 新密码；成功后撤销该账号全部会话。 */
export async function resetPassword(input: {
  phone: string;
  code: string;
  newPassword: string;
}): Promise<void> {
  if (!PHONE_PATTERN.test(input.phone.trim())) {
    throw new Error('请输入 11 位手机号');
  }
  if (!isValidPassword(input.newPassword)) {
    throw new Error('密码需要 8–64 个字符');
  }

  const db = await loadDb();
  await delay();

  const account = db.accounts.find(item => item.phone === input.phone.trim());
  if (!account) {
    throw new Error('该手机号尚未注册');
  }
  if (input.code.trim() !== SMS_MOCK_CODE) {
    throw new Error('验证码不正确');
  }

  account.passwordHash = hashPassword(input.newPassword);
  if (db.currentUserId === account.userId) {
    db.signedIn = false;
    db.token = null;
  }
  await saveDb();
}

/** 修改密码（v4.9）：校验当前密码；成功后保留当前会话。 */
export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('请先登录');
  }
  const account = db.accounts.find(item => item.userId === db.currentUserId);
  if (!account) {
    throw new Error('找不到当前账号');
  }
  if (account.passwordHash !== hashPassword(input.currentPassword)) {
    throw new Error('当前密码不正确');
  }
  if (!isValidPassword(input.newPassword)) {
    throw new Error('密码需要 8–64 个字符');
  }

  account.passwordHash = hashPassword(input.newPassword);
  await saveDb();
}

/** 注销当前账号（v4.2）：匿名化资料、失效会话、软删除作品；评论保留。 */
export async function deleteAccount(): Promise<void> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('请先登录');
  }

  const user = db.users.find(item => item.id === db.currentUserId);
  if (!user) {
    throw new Error('找不到当前用户');
  }

  user.nickname = '已注销用户';
  user.initial = '已';
  user.avatarColor = '#9e9e9e';
  user.nicknameChangedAt = null;
  user.role = 'member';

  for (const article of db.articles) {
    if (
      article.authorId === user.id &&
      !db.deletedWorkIds.includes(article.id)
    ) {
      softDeleteWorkInDb(db, article.id);
    }
  }

  db.accounts = db.accounts.filter(item => item.userId !== user.id);
  db.communityMembers = db.communityMembers.filter(
    item => item.userId !== user.id,
  );
  db.communitySanctions = db.communitySanctions.filter(
    item => item.userId !== user.id,
  );
  db.signedIn = false;
  db.token = null;
  await saveDb();
}

export async function updateProfile(input: {
  nickname: string;
  avatarColor: string;
}): Promise<User> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('请先登录');
  }

  const user = db.users.find(item => item.id === db.currentUserId);
  if (!user) {
    throw new Error('找不到当前用户');
  }

  const nickname = input.nickname.trim();
  if (nickname.length < 2 || nickname.length > 20) {
    throw new Error('昵称需要 2–20 个字符');
  }
  if (
    db.users.some(item => item.id !== user.id && item.nickname === nickname)
  ) {
    throw new Error('这个昵称已被占用');
  }

  if (nickname !== user.nickname) {
    if (user.nicknameChangedAt) {
      const days =
        (Date.now() - new Date(user.nicknameChangedAt).getTime()) / 86400000;
      if (days < 30) {
        throw new Error(
          `昵称 30 天内只能修改一次，还需 ${Math.ceil(30 - days)} 天`,
        );
      }
    }
    user.nickname = nickname;
    user.initial = nickname.slice(0, 1);
    user.nicknameChangedAt = new Date().toISOString();
  }

  if (!(AVATAR_COLORS as readonly string[]).includes(input.avatarColor)) {
    throw new Error('头像颜色不在可选范围');
  }
  user.avatarColor = input.avatarColor;
  await saveDb();
  return user;
}

/** 开发面板 / 演示用：切换当前登录用户（v1.2 起需要登录）。 */
export async function switchUser(userId: string): Promise<Session> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能使用开发接口');
  }

  const user = db.users.find(item => item.id === userId);
  if (!user) {
    throw new Error('用户不存在');
  }

  db.currentUserId = userId;
  db.signedIn = true;
  db.token = newToken();
  await saveDb();

  return {
    signedIn: true,
    user,
    token: db.token,
    permissions: user ? permissionsFor(user.role) : [],
  };
}

// ── 开发面板 ──────────────────────────────────────────

export async function simulateReads(
  articleId: string,
  count: number,
): Promise<{ uniqueViews: number }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能使用开发接口');
  }

  const stats = db.stats.find(item => item.articleId === articleId);
  if (!stats) {
    throw new Error('作品不存在');
  }
  if (!Number.isInteger(count) || count < 1 || count > 100000) {
    throw new Error('count 需在 1–100000 之间');
  }
  stats.uniqueViews += count;
  stats.views += count * 3;

  await saveDb();
  return { uniqueViews: stats.uniqueViews };
}

export async function advanceDay(): Promise<{ granted: number }> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能使用开发接口');
  }

  const newGrants = dispatchGrants(db, new Date().toISOString());
  db.grants.push(...newGrants);
  db.lastDispatch = { at: new Date().toISOString(), granted: newGrants.length };

  await saveDb();
  return { granted: newGrants.length };
}

// ── 社区（v5.0–v5.2） ─────────────────────────────────

/** 社区列表：活跃社区，创建时间倒序，支持名称搜索与分页。 */
export async function fetchCommunities(
  query: ListQuery & { q?: string } = {},
): Promise<Community[]> {
  const db = await loadDb();
  await delay();

  const keyword = query.q?.trim().toLowerCase() ?? '';
  const list = db.communities
    .filter(item => item.status === 'active')
    .filter(item => !keyword || item.name.toLowerCase().includes(keyword))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(item => toCommunity(db, item));

  return windowList(list, query);
}

/** 创建社区：创建者为 owner 并自动加入；每用户创建的社区数量上限 5。 */
export async function createCommunity(input: {
  name: string;
  description?: string;
  avatarColor?: string;
  rules?: string;
}): Promise<Community> {
  const db = await loadDb();
  await delay();
  const user = requireSignedInUser(db);

  const name = input.name.trim();
  if (name.length < 2 || name.length > 20) {
    throw new Error('社区名称需要 2–20 个字符');
  }
  if (db.communities.some(item => item.name === name)) {
    throw new Error('社区名称已被占用');
  }
  const description = (input.description ?? '').trim();
  if (description.length > 200) {
    throw new Error('社区简介最多 200 字');
  }
  const rules = (input.rules ?? '').trim();
  if (rules.length > 1000) {
    throw new Error('社区规则最多 1000 字');
  }
  const avatarColor = input.avatarColor ?? AVATAR_COLORS[0];
  if (!(AVATAR_COLORS as readonly string[]).includes(avatarColor)) {
    throw new Error('头像颜色不在可选范围');
  }
  const createdCount = db.communities.filter(
    item => item.creatorId === user.id,
  ).length;
  if (createdCount >= MAX_COMMUNITIES_PER_USER) {
    throw new Error('创建的社区数量已达上限');
  }

  const now = new Date().toISOString();
  const record: CommunityRecord = {
    id: `c-${Date.now()}`,
    name,
    description,
    avatarColor,
    rules,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    creatorId: user.id,
  };
  db.communities.push(record);
  db.communityMembers.push({
    communityId: record.id,
    userId: user.id,
    role: 'owner',
    joinedAt: now,
  });
  await saveDb();
  return toCommunity(db, record);
}

export async function fetchCommunity(communityId: string): Promise<Community> {
  const db = await loadDb();
  await delay();
  const record = requireCommunityRecord(db, communityId);
  return toCommunity(db, record);
}

export async function updateCommunity(
  communityId: string,
  patch: {
    name?: string;
    description?: string;
    avatarColor?: string;
    rules?: string;
  },
): Promise<Community> {
  const db = await loadDb();
  await delay();
  const record = requireCommunityRecord(db, communityId);
  requireCommunityManager(db, communityId);

  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (name.length < 2 || name.length > 20) {
      throw new Error('社区名称需要 2–20 个字符');
    }
    if (
      db.communities.some(item => item.id !== communityId && item.name === name)
    ) {
      throw new Error('社区名称已被占用');
    }
    record.name = name;
  }
  if (patch.description !== undefined) {
    const description = patch.description.trim();
    if (description.length > 200) {
      throw new Error('社区简介最多 200 字');
    }
    record.description = description;
  }
  if (patch.rules !== undefined) {
    const rules = patch.rules.trim();
    if (rules.length > 1000) {
      throw new Error('社区规则最多 1000 字');
    }
    record.rules = rules;
  }
  if (patch.avatarColor !== undefined) {
    if (!(AVATAR_COLORS as readonly string[]).includes(patch.avatarColor)) {
      throw new Error('头像颜色不在可选范围');
    }
    record.avatarColor = patch.avatarColor;
  }
  record.updatedAt = new Date().toISOString();
  await saveDb();
  return toCommunity(db, record);
}

export async function fetchMyCommunities(): Promise<MyCommunity[]> {
  const db = await loadDb();
  await delay();
  const user = requireSignedInUser(db);
  return db.communityMembers
    .filter(item => item.userId === user.id)
    .map(item => {
      const record = findCommunityRecord(db, item.communityId);
      if (!record) {
        return null;
      }
      return {
        community: toCommunity(db, record),
        role: item.role,
        joinedAt: item.joinedAt,
      };
    })
    .filter((item): item is MyCommunity => item !== null)
    .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
}

export async function fetchCommunityMembersOf(
  communityId: string,
  options: ListQuery & { role?: CommunityRole; q?: string } = {},
): Promise<CommunityMember[]> {
  const db = await loadDb();
  await delay();
  return communityMembersList(db, communityId, options);
}

export async function joinCommunity(
  communityId: string,
): Promise<{ communityId: string; role: CommunityRole; joinedAt: string }> {
  const db = await loadDb();
  await delay();
  const user = requireSignedInUser(db);
  const record = requireCommunityRecord(db, communityId);
  if (record.status !== 'active') {
    throw new Error('社区已归档，无法加入');
  }
  const sanction = db.communitySanctions.find(
    item => item.communityId === communityId && item.userId === user.id,
  );
  if (sanction?.banned) {
    throw new Error('你已被该社区封禁');
  }
  const existing = membershipOf(db, communityId, user.id);
  if (existing) {
    return {
      communityId,
      role: existing.role,
      joinedAt: existing.joinedAt,
    };
  }
  const joinedAt = new Date().toISOString();
  db.communityMembers.push({
    communityId,
    userId: user.id,
    role: 'member',
    joinedAt,
  });
  await saveDb();
  return { communityId, role: 'member', joinedAt };
}

export async function leaveCommunity(communityId: string): Promise<void> {
  const db = await loadDb();
  await delay();
  const user = requireSignedInUser(db);
  requireCommunityRecord(db, communityId);
  const membership = membershipOf(db, communityId, user.id);
  if (!membership) {
    throw new Error('你不是该社区成员');
  }
  if (membership.role === 'owner') {
    throw new Error('社区 owner 不能直接退出');
  }
  const others = db.communityMembers.filter(
    item => item.userId === user.id && item.communityId !== communityId,
  );
  if (user.communityId === communityId) {
    if (others.length === 0) {
      throw new Error('主社区不能退出：没有其他已加入社区');
    }
    user.communityId = others[0].communityId;
  }
  db.communityMembers = db.communityMembers.filter(
    item => !(item.communityId === communityId && item.userId === user.id),
  );
  await saveDb();
}

export async function updateCommunityMemberRole(
  communityId: string,
  userId: string,
  role: 'member' | 'moderator' | 'admin',
): Promise<CommunityMember> {
  const db = await loadDb();
  await delay();
  const actor = requireCommunityManager(db, communityId);
  if (!['member', 'moderator', 'admin'].includes(role)) {
    throw new Error('角色无效');
  }
  if (userId === actor.id) {
    throw new Error('不能修改自己的角色');
  }
  const target = membershipOf(db, communityId, userId);
  if (!target) {
    throw new Error('该用户不是社区成员');
  }
  if (target.role === 'owner') {
    throw new Error('不能修改 owner 的角色');
  }
  if (actor.role !== 'operator' && actor.role !== 'moderator') {
    const actorCommunityRole = communityRoleFor(db, communityId, actor.id);
    if (
      actorCommunityRole === 'admin' &&
      (role === 'admin' ||
        (target.role !== 'member' && target.role !== 'moderator'))
    ) {
      throw new Error('管理员只能管理成员和版主');
    }
  }
  target.role = role;
  await saveDb();
  return communityMembersList(db, communityId, { limit: 50 }).find(
    item => item.user.id === userId,
  ) as CommunityMember;
}

export async function removeCommunityMember(
  communityId: string,
  userId: string,
): Promise<void> {
  const db = await loadDb();
  await delay();
  const actor = requireCommunityManager(db, communityId);
  requireCommunityRecord(db, communityId);
  if (userId === actor.id) {
    throw new Error('不能移除自己');
  }
  const target = membershipOf(db, communityId, userId);
  if (!target) {
    throw new Error('该用户不是社区成员');
  }
  if (target.role === 'owner') {
    throw new Error('不能移除 owner');
  }
  const targetUser = db.users.find(item => item.id === userId);
  if (!targetUser) {
    throw new Error('用户不存在');
  }
  if (targetUser.communityId === communityId) {
    const others = db.communityMembers.filter(
      item => item.userId === userId && item.communityId !== communityId,
    );
    if (others.length === 0) {
      throw new Error('主社区成员没有其他已加入社区，无法移除');
    }
    targetUser.communityId = others[0].communityId;
  }
  db.communityMembers = db.communityMembers.filter(
    item => !(item.communityId === communityId && item.userId === userId),
  );
  await saveDb();
}

export async function transferCommunityOwner(
  communityId: string,
  userId: string,
): Promise<CommunityMember> {
  const db = await loadDb();
  await delay();
  const actor = requireSignedInUser(db);
  requireCommunityRecord(db, communityId);
  const actorMembership = membershipOf(db, communityId, actor.id);
  if (actor.role !== 'operator' && actorMembership?.role !== 'owner') {
    throw new Error('只有 owner 可以转让社区');
  }
  if (userId === actor.id) {
    throw new Error('不能转让给自己');
  }
  const target = membershipOf(db, communityId, userId);
  if (!target) {
    throw new Error('该用户不是社区成员');
  }
  target.role = 'owner';
  if (actorMembership) {
    actorMembership.role = 'admin';
  }
  await saveDb();
  return communityMembersList(db, communityId, { limit: 50 }).find(
    item => item.user.id === userId,
  ) as CommunityMember;
}

function upsertSanction(
  db: DbState,
  communityId: string,
  userId: string,
  patch: Partial<Pick<CommunitySanction, 'banned' | 'mutedUntil' | 'reason'>>,
): CommunitySanction {
  let sanction = db.communitySanctions.find(
    item => item.communityId === communityId && item.userId === userId,
  );
  if (!sanction) {
    sanction = {
      communityId,
      userId,
      banned: false,
      mutedUntil: null,
      reason: '',
      createdAt: new Date().toISOString(),
    };
    db.communitySanctions.push(sanction);
  }
  Object.assign(sanction, patch);
  return sanction;
}

export async function muteCommunityMember(
  communityId: string,
  userId: string,
  durationSeconds: number,
  reason?: string,
): Promise<CommunitySanction> {
  const db = await loadDb();
  await delay();
  const actor = requireCommunityModerator(db, communityId);
  requireCommunityRecord(db, communityId);
  if (!membershipOf(db, communityId, userId)) {
    throw new Error('该用户不是社区成员');
  }
  if (userId === actor.id) {
    throw new Error('不能禁言自己');
  }
  if (
    !Number.isInteger(durationSeconds) ||
    durationSeconds < 1 ||
    durationSeconds > 2592000
  ) {
    throw new Error('禁言时长需在 1–2592000 秒之间');
  }
  const target = membershipOf(db, communityId, userId);
  if (target?.role === 'owner') {
    throw new Error('不能禁言 owner');
  }
  const mutedUntil = new Date(
    Date.now() + durationSeconds * 1000,
  ).toISOString();
  const sanction = upsertSanction(db, communityId, userId, {
    mutedUntil,
    reason: (reason ?? '').trim(),
  });
  await saveDb();
  return sanction;
}

export async function unmuteCommunityMember(
  communityId: string,
  userId: string,
): Promise<void> {
  const db = await loadDb();
  await delay();
  requireCommunityModerator(db, communityId);
  requireCommunityRecord(db, communityId);
  const sanction = db.communitySanctions.find(
    item => item.communityId === communityId && item.userId === userId,
  );
  if (!sanction) {
    throw new Error('该用户未被禁言');
  }
  if (sanction.banned) {
    sanction.mutedUntil = null;
  } else {
    db.communitySanctions = db.communitySanctions.filter(
      item => !(item.communityId === communityId && item.userId === userId),
    );
  }
  await saveDb();
}

export async function banCommunityMember(
  communityId: string,
  userId: string,
  reason?: string,
): Promise<CommunitySanction> {
  const db = await loadDb();
  await delay();
  const actor = requireCommunityManager(db, communityId);
  requireCommunityRecord(db, communityId);
  if (userId === actor.id) {
    throw new Error('不能封禁自己');
  }
  const target = membershipOf(db, communityId, userId);
  if (!target) {
    throw new Error('该用户不是社区成员');
  }
  if (target.role === 'owner') {
    throw new Error('不能封禁 owner');
  }
  const targetUser = db.users.find(item => item.id === userId);
  if (!targetUser) {
    throw new Error('用户不存在');
  }
  if (targetUser.communityId === communityId) {
    const others = db.communityMembers.filter(
      item => item.userId === userId && item.communityId !== communityId,
    );
    if (others.length === 0) {
      throw new Error('主社区成员没有其他已加入社区，无法封禁');
    }
    targetUser.communityId = others[0].communityId;
  }
  db.communityMembers = db.communityMembers.filter(
    item => !(item.communityId === communityId && item.userId === userId),
  );
  const sanction = upsertSanction(db, communityId, userId, {
    banned: true,
    mutedUntil: null,
    reason: (reason ?? '').trim(),
  });
  await saveDb();
  return sanction;
}

export async function unbanCommunityMember(
  communityId: string,
  userId: string,
): Promise<void> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  requireCommunityRecord(db, communityId);
  const sanction = db.communitySanctions.find(
    item => item.communityId === communityId && item.userId === userId,
  );
  if (!sanction || !sanction.banned) {
    throw new Error('该用户未被封禁');
  }
  if (sanction.mutedUntil) {
    sanction.banned = false;
  } else {
    db.communitySanctions = db.communitySanctions.filter(
      item => !(item.communityId === communityId && item.userId === userId),
    );
  }
  await saveDb();
}

export async function fetchAnnouncements(
  communityId: string,
  query: ListQuery = {},
): Promise<Announcement[]> {
  const db = await loadDb();
  await delay();
  requireCommunityRecord(db, communityId);
  const list = db.announcements
    .filter(item => item.communityId === communityId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return windowList(list, query);
}

export async function createAnnouncement(
  communityId: string,
  input: { title: string; body?: string; pinned?: boolean },
): Promise<Announcement> {
  const db = await loadDb();
  await delay();
  const user = requireCommunityManager(db, communityId);
  requireCommunityRecord(db, communityId);
  const title = input.title.trim();
  if (title.length < 1 || title.length > 100) {
    throw new Error('公告标题需要 1–100 个字符');
  }
  const body = (input.body ?? '').trim();
  if (body.length > 2000) {
    throw new Error('公告正文最多 2000 字');
  }
  const now = new Date().toISOString();
  const announcement: Announcement = {
    id: `ann-${Date.now()}`,
    communityId,
    authorId: user.id,
    title,
    body,
    pinned: input.pinned ?? false,
    createdAt: now,
    updatedAt: now,
  };
  db.announcements.push(announcement);
  await saveDb();
  return announcement;
}

export async function updateAnnouncement(
  communityId: string,
  announcementId: string,
  patch: { title?: string; body?: string; pinned?: boolean },
): Promise<Announcement> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  const announcement = db.announcements.find(
    item => item.id === announcementId && item.communityId === communityId,
  );
  if (!announcement) {
    throw new Error('公告不存在');
  }
  if (patch.title !== undefined) {
    const title = patch.title.trim();
    if (title.length < 1 || title.length > 100) {
      throw new Error('公告标题需要 1–100 个字符');
    }
    announcement.title = title;
  }
  if (patch.body !== undefined) {
    const body = patch.body.trim();
    if (body.length > 2000) {
      throw new Error('公告正文最多 2000 字');
    }
    announcement.body = body;
  }
  if (patch.pinned !== undefined) {
    announcement.pinned = patch.pinned;
  }
  announcement.updatedAt = new Date().toISOString();
  await saveDb();
  return announcement;
}

export async function deleteAnnouncement(
  communityId: string,
  announcementId: string,
): Promise<void> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  const exists = db.announcements.some(
    item => item.id === announcementId && item.communityId === communityId,
  );
  if (!exists) {
    throw new Error('公告不存在');
  }
  db.announcements = db.announcements.filter(
    item => !(item.id === announcementId && item.communityId === communityId),
  );
  await saveDb();
}

export async function pinCommunityWork(
  communityId: string,
  input: { workId: string; kind: 'pin' | 'feature' },
): Promise<CommunityPin> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  requireCommunityRecord(db, communityId);
  if (!['pin', 'feature'].includes(input.kind)) {
    throw new Error('置顶类型无效');
  }
  const work = db.articles.find(item => item.id === input.workId);
  if (
    !work ||
    isDeleted(db.deletedWorkIds, work.id) ||
    work.status !== 'published' ||
    work.communityId !== communityId
  ) {
    throw new Error('作品不在该社区或未发布');
  }
  const existing = db.communityPins.find(
    item =>
      item.communityId === communityId &&
      item.workId === input.workId &&
      item.kind === input.kind,
  );
  if (existing) {
    return existing;
  }
  if (input.kind === 'pin') {
    const count = db.communityPins.filter(
      item => item.communityId === communityId && item.kind === 'pin',
    ).length;
    if (count >= MAX_PINS_PER_COMMUNITY) {
      throw new Error('置顶数量已达上限（最多 3 篇）');
    }
  }
  const pin: CommunityPin = {
    communityId,
    workId: input.workId,
    kind: input.kind,
    pinnedAt: new Date().toISOString(),
  };
  db.communityPins.push(pin);
  await saveDb();
  return pin;
}

export async function unpinCommunityWork(
  communityId: string,
  workId: string,
  kind: 'pin' | 'feature',
): Promise<void> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  requireCommunityRecord(db, communityId);
  if (!['pin', 'feature'].includes(kind)) {
    throw new Error('置顶类型无效');
  }
  const exists = db.communityPins.some(
    item =>
      item.communityId === communityId &&
      item.workId === workId &&
      item.kind === kind,
  );
  if (!exists) {
    throw new Error('未找到对应的置顶/精选');
  }
  db.communityPins = db.communityPins.filter(
    item =>
      !(
        item.communityId === communityId &&
        item.workId === workId &&
        item.kind === kind
      ),
  );
  await saveDb();
}

export async function fetchCommunityWorks(
  communityId: string,
  options: ListQuery & {
    kind?: ContentKind;
    feed?: 'latest' | 'pinned' | 'featured';
    q?: string;
  } = {},
): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();
  return communityWorksList(db, communityId, options);
}

export async function fetchRecommendedCommunityWorks(
  communityId: string,
  limit = 20,
): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();
  return recommendedWorksForCommunity(db, communityId, limit);
}

export async function fetchCommunityStats(
  communityId: string,
): Promise<CommunityStats> {
  const db = await loadDb();
  await delay();
  requireCommunityRecord(db, communityId);
  const members = db.communityMembers.filter(
    item => item.communityId === communityId,
  );
  const works = db.articles.filter(
    article =>
      article.communityId === communityId &&
      article.status === 'published' &&
      !isDeleted(db.deletedWorkIds, article.id),
  );
  const workIds = new Set(works.map(item => item.id));
  const stats = works.map(article => statsOf(db.stats, article.id));
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = (iso: string | null) =>
    !!iso && new Date(iso).getTime() >= sevenDaysAgo;

  return {
    communityId,
    memberCount: members.length,
    workCount: works.length,
    totalViews: stats.reduce((sum, item) => sum + item.views, 0),
    totalUniqueViews: stats.reduce((sum, item) => sum + item.uniqueViews, 0),
    totalSaves: stats.reduce((sum, item) => sum + item.savedBy, 0),
    totalLikes: stats.reduce((sum, item) => sum + item.likes, 0),
    commentCount: db.comments.filter(item => workIds.has(item.articleId))
      .length,
    newMembers7d: members.filter(item => recent(item.joinedAt)).length,
    newWorks7d: works.filter(item => recent(item.publishedAt)).length,
  };
}

// ── 社区发现与排行（v5.3–v5.5） ─────────────────────────

function windowDays(window: 'all' | '7d' | '30d'): number | null {
  if (window === 'all') {
    return null;
  }
  if (window === '7d') {
    return 7;
  }
  if (window === '30d') {
    return 30;
  }
  throw new Error('window 参数无效');
}

/** 社区发现页（v5.4）：活跃社区按热度分排序，默认 10 条、最多 50。 */
export async function fetchDiscoverCommunities(
  limit = 10,
): Promise<CommunityRecommendation[]> {
  const db = await loadDb();
  await delay();
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error('limit 需在 1–50 之间');
  }
  const now = Date.now();
  const recent = (iso: string | null) =>
    !!iso && new Date(iso).getTime() >= now - 7 * 24 * 60 * 60 * 1000;

  return db.communities
    .filter(record => record.status === 'active')
    .map(record => {
      const community = toCommunity(db, record);
      const members = db.communityMembers.filter(
        item => item.communityId === record.id,
      );
      const works = db.articles.filter(
        article =>
          article.communityId === record.id &&
          article.status === 'published' &&
          !isDeleted(db.deletedWorkIds, article.id),
      );
      const recentMembers7d = members.filter(item =>
        recent(item.joinedAt),
      ).length;
      const recentWorks7d = works.filter(article =>
        recent(article.publishedAt),
      ).length;
      const score =
        community.memberCount * 2 +
        community.workCount * 3 +
        recentMembers7d * 5 +
        recentWorks7d * 4;
      return { community, score, recentMembers7d, recentWorks7d };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.community.createdAt.localeCompare(a.community.createdAt),
    )
    .slice(0, limit);
}

/** 社区成员贡献排行（v5.4/v5.5）：作品×10 + 获赞 + 评论。 */
export async function fetchCommunityMemberLeaderboard(
  communityId: string,
  options: { window?: 'all' | '7d' | '30d'; limit?: number } = {},
): Promise<CommunityMemberRanking[]> {
  const db = await loadDb();
  await delay();
  requireCommunityRecord(db, communityId);

  const days = windowDays(options.window ?? 'all');
  const limit = options.limit ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error('limit 需在 1–50 之间');
  }
  const cutoff = days === null ? null : Date.now() - days * 24 * 60 * 60 * 1000;
  const within = (iso: string | null) =>
    !!iso && (cutoff === null || new Date(iso).getTime() >= cutoff);

  const communityWorks = db.articles.filter(
    article =>
      article.communityId === communityId &&
      article.status === 'published' &&
      !isDeleted(db.deletedWorkIds, article.id),
  );
  const workIdSet = new Set(communityWorks.map(article => article.id));
  const members = communityMembersList(db, communityId, { limit: 50 });

  return members
    .map(member => {
      const works = communityWorks.filter(
        article =>
          article.authorId === member.user.id && within(article.publishedAt),
      );
      const workCount = works.length;
      const likesReceived = works.reduce(
        (sum, article) => sum + statsOf(db.stats, article.id).likes,
        0,
      );
      const commentCount = db.comments.filter(
        comment =>
          comment.authorId === member.user.id &&
          workIdSet.has(comment.articleId) &&
          within(comment.createdAt),
      ).length;
      const score = workCount * 10 + likesReceived + commentCount;
      return { member, score, workCount, likesReceived, commentCount };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.workCount - a.workCount ||
        a.member.user.id.localeCompare(b.member.user.id),
    )
    .slice(0, limit)
    .map((item, index) => ({
      rank: index + 1,
      member: item.member,
      score: item.score,
      workCount: item.workCount,
      likesReceived: item.likesReceived,
      commentCount: item.commentCount,
    }));
}

/** 社区作品热度排行（v5.4/v5.5）：去重阅读 + 收藏×5 + 点赞×2 + 评论×3。 */
export async function fetchCommunityWorkLeaderboard(
  communityId: string,
  options: { window?: 'all' | '7d' | '30d'; limit?: number } = {},
): Promise<CommunityWorkRanking[]> {
  const db = await loadDb();
  await delay();
  requireCommunityRecord(db, communityId);

  const days = windowDays(options.window ?? 'all');
  const limit = options.limit ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error('limit 需在 1–50 之间');
  }
  const cutoff = days === null ? null : Date.now() - days * 24 * 60 * 60 * 1000;
  const within = (iso: string | null) =>
    !!iso && (cutoff === null || new Date(iso).getTime() >= cutoff);

  return db.articles
    .filter(
      article =>
        article.communityId === communityId &&
        article.status === 'published' &&
        within(article.publishedAt) &&
        !isDeleted(db.deletedWorkIds, article.id),
    )
    .map(article => {
      const author = db.users.find(user => user.id === article.authorId);
      if (!author) {
        return null;
      }
      const stats = statsOf(db.stats, article.id);
      const commentCount = db.comments.filter(
        comment => comment.articleId === article.id,
      ).length;
      const score =
        stats.uniqueViews +
        stats.savedBy * 5 +
        stats.likes * 2 +
        commentCount * 3;
      return {
        article,
        score,
        commentCount,
        work: toListItem(article, stats, author),
      };
    })
    .filter(
      (
        item,
      ): item is {
        article: Article;
        score: number;
        commentCount: number;
        work: WorkListItem;
      } => item !== null,
    )
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.article.publishedAt ?? b.article.updatedAt).localeCompare(
          a.article.publishedAt ?? a.article.updatedAt,
        ) ||
        a.article.id.localeCompare(b.article.id),
    )
    .slice(0, limit)
    .map((item, index) => ({
      rank: index + 1,
      work: item.work,
      score: item.score,
      commentCount: item.commentCount,
    }));
}

/** 归档社区（v5.3）：归档后只读。 */
export async function archiveCommunity(
  communityId: string,
): Promise<Community> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  const record = requireCommunityRecord(db, communityId);
  record.status = 'archived';
  record.updatedAt = new Date().toISOString();
  await saveDb();
  return toCommunity(db, record);
}

/** 取消归档社区（v5.3）。 */
export async function unarchiveCommunity(
  communityId: string,
): Promise<Community> {
  const db = await loadDb();
  await delay();
  requireCommunityManager(db, communityId);
  const record = requireCommunityRecord(db, communityId);
  record.status = 'active';
  record.updatedAt = new Date().toISOString();
  await saveDb();
  return toCommunity(db, record);
}

/** 社区处分列表（v5.3）：禁言/封禁记录，创建时间倒序。 */
export async function fetchCommunityBans(
  communityId: string,
  query: ListQuery = {},
): Promise<CommunitySanction[]> {
  const db = await loadDb();
  await delay();
  requireCommunityModerator(db, communityId);
  requireCommunityRecord(db, communityId);
  const list = db.communitySanctions
    .filter(item => item.communityId === communityId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return windowList(list, query);
}
