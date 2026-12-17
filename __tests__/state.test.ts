import {
  addComment,
  createWork,
  deleteAccount,
  deleteComment,
  deleteWork,
  fetchArticle,
  fetchArticleComments,
  fetchCommunityArticles,
  fetchCommunities,
  fetchCommunity,
  fetchCommunityMembersOf,
  fetchCommunityStats,
  fetchCommunityWorks,
  fetchDiscoverCommunities,
  fetchCommunityMemberLeaderboard,
  fetchCommunityWorkLeaderboard,
  archiveCommunity,
  unarchiveCommunity,
  fetchCommunityBans,
  fetchRecommendedCommunityWorks,
  fetchMyCommunities,
  joinCommunity,
  leaveCommunity,
  createCommunity,
  updateCommunity,
  updateCommunityMemberRole,
  removeCommunityMember,
  transferCommunityOwner,
  muteCommunityMember,
  unmuteCommunityMember,
  banCommunityMember,
  unbanCommunityMember,
  fetchAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  pinCommunityWork,
  unpinCommunityWork,
  fetchActivityFeed,
  fetchMyProfile,
  fetchMyWorks,
  fetchQuestionAnswers,
  fetchSession,
  listModerationReports,
  login,
  logout,
  register,
  publishWork,
  reportComment,
  reportWork,
  resetMockData,
  resetPassword,
  changePassword,
  resolveReport,
  setUserRole,
  switchUser,
  toggleArticleLike,
  toggleArticleSave,
  toggleCommentLike,
  unpublishWork,
  updateComment,
  advanceDay,
  simulateReads,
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
      questionId: null,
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
      questionId: null,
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

describe('works lifecycle', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('草稿 → 发布 → 下架 → 删除', async () => {
    const draft = await createWork({
      title: '新的作品',
      body: '正文内容',
      kind: 'article',
      coverColor: '#111111',
    });
    expect(draft.status).toBe('draft');

    const all = await fetchMyWorks({ status: 'all' });
    expect(all.some(item => item.id === draft.id)).toBe(true);

    const published = await publishWork(draft.id);
    expect(published.status).toBe('published');

    const draftAgain = await unpublishWork(draft.id);
    expect(draftAgain.status).toBe('draft');

    await deleteWork(draft.id);
    await expect(fetchArticle(draft.id)).rejects.toThrow('作品不存在');
  });

  it('列表返回摘要与统计并支持分页', async () => {
    const first = await fetchCommunityArticles({ limit: 1 });
    const second = await fetchCommunityArticles({ limit: 1, cursor: '1' });

    expect(first).toHaveLength(1);
    expect(first[0].excerpt.length).toBeLessThanOrEqual(60);
    expect(first[0].stats).toBeDefined();
    expect(first[0].id).not.toBe(second[0].id);
    await expect(fetchCommunityArticles({ limit: 0 })).rejects.toThrow('limit');
  });
});

describe('comment interactions', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('评论点赞与编辑', async () => {
    const created = await addComment('a1', '原始评论');
    const liked = await toggleCommentLike(created.id);
    expect(liked.liked).toBe(true);

    const updated = await updateComment(created.id, '编辑后的评论');
    expect(updated.body).toBe('编辑后的评论');
    expect(updated.editedAt).not.toBeNull();

    const threads = await fetchArticleComments('a1');
    const target = threads.find(item => item.comment.id === created.id);
    expect(target?.comment.likes).toBe(1);
    expect(target?.comment.liked).toBe(true);
  });
});

describe('reports & moderation', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('举报去重，管理员处理举报', async () => {
    const report = await reportComment('c1', '不当内容');
    await expect(reportComment('c1', '重复举报')).rejects.toThrow('已提交');

    await switchUser('u10');
    const pending = await listModerationReports();
    expect(pending.some(item => item.id === report.id)).toBe(true);

    const resolved = await resolveReport(report.id, 'dismiss');
    expect(resolved.status).toBe('dismissed');
  });

  it('删除作品并让读取返回 404', async () => {
    const report = await reportWork('a1', '侵权');
    await switchUser('u10');
    await resolveReport(report.id, 'delete_work');

    await expect(fetchArticle('a1')).rejects.toThrow('作品不存在');
    await expect(fetchCommunityArticles()).resolves.toBeTruthy();
  });

  it('只有运营能修改角色', async () => {
    await switchUser('u11');
    const updated = await setUserRole('u12', 'moderator');
    expect(updated.role).toBe('moderator');

    await switchUser('u12');
    await expect(setUserRole('u1', 'moderator')).rejects.toThrow('只有运营');
  });
});

