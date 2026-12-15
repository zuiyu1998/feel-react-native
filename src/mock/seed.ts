import { evaluateRules } from './engine';
import type {
  Article,
  ArticleStats,
  BadgeRule,
  Comment,
  DbState,
  Reaction,
  User,
} from './types';

export const COMMUNITY = { id: 'c-run', name: '跑步' };
export const CURRENT_USER_ID = 'u1';

const USERS: User[] = [
  {
    id: 'u1',
    nickname: '林一',
    initial: '林',
    avatarColor: '#2f6fed',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T21:40:00.000Z',
    commentCount: 42,
    repliesReceived: 12,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u2',
    nickname: '阿岚',
    initial: '岚',
    avatarColor: '#16a34a',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T21:30:00.000Z',
    commentCount: 320,
    repliesReceived: 85,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u3',
    nickname: '老周',
    initial: '周',
    avatarColor: '#d97706',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T21:10:00.000Z',
    commentCount: 180,
    repliesReceived: 64,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u4',
    nickname: '小满',
    initial: '满',
    avatarColor: '#dc2626',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T20:55:00.000Z',
    commentCount: 96,
    repliesReceived: 31,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u5',
    nickname: '陈默',
    initial: '陈',
    avatarColor: '#7c3aed',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T20:30:00.000Z',
    commentCount: 58,
    repliesReceived: 20,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u6',
    nickname: '苏苏',
    initial: '苏',
    avatarColor: '#0d9488',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T20:05:00.000Z',
    commentCount: 210,
    repliesReceived: 47,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u7',
    nickname: '阿凯',
    initial: '凯',
    avatarColor: '#b45309',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T19:40:00.000Z',
    commentCount: 33,
    repliesReceived: 9,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u8',
    nickname: '木木',
    initial: '木',
    avatarColor: '#4f46e5',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T19:20:00.000Z',
    commentCount: 74,
    repliesReceived: 26,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u9',
    nickname: '声音',
    initial: '声',
    avatarColor: '#c026d3',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T18:50:00.000Z',
    commentCount: 15,
    repliesReceived: 4,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u10',
    nickname: '小黑',
    initial: '黑',
    avatarColor: '#334155',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T18:20:00.000Z',
    commentCount: 8,
    repliesReceived: 2,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u11',
    nickname: '阿飞',
    initial: '飞',
    avatarColor: '#0369a1',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T17:50:00.000Z',
    commentCount: 61,
    repliesReceived: 18,
    nicknameChangedAt: null,
    role: 'member',
  },
  {
    id: 'u12',
    nickname: '疾风',
    initial: '疾',
    avatarColor: '#15803d',
    communityId: COMMUNITY.id,
    lastActiveAt: '2026-12-07T17:20:00.000Z',
    commentCount: 27,
    repliesReceived: 7,
    nicknameChangedAt: null,
    role: 'member',
  },
];

/** [作者, 标题, 去重阅读数, 收藏数] —— 数据写死，保证演示可复现。 */
const COMMENTS: Comment[] = [
  {
    id: 'c1',
    articleId: 'a1',
    authorId: 'u2',
    parentId: null,
    replyToUserId: null,
    body: '膝盖疼真的要注意，跑前热身加个靠墙静蹲会好很多。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-12-03T10:20:00.000Z',
  },
  {
    id: 'c2',
    articleId: 'a1',
    authorId: 'u5',
    parentId: null,
    replyToUserId: null,
    body: '10 公里首跑就这个配速，很强了，我当年是走下来的。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-12-04T02:05:00.000Z',
  },
  {
    id: 'c3',
    articleId: 'a2',
    authorId: 'u4',
    parentId: null,
    replyToUserId: null,
    body: '5:10 的配速太顶了，计划表能分享一下吗？',
    likes: 0,
    editedAt: null,
    createdAt: '2026-11-22T09:30:00.000Z',
  },
  {
    id: 'c4',
    articleId: 'a2',
    authorId: 'u6',
    parentId: null,
    replyToUserId: null,
    body: '复盘写得很细，收藏了，下周照着练。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-11-23T13:10:00.000Z',
  },
  {
    id: 'c5',
    articleId: 'a5',
    authorId: 'u2',
    parentId: null,
    replyToUserId: null,
    body: '跑鞋这块确实水很深，第二类我踩过坑。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-11-25T08:40:00.000Z',
  },
  {
    id: 'c6',
    articleId: 'a7',
    authorId: 'u3',
    parentId: null,
    replyToUserId: null,
    body: '12 周计划表已存，跟着跑一个月再来反馈。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-12-01T11:15:00.000Z',
  },
  {
    id: 'c7',
    articleId: 'a1',
    authorId: 'u4',
    parentId: 'c1',
    replyToUserId: 'u2',
    body: '靠墙静蹲 +1，跑完冰敷也很有用。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-12-03T12:40:00.000Z',
  },
  {
    id: 'c8',
    articleId: 'a2',
    authorId: 'u2',
    parentId: 'c3',
    replyToUserId: 'u4',
    body: '可以，我把 12 周表整理一下发出来。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-11-22T11:05:00.000Z',
  },
  {
    id: 'c9',
    articleId: 'a2',
    authorId: 'u6',
    parentId: 'c3',
    replyToUserId: 'u2',
    body: '蹲一个，到时候也发我一份。',
    likes: 0,
    editedAt: null,
    createdAt: '2026-11-22T15:30:00.000Z',
  },
];

