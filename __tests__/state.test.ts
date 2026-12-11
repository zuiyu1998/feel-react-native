import {
  addComment,
  deleteComment,
  fetchArticle,
  fetchArticleComments,
  fetchMyProfile,
  logout,
  resetMockData,
  switchUser,
  toggleArticleLike,
} from '../src/mock/services';
import {
  dispatchGrants,
  evaluateRules,
  isMutual,
  topBadges,
} from '../src/mock/engine';
import type { Reaction } from '../src/mock/types';
import { useSettingsStore } from '../src/state/settingsStore';

const RULES = [
  {
    id: 'r1',
    name: '第一篇文章被读过',
    dimension: 'views' as const,
    threshold: 5,
    influence: 35,
  },
  {
    id: 'r2',
    name: '单篇被收藏',
    dimension: 'saves' as const,
    threshold: 5,
    influence: 55,
  },
  {
    id: 'r3',
    name: '单篇被阅读 100 次',
    dimension: 'views' as const,
    threshold: 100,
    influence: 80,
  },
];

describe('topBadges', () => {
  it('按影响力降序排列，最多返回 20 枚', () => {
    const grants = RULES.map((rule, index) => ({
      id: `g${index}`,
      userId: 'u1',
      ruleId: rule.id,
      articleId: 'a1',
      awardedAt: `2026-12-0${index + 1}T00:00:00.000Z`,
      snapshot: { views: 10, uniqueViews: 10, savedBy: 10 },
    }));

    const badges = topBadges(grants, RULES, 'u1');

    expect(badges.map(badge => badge.influence)).toEqual([80, 55, 35]);
    expect(topBadges(grants, RULES, 'u1', 2)).toHaveLength(2);
  });

  it('只返回目标用户的徽章', () => {
    const grants = [
      {
        id: 'g1',
        userId: 'u1',
        ruleId: 'r1',
        articleId: 'a1',
        awardedAt: '2026-12-01T00:00:00.000Z',
        snapshot: { views: 10, uniqueViews: 10, savedBy: 0 },
      },
      {
        id: 'g2',
        userId: 'u2',
        ruleId: 'r1',
        articleId: 'a2',
        awardedAt: '2026-12-01T00:00:00.000Z',
        snapshot: { views: 10, uniqueViews: 10, savedBy: 0 },
      },
    ];

    expect(topBadges(grants, RULES, 'u1')).toHaveLength(1);
  });
});

describe('evaluateRules', () => {
  const articles = [
    { id: 'a1', authorId: 'u1', publishedAt: '2026-12-01T00:00:00.000Z' },
    { id: 'a2', authorId: 'u1', publishedAt: '2026-12-02T00:00:00.000Z' },
  ];

  it('达标即派发，同一规则对同一用户只授予一次', () => {
    const stats = [
      { articleId: 'a1', views: 30, uniqueViews: 6, savedBy: 5, likes: 0 },
      { articleId: 'a2', views: 300, uniqueViews: 120, savedBy: 8, likes: 0 },
    ];

    const grants = evaluateRules(articles, stats, RULES);

    expect(grants).toHaveLength(3);
    expect(grants.filter(grant => grant.ruleId === 'r1')).toHaveLength(1);
  });

  it('未达标不派发', () => {
    const stats = [
      { articleId: 'a1', views: 3, uniqueViews: 2, savedBy: 0, likes: 0 },
      { articleId: 'a2', views: 3, uniqueViews: 2, savedBy: 0, likes: 0 },
    ];

    expect(evaluateRules(articles, stats, RULES)).toHaveLength(0);
  });
});

describe('isMutual', () => {
  const reaction = (
    from: string,
    on: string,
    kind: 'feel' | 'pass',
  ): Reaction => ({
    fromUserId: from,
    onUserId: on,
    kind,
    createdAt: '2026-12-07T00:00:00.000Z',
  });

  it('双方都给出正向反馈才算成立', () => {
    expect(
      isMutual(
        [reaction('u1', 'u2', 'feel'), reaction('u2', 'u1', 'feel')],
        'u1',
        'u2',
      ),
    ).toBe(true);
  });

  it('跳过不算正向反馈', () => {
    expect(
      isMutual(
        [reaction('u1', 'u2', 'feel'), reaction('u2', 'u1', 'pass')],
        'u1',
        'u2',
      ),
    ).toBe(false);
  });
});