describe('dev endpoints auth', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('游客不能使用开发接口', async () => {
    await logout();
    await expect(simulateReads('a1', 5)).rejects.toThrow('登录');
    await expect(advanceDay()).rejects.toThrow('登录');
  });
});

describe('account deletion', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('注销后匿名化并隐藏作品，会话失效', async () => {
    await deleteAccount();

    const session = await fetchSession();
    expect(session.signedIn).toBe(false);
    expect(session.user?.nickname).toBe('已注销用户');
    await expect(fetchArticle('a1')).rejects.toThrow('作品不存在');
  });
});

describe('registration', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('注册新用户并自动登录，手机号/昵称唯一', async () => {
    const session = await register({
      phone: '13800138099',
      nickname: '新跑者',
      password: 'password123',
    });
    expect(session.signedIn).toBe(true);
    expect(session.user?.nickname).toBe('新跑者');
    expect(session.token).toBeTruthy();

    await expect(
      register({
        phone: '13800138099',
        nickname: '另一个',
        password: 'password123',
      }),
    ).rejects.toThrow('已注册');
    await expect(
      register({
        phone: '13800138098',
        nickname: '新跑者',
        password: 'password123',
      }),
    ).rejects.toThrow('昵称');

    await logout();
    await expect(
      login({ phone: '13800138098', password: 'password123' }),
    ).rejects.toThrow('尚未注册');
    await expect(
      login({ phone: '13800138099', password: 'wrong-password' }),
    ).rejects.toThrow('密码不正确');
    await logout();
    const relogin = await login({
      phone: '13800138099',
      password: 'password123',
    });
    expect(relogin.signedIn).toBe(true);
  });

  it('注销后同一手机号可以重新注册', async () => {
    await deleteAccount();
    const session = await register({
      phone: '13800138000',
      nickname: '回头跑者',
      password: 'password123',
    });
    expect(session.user?.nickname).toBe('回头跑者');
  });
});

