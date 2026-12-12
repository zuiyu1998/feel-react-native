import { loadDb, resetDb as resetMockDb, saveDb } from './db';
import { dispatchGrants, isMutual, topBadges } from './engine';
import type {
  ActivityEvent,
  Article,
  ArticleView,
  BadgeDetail,
  CommentThread,
  CommentWithAuthor,
  CommunityArticle,
  CommunityMember,
  MyProfile,
  PersonDetail,
  ReactionKind,
  Session,
  User,
} from './types';

const NETWORK_DELAY_MS = 180;

const delay = () =>
  new Promise<void>(resolve => setTimeout(resolve, NETWORK_DELAY_MS));

function totalBadges(grants: { userId: string }[], userId: string): number {
  return grants.filter(grant => grant.userId === userId).length;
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

/** 社区代表作：本社区已发布文章，按发布时间倒序（MVP 不做推荐算法）。 */
export async function fetchCommunityArticles(): Promise<CommunityArticle[]> {
  const db = await loadDb();
  await delay();

  return db.articles
    .filter(
      article =>
        article.communityId === db.community.id &&
        article.status === 'published',
    )
    .sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    )
    .map(article => {
      const author = db.users.find(user => user.id === article.authorId);
      if (!author) {
        return null;
      }
      const stats = db.stats.find(item => item.articleId === article.id) ?? {
        articleId: article.id,
        views: 0,
        uniqueViews: 0,
        savedBy: 0,
        likes: 0,
      };
      return { article, author, stats };
    })
    .filter((item): item is CommunityArticle => item !== null);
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

// ── 文章 ──────────────────────────────────────────────

export async function fetchArticle(articleId: string): Promise<ArticleView> {
  const db = await loadDb();
  await delay();

  const article = db.articles.find(item => item.id === articleId);
  if (!article) {
    throw new Error('文章不存在或已被删除');
  }
  const author = db.users.find(item => item.id === article.authorId);
  if (!author) {
    throw new Error('作者不存在');
  }
  const stats = db.stats.find(item => item.articleId === articleId) ?? {
    articleId,
    views: 0,
    uniqueViews: 0,
    savedBy: 0,
    likes: 0,
  };

  return {
    article,
    author,
    stats,
    saved: db.savedArticleIds.includes(articleId),
    liked: db.likedArticleIds.includes(articleId),
    communityName: db.community.name,
  };
}

/** 进入文章详情计一次 UV；同一账号同一天只计一次（D-01 简化版）。 */
export async function recordArticleView(
  articleId: string,
): Promise<{ counted: boolean }> {
  const db = await loadDb();
  await delay();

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

export async function fetchMyArticles(): Promise<Article[]> {
  const db = await loadDb();
  await delay();

  return db.articles
    .filter(article => article.authorId === db.currentUserId)
    .sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    );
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

  // 徽章不可隐藏、不可挑选：徽章墙与预览都来自同一份按影响力排序的结果。
  const wall = topBadges(db.grants, db.rules, db.currentUserId, 100);

  const myWorks = db.articles
    .filter(
      article =>
        article.authorId === db.currentUserId && article.status === 'published',
    )
    .sort((a, b) =>
      (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      ),
    );

  const statsOf = (articleId: string) =>
    db.stats.find(item => item.articleId === articleId) ?? {
      articleId,
      views: 0,
      uniqueViews: 0,
      savedBy: 0,
      likes: 0,
    };

  const stats = myWorks.reduce(
    (acc, article) => {
      const item = statsOf(article.id);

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

/** 文章评论：两级楼中楼（一级评论按时间倒序，回复按时间正序）。 */
export async function fetchArticleComments(
  articleId: string,
): Promise<CommentThread[]> {
  const db = await loadDb();
  await delay();

  const withAuthor = db.comments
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
      };
    })
    .filter((item): item is CommentWithAuthor => item !== null);

  return withAuthor
    .filter(comment => !comment.parentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(comment => ({
      comment,
      replies: withAuthor
        .filter(reply => reply.parentId === comment.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }));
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
  if (!db.articles.some(article => article.id === articleId)) {
    throw new Error('文章不存在');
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
  };
}

/** 删除自己的评论。 */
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

  // 删除一级评论时连同其回复一起删除；删除回复只影响本人这条。
  db.comments = db.comments.filter(
    item => item.id !== commentId && item.parentId !== commentId,
  );
  await saveDb();
  return { deleted: true };
}

// ── 推荐 / 动态 ──────────────────────────────────────

/** 推荐文章：本社区已发布文章按热度排序（去重阅读 + 收藏 ×5）。 */
export async function fetchRecommendedArticles(): Promise<CommunityArticle[]> {
  const db = await loadDb();
  await delay();

  const scored = db.articles
    .filter(
      article =>
        article.communityId === db.community.id &&
        article.status === 'published',
    )
    .map(article => {
      const stats = db.stats.find(item => item.articleId === article.id) ?? {
        articleId: article.id,
        views: 0,
        uniqueViews: 0,
        savedBy: 0,
        likes: 0,
      };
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
    .slice(0, 20);

  return scored
    .map(item => {
      const author = db.users.find(user => user.id === item.article.authorId);
      return author
        ? { article: item.article, author, stats: item.stats }
        : null;
    })
    .filter((item): item is CommunityArticle => item !== null);
}

/**
 * 动态：已连接或互动过的人（我反馈过 / 反馈过我）的文章发布与徽章派发。
 */
export async function fetchActivityFeed(): Promise<ActivityEvent[]> {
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
      !article.publishedAt
    ) {
      continue;
    }
    const user = db.users.find(item => item.id === article.authorId);
    if (!user) {
      continue;
    }
    const stats = db.stats.find(item => item.articleId === article.id);
    events.push({
      id: `article:${article.id}`,
      kind: 'article',
      at: article.publishedAt,
      user,
      article: {
        id: article.id,
        title: article.title,
        excerpt: article.body.slice(0, 60),
        coverUrl: article.coverUrl,
        coverColor: article.coverColor,
        kind: article.kind,
        uniqueViews: stats?.uniqueViews ?? 0,
        savedBy: stats?.savedBy ?? 0,
        likes: stats?.likes ?? 0,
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

  return events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
}

// ── 会话 / 资料 ──────────────────────────────────────

/** 资料编辑可选的头像颜色（系统生成的几何头像，不做照片墙）。 */
export const AVATAR_COLORS = [
  '#2f6fed',
  '#0f9d58',
  '#f29900',
  '#d93025',
  '#7b1fa2',
  '#00838f',
  '#ad1457',
  '#3949ab',
] as const;

const PHONE_PATTERN = /^1\d{10}$/;

export async function fetchSession(): Promise<Session> {
  const db = await loadDb();
  await delay();

  const user = db.users.find(item => item.id === db.currentUserId) ?? null;
  return { signedIn: db.signedIn, user };
}

/** mock 登录：手机号格式校验通过即登录（验证码由界面固定为 123456）。 */
export async function login(phone: string): Promise<Session> {
  if (!PHONE_PATTERN.test(phone.trim())) {
    throw new Error('请输入 11 位手机号');
  }

  const db = await loadDb();
  await delay();

  db.signedIn = true;
  await saveDb();

  const user = db.users.find(item => item.id === db.currentUserId) ?? null;
  return { signedIn: true, user };
}

export async function logout(): Promise<void> {
  const db = await loadDb();
  await delay();

  db.signedIn = false;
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

  user.avatarColor = input.avatarColor;
  await saveDb();
  return user;
}

/** 开发面板 / 演示用：切换当前登录用户。 */
export async function switchUser(userId: string): Promise<Session> {
  const db = await loadDb();
  await delay();

  const user = db.users.find(item => item.id === userId);
  if (!user) {
    throw new Error('用户不存在');
  }

  db.currentUserId = userId;
  db.signedIn = true;
  await saveDb();

  return { signedIn: true, user };
}

// ── 开发面板 ──────────────────────────────────────────

export async function simulateReads(
  articleId: string,
  count: number,
): Promise<{ uniqueViews: number }> {
  const db = await loadDb();
  await delay();

  const stats = db.stats.find(item => item.articleId === articleId);
  if (!stats) {
    throw new Error('文章不存在');
  }
  stats.uniqueViews += count;
  stats.views += count * 3;

  await saveDb();
  return { uniqueViews: stats.uniqueViews };
}

export async function advanceDay(): Promise<{ granted: number }> {
  const db = await loadDb();
  await delay();

  const newGrants = dispatchGrants(db, new Date().toISOString());
  db.grants.push(...newGrants);
  db.lastDispatch = { at: new Date().toISOString(), granted: newGrants.length };

  await saveDb();
  return { granted: newGrants.length };
}