describe('dispatchGrants', () => {
  const articles = [
    {
      id: 'a1',
      authorId: 'u1',
      communityId: 'c-run',
      title: '已发布',
      body: 'x',
      status: 'published' as const,
      publishedAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      kind: 'article' as const,
      coverColor: '#2f6fed',
      coverUrl: null,
      durationSeconds: null,
    },
    {
      id: 'a2',
      authorId: 'u1',
      communityId: 'c-run',
      title: '草稿',
      body: 'x',
      status: 'draft' as const,
      publishedAt: null,
      updatedAt: '2026-12-01T00:00:00.000Z',
      kind: 'article' as const,
      coverColor: '#2f6fed',
      coverUrl: null,
      durationSeconds: null,
    },
  ];
  const stats = [
    { articleId: 'a1', views: 30, uniqueViews: 10, savedBy: 6, likes: 3 },
  ];
  const rules = [
    {
      id: 'r1',
      name: '首篇被读',
      description: '',
      dimension: 'views' as const,
      threshold: 5,
      influence: 35,
    },
  ];

  it('只对已发布文章派发', () => {
    const granted = dispatchGrants(
      { articles, stats, rules, grants: [] },
      '2026-12-08T00:00:00.000Z',
    );

    expect(granted).toHaveLength(1);
    expect(granted[0].articleId).toBe('a1');
    expect(granted[0].awardedAt).toBe('2026-12-08T00:00:00.000Z');
  });

  it('已授予过的规则不再重复派发', () => {
    const existing = {
      id: 'g-r1-u1-a1',
      userId: 'u1',
      ruleId: 'r1',
      articleId: 'a1',
      awardedAt: '2026-12-07T00:00:00.000Z',
      snapshot: { views: 30, uniqueViews: 10, savedBy: 6 },
    };

    expect(
      dispatchGrants(
        { articles, stats, rules, grants: [existing] },
        '2026-12-08T00:00:00.000Z',
      ),
    ).toHaveLength(0);
  });
});

describe('comments', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('登录后发表评论并出现在列表首位', async () => {
    const created = await addComment('a1', '第一次评论');
    const threads = await fetchArticleComments('a1');

    expect(threads[0].comment.id).toBe(created.id);
    expect(threads[0].comment.body).toBe('第一次评论');
    expect(threads[0].comment.author.id).toBe('u1');
  });

  it('回复挂到一级评论下，并记录被回复者', async () => {
    const reply = await addComment('a2', '收到，谢谢', 'c3');
    const threads = await fetchArticleComments('a2');
    const thread = threads.find(item => item.comment.id === 'c3');

    expect(thread).toBeTruthy();
    expect(thread?.replies.some(item => item.id === reply.id)).toBe(true);
    expect(reply.parentId).toBe('c3');
    expect(reply.replyToNickname).toBe('小满');
  });

  it('回复的回复仍挂在一级评论下', async () => {
    const reply = await addComment('a2', '再回复一条', 'c8');

    expect(reply.parentId).toBe('c3');
    expect(reply.replyToNickname).toBe('阿岚');
  });

  it('删除一级评论会级联删除回复', async () => {
    await switchUser('u4');
    await deleteComment('c3');

    const threads = await fetchArticleComments('a2');
    expect(threads.some(item => item.comment.id === 'c3')).toBe(false);
  });

  it('空评论与超长评论被拒绝', async () => {
    await expect(addComment('a1', '   ')).rejects.toThrow('评论不能为空');
    await expect(addComment('a1', 'a'.repeat(201))).rejects.toThrow(
      '评论最多 200 字',
    );
  });

  it('游客不能发表评论', async () => {
    await logout();
    await expect(addComment('a1', '游客评论')).rejects.toThrow(
      '登录后才能评论',
    );
  });
});

describe('likes', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('点赞与取消点赞同步计数', async () => {
    const before = await fetchArticle('a1');
    const beforeLikes = before.stats.likes;
    expect(before.liked).toBe(false);

    const toggled = await toggleArticleLike('a1');
    expect(toggled.liked).toBe(true);

    const after = await fetchArticle('a1');
    expect(after.liked).toBe(true);
    expect(after.stats.likes).toBe(beforeLikes + 1);

    await toggleArticleLike('a1');
    const back = await fetchArticle('a1');
    expect(back.liked).toBe(false);
    expect(back.stats.likes).toBe(beforeLikes);
  });

  it('游客不能点赞', async () => {
    await logout();
    await expect(toggleArticleLike('a1')).rejects.toThrow('登录后才能点赞');
  });
});

describe('my profile', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('汇总我的作品数据', async () => {
    const profile = await fetchMyProfile();

    expect(profile.stats.workCount).toBe(1);
    expect(profile.stats.articleCount).toBe(1);
    expect(profile.stats.videoCount).toBe(0);
    expect(profile.stats.totalUniqueViews).toBe(12);
    expect(profile.stats.totalSaves).toBe(1);
  });
});

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  it('默认跟随系统主题并开启通知', () => {
    const state = useSettingsStore.getState();

    expect(state.themeMode).toBe('system');
    expect(state.notificationsEnabled).toBe(true);
  });

  it('修改主题模式', () => {
    useSettingsStore.getState().setThemeMode('dark');

    expect(useSettingsStore.getState().themeMode).toBe('dark');
  });
});