describe('community refactor', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('多社区列表、加入退出与作品隔离', async () => {
    const list = await fetchCommunities();
    expect(list.length).toBeGreaterThanOrEqual(3);
    const home = list.find(item => item.id === 'c-run');
    expect(home?.joined).toBe(true);
    expect(home?.myRole).toBe('owner');

    const trail = list.find(item => item.id === 'c-trail');
    expect(trail?.joined).toBe(false);

    const trailWorks = await fetchCommunityWorks('c-trail');
    expect(trailWorks.length).toBeGreaterThan(0);
    expect(trailWorks.every(item => item.id.startsWith('c2'))).toBe(true);
    const pinned = await fetchCommunityWorks('c-trail', { feed: 'pinned' });
    expect(pinned.map(item => item.id)).toEqual(['c2a1']);
    const recommended = await fetchRecommendedCommunityWorks('c-trail');
    expect(recommended.some(item => item.id === 'c2a1')).toBe(true);

    await joinCommunity('c-trail');
    const mine = await fetchMyCommunities();
    expect(
      mine.some(
        item => item.role === 'member' && item.community.id === 'c-trail',
      ),
    ).toBe(true);
    const afterJoin = await fetchCommunity('c-trail');
    expect(afterJoin.joined).toBe(true);

    await leaveCommunity('c-trail');
    const afterLeave = await fetchCommunity('c-trail');
    expect(afterLeave.joined).toBe(false);

    // 加入社区后才能在该社区发作品
    await expect(
      createWork({
        title: '未加入社区发帖',
        body: 'x',
        kind: 'article',
        coverColor: '#10B981',
        communityId: 'c-trail',
      }),
    ).rejects.toThrow('请先加入');
    await joinCommunity('c-trail');
    const work = await createWork({
      title: '社区隔离测试',
      body: 'x',
      kind: 'article',
      coverColor: '#10B981',
      communityId: 'c-trail',
    });
    expect(work.communityId).toBe('c-trail');
  });

  it('创建/编辑社区、公告与置顶精选', async () => {
    const created = await createCommunity({
      name: '夜跑小队',
      description: '晚上一起跑步',
      avatarColor: '#F97316',
      rules: '注意安全',
    });
    expect(created.myRole).toBe('owner');
    expect(created.joined).toBe(true);

    const updated = await updateCommunity(created.id, { name: '晨跑小队' });
    expect(updated.name).toBe('晨跑小队');

    const ann = await createAnnouncement(created.id, {
      title: '第一次约跑',
      body: '周三晚 8 点',
      pinned: true,
    });
    const anns = await fetchAnnouncements(created.id);
    expect(anns.map(item => item.id)).toContain(ann.id);
    const detail = await fetchCommunity(created.id);
    expect(detail.latestAnnouncement?.title).toBe('第一次约跑');
    await deleteAnnouncement(created.id, ann.id);
    expect((await fetchAnnouncements(created.id)).length).toBe(0);

    await pinCommunityWork('c-run', { workId: 'a2', kind: 'pin' });
    const pinned = await fetchCommunityWorks('c-run', { feed: 'pinned' });
    expect(pinned.some(item => item.id === 'a2')).toBe(true);
    await unpinCommunityWork('c-run', 'a2', 'pin');
    const after = await fetchCommunityWorks('c-run', { feed: 'pinned' });
    expect(after.some(item => item.id === 'a2')).toBe(false);
  });

  it('成员角色、移除、禁言封禁与转让', async () => {
    const members = await fetchCommunityMembersOf('c-run', { role: 'member' });
    expect(members.length).toBeGreaterThan(0);
    expect(members.every(item => item.role === 'member')).toBe(true);

    await updateCommunityMemberRole('c-run', 'u4', 'moderator');
    const mods = await fetchCommunityMembersOf('c-run', { role: 'moderator' });
    expect(mods.some(item => item.user.id === 'u4')).toBe(true);

    // 成员不能管理角色
    await switchUser('u4');
    await expect(
      updateCommunityMemberRole('c-run', 'u5', 'moderator'),
    ).rejects.toThrow('没有权限');
    await switchUser('u1');

    // 移除主社区成员（还有 c-trail 可切换）
    await removeCommunityMember('c-run', 'u6');
    expect(
      (await fetchCommunityMembersOf('c-run')).some(
        item => item.user.id === 'u6',
      ),
    ).toBe(false);
    const u6 = (await fetchCommunities()).find(item => item.id === 'c-trail');
    expect(u6).toBeDefined();

    // 禁言后不能评论/发帖
    await muteCommunityMember('c-run', 'u5', 3600);
    await switchUser('u5');
    await expect(
      createWork({
        title: '禁言测试',
        body: 'x',
        kind: 'article',
        coverColor: '#F97316',
      }),
    ).rejects.toThrow('禁言');
    await switchUser('u1');
    await unmuteCommunityMember('c-run', 'u5');

    // 封禁后不能重新加入
    await banCommunityMember('c-run', 'u8', '测试');
    await switchUser('u8');
    await expect(joinCommunity('c-run')).rejects.toThrow('封禁');
    await switchUser('u1');
    await unbanCommunityMember('c-run', 'u8');
    await switchUser('u8');
    await expect(joinCommunity('c-run')).resolves.toBeTruthy();
    await switchUser('u1');

    // 转让 owner
    const newOwner = await transferCommunityOwner('c-run', 'u2');
    expect(newOwner.role).toBe('owner');
    const membersAfter = await fetchCommunityMembersOf('c-run', {
      role: 'admin',
    });
    expect(membersAfter.some(item => item.user.id === 'u1')).toBe(true);
  });

  it('社区统计与动态按社区过滤', async () => {
    const stats = await fetchCommunityStats('c-run');
    expect(stats.memberCount).toBe(12);
    expect(stats.workCount).toBeGreaterThan(0);
    expect(stats.totalViews).toBeGreaterThan(0);
    expect(stats.commentCount).toBeGreaterThan(0);

    const activity = await fetchActivityFeed({ communityId: 'c-trail' });
    expect(activity.length).toBeGreaterThan(0);
    expect(activity.some(event => event.id === 'article:c2a1')).toBe(true);
  });
});