const ARTICLE_SEEDS: Array<[string, string, number, number]> = [
  ['u1', '第一次跑完 10 公里：膝盖疼了三天', 12, 1],
  ['u2', '半马复盘：从 6:30 配速到 5:10', 168, 14],
  ['u2', '晨跑一年，我戒掉了闹钟', 96, 6],
  ['u2', '配速训练的三条笨办法', 41, 2],
  ['u3', '跑鞋选购避坑：别买这 3 类', 152, 12],
  ['u3', '下雨天跑步装备清单', 9, 1],
  ['u4', '从 0 到半马：12 周计划表', 210, 23],
  ['u4', '跑后拉伸的 8 个动作', 55, 4],
  ['u5', '心率区间到底怎么算', 88, 7],
  ['u5', '跑者的小腿为什么会粗', 7, 0],
  ['u6', '晨跑打卡 Day 365', 130, 9],
  ['u6', '一个人跑和一群人跑', 22, 2],
  ['u7', '跑步机 vs 路跑：我跑了 3 个月对比', 66, 3],
  ['u7', '第一次跑崩是怎么发生的', 4, 0],
  ['u8', '配速表：5K 到全马', 240, 31],
  ['u8', '关于跑姿，我只信这 3 点', 33, 2],
  ['u9', '夜跑安全清单', 18, 1],
  ['u9', '跑步听什么：我的 12 首歌单', 5, 0],
  ['u10', '新手第一周该跑多少', 3, 0],
  ['u11', '跑团组织一次周末拉练的流程', 74, 6],
  ['u11', '夏天跑步补水踩过的坑', 11, 1],
  ['u12', '我的第一双碳板鞋（真不推荐新手）', 47, 5],
  ['u12', '跑量周记：第 8 周', 6, 0],
];

const COVER_COLORS = [
  '#2f6fed',
  '#0f9d58',
  '#f29900',
  '#d93025',
  '#7b1fa2',
  '#00838f',
  '#ad1457',
  '#3949ab',
];

/** [作者, 标题, 去重播放, 收藏, 时长（秒）, 封面色] */
const VIDEO_SEEDS: Array<[string, string, number, number, number, string]> = [
  ['u2', '晨跑 5 公里实录：配速 5:30，心率 152', 326, 48, 425, '#2f6fed'],
  ['u3', '跑鞋开箱：这双碳板到底值不值', 218, 39, 612, '#0f9d58'],
  ['u5', '雨天 10 公里：装备与路线全记录', 96, 12, 338, '#f29900'],
  ['u4', '拉伸热身跟练 8 分钟（可跟做）', 412, 55, 480, '#7b1fa2'],
  ['u6', '第一次跑半马：全程 vlog', 188, 21, 1024, '#d93025'],
  ['u7', '坡度跑技巧：上坡不崩的 3 个细节', 74, 8, 295, '#00838f'],
  ['u8', '夜跑装备测评：头灯 / 反光背心', 63, 6, 356, '#ad1457'],
  ['u9', '马拉松补给站实录', 52, 4, 240, '#3949ab'],
];

