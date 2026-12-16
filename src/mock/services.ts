import { loadDb, resetDb as resetMockDb, saveDb } from './db';
import { SMS_MOCK_CODE, hashPassword, isValidPassword } from './password';
import { dispatchGrants, isMutual, topBadges } from './engine';
import type {
  ActivityEvent,
  Article,
  ArticleStats,
  ArticleView,
  BadgeDetail,
  CommentThread,
  CommentWithAuthor,
  DbState,
  CommunityMember,
  Media,
  MyProfile,
  PersonDetail,
  ReactionKind,
  Report,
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
  const offset =
    query.cursor == null || query.cursor === '' ? 0 : Number(query.cursor);
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('cursor 无效');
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

/** 社区成员列表：同社区其他玩家，按最近活跃降序（MVP 不做发现流）。 */
export async function fetchCommunityMembers(): Promise<CommunityMember[]> {
  const db = await loadDb();
  await delay();

  const viewerId = db.currentUserId;

  return db.users
    .filter(user => user.id !== viewerId)
    .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt))
    .map(user => ({
      user,
      badgeCount: totalBadges(db.grants, user.id),
      lastActiveAt: user.lastActiveAt,
    }));
}

/** 社区代表作：已发布作品，按发布时间倒序；支持 keyset 分页。 */
export async function fetchCommunityArticles(
  query: ListQuery = {},
): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();

  const items = db.articles
    .filter(
      article =>
        article.communityId === db.community.id &&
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
    communityName: db.community.name,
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
    communityName: db.community.name,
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
}): Promise<Article> {
  const db = await loadDb();
  await delay();

  if (!db.signedIn) {
    throw new Error('登录后才能创作');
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
  } else if (input.questionId) {
    throw new Error('只有回答可以指定问题');
  }

  const now = new Date().toISOString();
  const article: Article = {
    id: `w-${Date.now()}`,
    authorId: db.currentUserId,
    communityId: db.community.id,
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
  if (
    isDeleted(db.deletedWorkIds, articleId) ||
    !db.articles.some(article => article.id === articleId)
  ) {
    throw new Error('作品不存在或已被删除');
  }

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
    targetType,
    targetId,
    reason: content,
    status: 'pending',
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    note: null,
    reporterId: db.currentUserId,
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
  if (!db.comments.some(item => item.id === commentId)) {
    throw new Error('评论不存在');
  }

  const report = createReport(db, 'comment', commentId, reason);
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
  if (
    isDeleted(db.deletedWorkIds, articleId) ||
    !db.articles.some(item => item.id === articleId)
  ) {
    throw new Error('作品不存在或已被删除');
  }

  const report = createReport(db, 'work', articleId, reason);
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

/** 举报列表（运营/管理员，v4.0 使用用户角色鉴权）。 */
export async function listModerationReports(
  options: ListQuery & { status?: Report['status'] } = {},
): Promise<Report[]> {
  const db = await loadDb();
  await delay();

  requireModerator(db);

  const status = options.status ?? 'pending';
  if (!['pending', 'resolved', 'dismissed'].includes(status)) {
    throw new Error('status 参数无效');
  }

  const list = db.reports
    .filter(report => report.status === status)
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

  const reviewer = requireModerator(db);

  const report = db.reports.find(item => item.id === reportId);
  if (!report) {
    throw new Error('举报不存在');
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
export async function fetchRecommendedArticles(): Promise<WorkListItem[]> {
  const db = await loadDb();
  await delay();

  return db.articles
    .filter(
      article =>
        article.communityId === db.community.id &&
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
    .slice(0, 20)
    .map(item => {
      const author = db.users.find(user => user.id === item.article.authorId);
      return author ? toListItem(item.article, item.stats, author) : null;
    })
    .filter((item): item is WorkListItem => item !== null);
}

/** 动态：已连接或互动过的人的作品发布与徽章派发，最近 30 条。 */
export async function fetchActivityFeed(
  query: ListQuery = {},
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
    communityId: db.community.id,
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