describe('community discovery & leaderboards (v5.3-5.5)', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('发现页按热度返回活跃社区', async () => {
    const list = await fetchDiscoverCommunities(10);
    expect(list.length).toBeGreaterThanOrEqual(3);
    expect(list.every(item => item.community.status === 'active')).toBe(true);
    for (let i = 1; i < list.length; i += 1) {
      expect(list[i - 1].score).toBeGreaterThanOrEqual(list[i].score);
    }
    expect(list[0].score).toBeGreaterThan(0);
    await expect(fetchDiscoverCommunities(0)).rejects.toThrow('limit');
  });

  it('成员/作品排行、时间窗口与社区内搜索', async () => {
    const members = await fetchCommunityMemberLeaderboard('c-run');
    expect(members.length).toBeGreaterThan(0);
    expect(members[0].rank).toBe(1);
    expect(members.every((item, index) => item.rank === index + 1)).toBe(true);

    const works = await fetchCommunityWorkLeaderboard('c-run');
    expect(works.length).toBeGreaterThan(0);
    expect(works[0].rank).toBe(1);
    expect(works[0].work.title).toBeTruthy();
    expect(works[0].commentCount).toBeGreaterThanOrEqual(0);

    const recent = await fetchCommunityWorkLeaderboard('c-run', {
      window: '7d',
    });
    expect(Array.isArray(recent)).toBe(true);
    await expect(
      fetchCommunityMemberLeaderboard('c-run', { window: 'bad' as never }),
    ).rejects.toThrow('window');

    const search = await fetchCommunityWorks('c-run', { q: '配速' });
    expect(search.length).toBeGreaterThan(0);
    await expect(
      fetchCommunityWorks('c-run', { q: 'x'.repeat(51) }),
    ).rejects.toThrow('搜索词');
  });

  it('归档只读、解除归档与处分列表', async () => {
    await expect(archiveCommunity('c-run')).resolves.toMatchObject({
      status: 'archived',
    });
    await expect(
      createWork({
        title: '归档后发帖',
        body: 'x',
        kind: 'article',
        coverColor: '#F97316',
      }),
    ).rejects.toThrow('归档');
    await expect(joinCommunity('c-run')).rejects.toThrow('归档');
    const unarchived = await unarchiveCommunity('c-run');
    expect(unarchived.status).toBe('active');
    const created = await createWork({
      title: '恢复后发帖',
      body: 'x',
      kind: 'article',
      coverColor: '#F97316',
    });
    expect(created.communityId).toBe('c-run');

    await muteCommunityMember('c-run', 'u5', 3600, '测试禁言');
    const bans = await fetchCommunityBans('c-run');
    expect(bans.some(item => item.userId === 'u5' && item.mutedUntil)).toBe(
      true,
    );
    await switchUser('u4');
    await expect(fetchCommunityBans('c-run')).rejects.toThrow('没有权限');
    await switchUser('u1');
  });

  it('举报携带目标摘要', async () => {
    const workReport = await reportWork('a1', '内容问题');
    expect(workReport.target?.type).toBe('work');
    expect(workReport.target?.workId).toBe('a1');
    expect(workReport.target?.workTitle).toBeTruthy();
    const commentReport = await reportComment('c1', '评论问题');
    expect(commentReport.target?.type).toBe('comment');
    expect(commentReport.target?.body).toBeTruthy();
  });
});

describe('answer inline interactions', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('回答卡片内：点赞、收藏、评论、回复、评论点赞与删除', async () => {
    const before = await fetchArticle('an1');
    const beforeLikes = before.stats.likes;
    const beforeSaves = before.stats.savedBy;
    const liked = await toggleArticleLike('an1');
    expect(liked.liked).toBe(true);
    const saved = await toggleArticleSave('an1');
    expect(saved.saved).toBe(true);
    const after = await fetchArticle('an1');
    expect(after.stats.likes).toBe(beforeLikes + 1);
    expect(after.stats.savedBy).toBe(beforeSaves + 1);
    expect(after.liked).toBe(true);
    expect(after.saved).toBe(true);

    const comment = await addComment('an1', '回答很有帮助');
    expect(comment.author.id).toBe('u1');
    const reply = await addComment('an1', '补充回复', comment.id);
    expect(reply.parentId).toBe(comment.id);
    const threads = await fetchArticleComments('an1');
    const thread = threads.find(item => item.comment.id === comment.id);
    expect(thread?.replies.some(item => item.id === reply.id)).toBe(true);

    const commentLiked = await toggleCommentLike(comment.id);
    expect(commentLiked.liked).toBe(true);
    await deleteComment(reply.id);
    const afterDelete = await fetchArticleComments('an1');
    expect(
      afterDelete
        .find(item => item.comment.id === comment.id)
        ?.replies.some(item => item.id === reply.id),
    ).toBe(false);
  });
});

