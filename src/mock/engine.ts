import type { Badge, Grant, Reaction } from './types';

/** 按影响力降序取该用户的徽章（最多 20 枚），同分按获得时间倒序。 */
export function topBadges(
  grants: Grant[],
  rules: { id: string; name: string; influence: number }[],
  userId: string,
  limit = 20,
): Badge[] {
  return grants
    .filter(grant => grant.userId === userId)
    .map(grant => {
      const rule = rules.find(item => item.id === grant.ruleId);
      return {
        grantId: grant.id,
        ruleId: grant.ruleId,
        name: rule?.name ?? grant.ruleId,
        influence: rule?.influence ?? 0,
        awardedAt: grant.awardedAt,
        articleId: grant.articleId,
      };
    })
    .sort(
      (a, b) =>
        b.influence - a.influence || b.awardedAt.localeCompare(a.awardedAt),
    )
    .slice(0, limit);
}

/** 判断两个用户是否已经双向正向反馈。 */
export function isMutual(
  reactions: Reaction[],
  userA: string,
  userB: string,
): boolean {
  const positive = reactions.filter(r => r.kind !== 'pass');
  const aToB = positive.some(
    r => r.fromUserId === userA && r.onUserId === userB,
  );
  const bToA = positive.some(
    r => r.fromUserId === userB && r.onUserId === userA,
  );
  return aToB && bToA;
}

/**
 * 按规则扫描文章数据，产出授予记录（模拟 T+1 聚合后的派发）。
 * 同一规则对同一用户只授予一次；达标文章按发布时间取最早的一篇作为证据。
 */
export function evaluateRules(
  articles: { id: string; authorId: string; publishedAt: string }[],
  stats: {
    articleId: string;
    views: number;
    uniqueViews: number;
    savedBy: number;
  }[],
  rules: {
    id: string;
    dimension: 'views' | 'saves';
    threshold: number;
  }[],
): Grant[] {
  const grants: Grant[] = [];
  const statByArticle = new Map(stats.map(stat => [stat.articleId, stat]));

  for (const article of articles) {
    const stat = statByArticle.get(article.id);
    if (!stat) {
      continue;
    }
    for (const rule of rules) {
      const value =
        rule.dimension === 'views' ? stat.uniqueViews : stat.savedBy;
      if (value < rule.threshold) {
        continue;
      }
      const already = grants.some(
        grant => grant.userId === article.authorId && grant.ruleId === rule.id,
      );
      if (already) {
        continue;
      }
      const awardedAt = new Date(
        new Date(article.publishedAt).getTime() + 24 * 60 * 60 * 1000,
      ).toISOString();
      grants.push({
        id: `g-${rule.id}-${article.authorId}-${article.id}`,
        userId: article.authorId,
        ruleId: rule.id,
        articleId: article.id,
        awardedAt,
        snapshot: {
          views: stat.views,
          uniqueViews: stat.uniqueViews,
          savedBy: stat.savedBy,
        },
      });
    }
  }

  return grants;
}