const RULES: BadgeRule[] = [
  {
    id: 'r-first-read',
    name: '第一篇文章被读过',
    description: '有一篇文章被 5 位不同的人读过（去重阅读 ≥ 5）',
    dimension: 'views',
    threshold: 5,
    influence: 35,
  },
  {
    id: 'r-saved',
    name: '单篇被收藏',
    description: '有一篇文章被 5 人收藏',
    dimension: 'saves',
    threshold: 5,
    influence: 55,
  },
  {
    id: 'r-views-100',
    name: '单篇被阅读 100 次',
    description: '有一篇文章去重阅读达到 100',
    dimension: 'views',
    threshold: 100,
    influence: 80,
  },
];

/** 预置的双向喜欢：让演示可以立刻体验到「双向成立」。 */
const SEEDED_REACTIONS: Reaction[] = [
  {
    fromUserId: 'u2',
    onUserId: 'u1',
    kind: 'feel',
    createdAt: '2026-12-06T09:00:00.000Z',
  },
  {
    fromUserId: 'u4',
    onUserId: 'u1',
    kind: 'want',
    createdAt: '2026-12-06T10:00:00.000Z',
  },
  {
    fromUserId: 'u6',
    onUserId: 'u1',
    kind: 'feel',
    createdAt: '2026-12-05T18:00:00.000Z',
  },
];

export function createSeedState(): DbState {
  const articleWorks: Article[] = ARTICLE_SEEDS.map(
    ([authorId, title, ,], index) => {
      const publishedAt = new Date(
        Date.UTC(2026, 10, 20 + (index % 15), 8, 0, 0),
      ).toISOString();

      return {
        id: `a${index + 1}`,
        authorId,
        communityId: COMMUNITY.id,
        title,
        body:
          '（演示数据）这里是一篇跑步社区的文章正文。' +
          '真实版本会由作者在编辑器里写，MVP 先用固定内容展示阅读与收藏数据如何转化成徽章。',
        status: 'published' as const,
        publishedAt,
        updatedAt: publishedAt,
        kind: 'article' as const,
        coverColor: COVER_COLORS[index % COVER_COLORS.length],
        coverUrl: `https://picsum.photos/seed/a${index + 1}/800/450`,
        durationSeconds: null,
      };
    },
  );

  const videoWorks: Article[] = VIDEO_SEEDS.map(
    ([authorId, title, , , duration, color], index) => {
      const publishedAt = new Date(
        Date.UTC(2026, 11, 1 + index, 8, 0, 0),
      ).toISOString();

      return {
        id: `v${index + 1}`,
        authorId,
        communityId: COMMUNITY.id,
        title,
        body: '（演示数据）视频作品占位：MVP 不接入播放器，仅展示封面、时长与统计数据。',
        status: 'published' as const,
        publishedAt,
        updatedAt: publishedAt,
        kind: 'video' as const,
        coverColor: color,
        coverUrl: `https://picsum.photos/seed/v${index + 1}/800/450`,
        durationSeconds: duration,
      };
    },
  );

  const articles: Article[] = [...articleWorks, ...videoWorks];

  const stats: ArticleStats[] = [
    ...ARTICLE_SEEDS.map(([, , uniqueViews, savedBy], index) => ({
      articleId: `a${index + 1}`,
      views: uniqueViews * 3 + 7,
      uniqueViews,
      savedBy,
      likes: Math.round(uniqueViews / 4) + savedBy,
    })),
    ...VIDEO_SEEDS.map(([, , uniqueViews, savedBy], index) => ({
      articleId: `v${index + 1}`,
      views: uniqueViews * 4 + 13,
      uniqueViews,
      savedBy,
      likes: Math.round(uniqueViews / 5) + savedBy,
    })),
  ];

  return {
    currentUserId: CURRENT_USER_ID,
    signedIn: true,
    token: null,
    reports: [],
    media: [],
    likedCommentIds: [],
    deletedWorkIds: [],
    accounts: USERS.map((user, index) => ({
      userId: user.id,
      phone: String(13800138000 + index),
    })),
    users: USERS.map(user => {
      if (user.id === 'u10') {
        return { ...user, role: 'moderator' as const };
      }
      if (user.id === 'u11') {
        return { ...user, role: 'operator' as const };
      }
      return user;
    }),
    community: COMMUNITY,
    articles,
    stats,
    rules: RULES,
    grants: evaluateRules(articles, stats, RULES),
    reactions: SEEDED_REACTIONS,
    connections: [],
    comments: COMMENTS,
    savedArticleIds: [],
    likedArticleIds: [],
    viewed: [],
    lastDispatch: null,
  };
}