describe('Q&A works', () => {
  it('回答分页：q1 多于 10 条，按最后一条 id 继续加载且全部可见', async () => {
    const all = await fetchQuestionAnswers('q1', { limit: 50 });
    expect(all.length).toBe(12);
    expect(
      all.every(item => item.kind === 'answer' && item.questionId === 'q1'),
    ).toBe(true);

    const first = await fetchQuestionAnswers('q1', { limit: 10 });
    expect(first.length).toBe(10);
    const second = await fetchQuestionAnswers('q1', {
      limit: 10,
      cursor: first[first.length - 1].id,
    });
    expect(second.length).toBe(2);
    const loaded = [...first, ...second];
    expect(loaded.map(item => item.id)).toEqual(all.map(item => item.id));
    expect(new Set(loaded.map(item => item.id)).size).toBe(12);

    // 数字游标仍兼容（原有 keyset 偏移语义）
    const offsetPage = await fetchQuestionAnswers('q1', {
      limit: 10,
      cursor: '10',
    });
    expect(offsetPage.map(item => item.id)).toEqual(
      second.map(item => item.id),
    );
    await expect(
      fetchQuestionAnswers('q1', { limit: 10, cursor: 'not-exist' }),
    ).rejects.toThrow('cursor 无效');
  });

  beforeEach(async () => {
    await resetMockData();
  });

  it('提问与回答：创建、校验、回答列表与级联删除', async () => {
    const question = await createWork({
      title: '新问题：新手怎么开始',
      body: '描述',
      kind: 'question',
      coverColor: '#2f6fed',
    });
    expect(question.kind).toBe('question');
    expect(question.questionId).toBeNull();

    await expect(
      createWork({
        title: '带时长的问题',
        body: 'x',
        kind: 'question',
        coverColor: '#2f6fed',
        durationSeconds: 10,
      }),
    ).rejects.toThrow('提问不接受时长');

    const draftAnswer = await createWork({
      title: '回答：新手怎么开始',
      body: '从慢跑开始',
      kind: 'answer',
      coverColor: '#2f6fed',
      questionId: question.id,
    });
    expect(draftAnswer.questionId).toBe(question.id);

    await expect(
      createWork({
        title: '回答不存在的问题',
        body: 'y',
        kind: 'answer',
        coverColor: '#2f6fed',
        questionId: 'missing',
      }),
    ).rejects.toThrow('问题不存在');

    await publishWork(question.id);
    const answer = await publishWork(draftAnswer.id);

    const answers = await fetchQuestionAnswers(question.id);
    expect(answers.map(item => item.id)).toContain(answer.id);
    expect(answers[0].author.nickname).toBeTruthy();
    expect(answers.every(item => item.kind === 'answer')).toBe(true);

    await expect(fetchQuestionAnswers('a1')).rejects.toThrow('问题不存在');

    await deleteWork(question.id);
    await expect(fetchArticle(answer.id)).rejects.toThrow('作品不存在');
  });
});

describe('password auth', () => {
  beforeEach(async () => {
    await resetMockData();
  });

  it('修改密码校验当前密码并生效', async () => {
    await expect(
      changePassword({
        currentPassword: 'wrong',
        newPassword: 'new-password-1',
      }),
    ).rejects.toThrow('当前密码不正确');

    await changePassword({
      currentPassword: 'feel-demo-123456',
      newPassword: 'new-password-1',
    });
    await logout();

    await expect(
      login({ phone: '13800138000', password: 'feel-demo-123456' }),
    ).rejects.toThrow('密码不正确');
    const session = await login({
      phone: '13800138000',
      password: 'new-password-1',
    });
    expect(session.signedIn).toBe(true);
  });

  it('重置密码校验验证码并撤销会话', async () => {
    await expect(
      resetPassword({
        phone: '13800138000',
        code: '000000',
        newPassword: 'reset-password-1',
      }),
    ).rejects.toThrow('验证码不正确');

    await resetPassword({
      phone: '13800138000',
      code: '123456',
      newPassword: 'reset-password-1',
    });
    const session = await fetchSession();
    expect(session.signedIn).toBe(false);

    const relogin = await login({
      phone: '13800138000',
      password: 'reset-password-1',
    });
    expect(relogin.signedIn).toBe(true);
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
