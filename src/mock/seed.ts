import { evaluateRules } from './engine';
import { DEMO_PASSWORD, hashPassword } from './password';
import type {
  Announcement,
  Article,
  ArticleStats,
  BadgeRule,
  Comment,
  CommunityMembership,
  CommunityPin,
  CommunityRecord,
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

const QUESTION_SEEDS: [authorId: string, title: string, body: string][] = [
  [
    'u2',
    '新手第一次跑 5 公里，配速多少比较合适？',
    '刚开始跑步，平时主要快走，这周想挑战第一个 5 公里。请问配速控制在多少不容易受伤？需要跑前热身多久？',
  ],
  [
    'u4',
    '跑完膝盖外侧有点疼，是髂胫束的问题吗？',
    '最近跑量加到每周 30 公里，每次跑到 4 公里左右右膝外侧开始疼，停下来就好。大家有类似经历吗？',
  ],
  [
    'u5',
    '夏天晨跑应该怎么补水？',
    '早上 6 点出门跑 8 公里，最近天气热，跑到后面总觉得口干。是带水还是跑前喝？',
  ],
  [
    'u6',
    '全马前一周应该怎么安排训练？',
    '下周日跑第一个全马，本周还要不要跑长距离？还是以休息和轻松跑为主？',
  ],
  [
    'u7',
    '跑鞋大概多少公里需要更换？',
    '一双日常训练鞋已经跑了 600 公里，鞋底花纹还在，但感觉缓震不如刚买时了，需要换吗？',
  ],
];

const ANSWER_SEEDS: [
  authorId: string,
  title: string,
  body: string,
  questionId: string,
][] = [
  [
    'u3',
    '回答：新手第一次 5 公里，配速多少合适',
    '能边跑边完整说话的强度就可以，大多数新手 7–8 分钟每公里都正常。前 10 分钟用慢走或快走热身，跑完别立刻停，慢走 5 分钟再拉伸。',
    'q1',
  ],
  [
    'u8',
    '回答：膝盖外侧疼先减量',
    '如果每次固定在 4 公里左右出现，建议先减跑量、加强臀中肌，跑后冰敷。持续两周不缓解就去看医生，别硬撑。',
    'q2',
  ],
  [
    'u9',
    '回答：夏天晨跑可以带小水壶',
    '超过 6 公里或天热时最好带水或规划有补给点的路线，跑前半小时喝 200–300ml，不用一次灌太多。',
    'q3',
  ],
  [
    'u10',
    '回答：赛前一周以休息为主',
    '赛前一周减量到平时的 40%–50%，做 2–3 次轻松跑即可，别临时加长距离。保证睡眠和碳水，比赛日按计划配速起步。',
    'q4',
  ],
  [
    'u11',
    '回答：鞋底磨损比里程更可靠',
    '除了里程，看鞋底外侧和中底是否明显塌陷，跑后膝盖或其他部位是否比以前更容易酸痛。600 公里可以开始准备一双替换鞋了。',
    'q5',
  ],
  [
    'u2',
    '回答：跑前动态热身更合适',
    '补充一下，跑前做动态热身（高抬腿、弓步走）比静态拉伸更合适，静态拉伸放在跑后。',
    'q1',
  ],
  [
    'u4',
    '回答：先从跑走结合开始',
    '可以从跑 1 分钟走 1 分钟循环开始，每次 20 分钟，每周 3 次；两周后把跑的时间慢慢拉长，不要一上来就追求距离。',
    'q1',
  ],
  [
    'u5',
    '回答：呼吸不用刻意数步子',
    '保持能说完整句子的节奏即可；如果喘得说不出话就放慢，鼻吸口呼、两步一吸两步一呼只是参考，不必强求。',
    'q1',
  ],
  [
    'u6',
    '回答：选一双合脚的缓震跑鞋',
    '新手不用纠结碳板，选一双合脚、缓震合适的日常慢跑鞋；跑前动态热身 5 分钟，跑后慢走和拉伸 5–10 分钟。',
    'q1',
  ],
  [
    'u7',
    '回答：每周跑量增加别超过 10%',
    '记录每次跑了多久和感觉，周跑量增幅控制在 10% 以内；连续跑两天后安排一天休息或交叉训练。',
    'q1',
  ],
  [
    'u8',
    '回答：小腿紧可以靠墙压一压',
    '跑后小腿发紧试试靠墙拉伸腓肠肌和比目鱼肌，每侧 30 秒 × 2 组；如果持续疼痛影响走路，先休息并咨询医生。',
    'q1',
  ],
  [
    'u9',
    '回答：早晨空腹跑要量力而行',
    '低强度 30 分钟以内可以，但容易头晕的话先吃半根香蕉或一片面包；夏天注意补水和避开高温时段。',
    'q1',
  ],
  [
    'u10',
    '回答：先建立习惯再谈配速',
    '前四周的目标是每周稳定出门 3 次，不追求配速；身体适应后可以加入一次轻松的长距离。',
    'q1',
  ],
  [
    'u11',
    '回答：跑姿放松最重要',
    '肩膀放松、手臂自然前后摆，步幅别迈太大；让脚落在身体重心下方附近，减少刹车效应，避免膝盖压力过大。',
    'q1',
  ],
  [
    'u12',
    '回答：记录跑步感受比数据更有用',
    '每次跑完记一句今天的状态：腿沉不沉、呼吸顺不顺、睡眠如何；比单纯盯配速更能帮你调整训练。',
    'q1',
  ],
  [
    'u3',
    '回答：出现持续疼痛就停跑',
    '训练后的酸痛 24–48 小时缓解通常正常；关节刺痛或持续加重请停跑并寻求专业评估，别硬撑。',
    'q1',
  ],
];

const COMMUNITIES: CommunityRecord[] = [
  {
    id: COMMUNITY.id,
    name: '跑步',
    description: '城市路跑与日常训练：配速、跑量、装备与比赛经验。',
    avatarColor: '#F97316',
    rules: '友善交流、不发布广告；训练建议请结合自身情况。',
    status: 'active',
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
    creatorId: 'u1',
  },
  {
    id: 'c-trail',
    name: '越野跑',
    description: '山路、越野赛事、装备与户外安全经验分享。',
    avatarColor: '#10B981',
    rules: '安全第一；分享路线请注明难度与补给点。',
    status: 'active',
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-12-05T08:00:00.000Z',
    creatorId: 'u2',
  },
  {
    id: 'c-marathon',
    name: '马拉松训练',
    description: '从 5 公里到全马的训练计划、配速策略与赛后恢复。',
    avatarColor: '#8B5CF6',
    rules: '理性训练，量力而行；不鼓励带伤硬撑。',
    status: 'active',
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-08T08:00:00.000Z',
    creatorId: 'u3',
  },
];

const ALL_USER_IDS = [
  'u1',
  'u2',
  'u3',
  'u4',
  'u5',
  'u6',
  'u7',
  'u8',
  'u9',
  'u10',
  'u11',
  'u12',
];

const COMMUNITY_MEMBERS: CommunityMembership[] = [
  ...ALL_USER_IDS.map((userId, index) => ({
    communityId: COMMUNITY.id,
    userId,
    role: (userId === 'u1'
      ? 'owner'
      : userId === 'u2'
      ? 'admin'
      : userId === 'u3' || userId === 'u10'
      ? 'moderator'
      : 'member') as CommunityMembership['role'],
    joinedAt: new Date(Date.UTC(2026, 10, 1 + index, 8, 0, 0)).toISOString(),
  })),
  ...['u2', 'u4', 'u5', 'u6', 'u7', 'u8'].map((userId, index) => ({
    communityId: 'c-trail',
    userId,
    role: (userId === 'u2'
      ? 'owner'
      : userId === 'u4'
      ? 'admin'
      : 'member') as CommunityMembership['role'],
    joinedAt: new Date(Date.UTC(2026, 10, 20 + index, 8, 0, 0)).toISOString(),
  })),
  ...['u3', 'u5', 'u9', 'u10', 'u11', 'u12'].map((userId, index) => ({
    communityId: 'c-marathon',
    userId,
    role: (userId === 'u3'
      ? 'owner'
      : userId === 'u5'
      ? 'admin'
      : 'member') as CommunityMembership['role'],
    joinedAt: new Date(Date.UTC(2026, 11, 1 + index, 8, 0, 0)).toISOString(),
  })),
];

const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    communityId: COMMUNITY.id,
    authorId: 'u1',
    title: '跑步社区公告：一起维护训练氛围',
    body: '欢迎分享训练日常与比赛经验；提问前可先看看精选内容。',
    pinned: true,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'ann-2',
    communityId: COMMUNITY.id,
    authorId: 'u2',
    title: '本周话题：冬训如何坚持',
    body: '天气转冷，大家是怎么安排晨跑和热身的？欢迎发帖讨论。',
    pinned: false,
    createdAt: '2026-12-10T08:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
  },
  {
    id: 'ann-3',
    communityId: 'c-trail',
    authorId: 'u2',
    title: '越野跑社区须知',
    body: '分享路线请注明距离、累计爬升和补给点；夜跑务必结伴并带头灯。',
    pinned: true,
    createdAt: '2026-12-05T08:00:00.000Z',
    updatedAt: '2026-12-05T08:00:00.000Z',
  },
];

const COMMUNITY_PINS: CommunityPin[] = [
  {
    communityId: COMMUNITY.id,
    workId: 'a1',
    kind: 'pin',
    pinnedAt: '2026-12-11T08:00:00.000Z',
  },
  {
    communityId: COMMUNITY.id,
    workId: 'v1',
    kind: 'feature',
    pinnedAt: '2026-12-11T08:00:00.000Z',
  },
  {
    communityId: 'c-trail',
    workId: 'c2a1',
    kind: 'pin',
    pinnedAt: '2026-12-12T08:00:00.000Z',
  },
  {
    communityId: 'c-trail',
    workId: 'c2v1',
    kind: 'feature',
    pinnedAt: '2026-12-12T08:00:00.000Z',
  },
  {
    communityId: 'c-marathon',
    workId: 'c3a1',
    kind: 'feature',
    pinnedAt: '2026-12-12T08:00:00.000Z',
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
        questionId: null,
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
        questionId: null,
      };
    },
  );

  const questionWorks: Article[] = QUESTION_SEEDS.map(
    ([authorId, title, body], index) => {
      const publishedAt = new Date(
        Date.UTC(2026, 10, 25 + index, 8, 0, 0),
      ).toISOString();

      return {
        id: `q${index + 1}`,
        authorId,
        communityId: COMMUNITY.id,
        title,
        body,
        status: 'published' as const,
        publishedAt,
        updatedAt: publishedAt,
        kind: 'question' as const,
        coverColor: COVER_COLORS[(index + 2) % COVER_COLORS.length],
        coverUrl: null,
        durationSeconds: null,
        questionId: null,
      };
    },
  );

  const answerWorks: Article[] = ANSWER_SEEDS.map(
    ([authorId, title, body, questionId], index) => {
      const publishedAt = new Date(
        Date.UTC(2026, 10, 26 + index, 9, 0, 0),
      ).toISOString();

      return {
        id: `an${index + 1}`,
        authorId,
        communityId: COMMUNITY.id,
        title,
        body,
        status: 'published' as const,
        publishedAt,
        updatedAt: publishedAt,
        kind: 'answer' as const,
        coverColor: COVER_COLORS[(index + 4) % COVER_COLORS.length],
        coverUrl: null,
        durationSeconds: null,
        questionId,
      };
    },
  );

  const otherCommunityWorks: Article[] = [
    {
      id: 'c2a1',
      authorId: 'u4',
      communityId: 'c-trail',
      title: '越野跑入门：从 10 公里山路开始',
      body: '第一次越野跑建议从成熟路线、10 公里以内、累计爬升 300 米左右开始，穿抓地力好的越野鞋，随身带水与能量胶。',
      status: 'published' as const,
      publishedAt: '2026-12-09T08:00:00.000Z',
      updatedAt: '2026-12-09T08:00:00.000Z',
      kind: 'article' as const,
      coverColor: '#10B981',
      coverUrl: null,
      durationSeconds: null,
      questionId: null,
    },
    {
      id: 'c2v1',
      authorId: 'u2',
      communityId: 'c-trail',
      title: '雨战越野：泥地跑法实测',
      body: '（演示数据）视频作品占位：雨天越野的下坡步频与落地方式。',
      status: 'published' as const,
      publishedAt: '2026-12-10T08:00:00.000Z',
      updatedAt: '2026-12-10T08:00:00.000Z',
      kind: 'video' as const,
      coverColor: '#F97316',
      coverUrl: null,
      durationSeconds: 745,
      questionId: null,
    },
    {
      id: 'c3a1',
      authorId: 'u3',
      communityId: 'c-marathon',
      title: '马拉松训练周期怎么排',
      body: '全马备赛建议 16–20 周，分为基础期、强化期、专项期和减量期；每周跑量增幅不要超过 10%，每 3–4 周安排一个恢复周。',
      status: 'published' as const,
      publishedAt: '2026-12-11T08:00:00.000Z',
      updatedAt: '2026-12-11T08:00:00.000Z',
      kind: 'article' as const,
      coverColor: '#8B5CF6',
      coverUrl: null,
      durationSeconds: null,
      questionId: null,
    },
  ];

  const articles: Article[] = [
    ...articleWorks,
    ...videoWorks,
    ...questionWorks,
    ...answerWorks,
    ...otherCommunityWorks,
  ];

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
    ...QUESTION_SEEDS.map((_, index) => ({
      articleId: `q${index + 1}`,
      views: 40 + index * 12,
      uniqueViews: 6 + index,
      savedBy: 1,
      likes: 9 + index * 3,
    })),
    ...ANSWER_SEEDS.map((_, index) => ({
      articleId: `an${index + 1}`,
      views: 18 + index * 5,
      uniqueViews: index < 6 ? 3 + index : 3 + ((index - 6) % 2),
      savedBy: 0,
      likes: 4 + index,
    })),
    { articleId: 'c2a1', views: 30, uniqueViews: 6, savedBy: 1, likes: 8 },
    { articleId: 'c2v1', views: 22, uniqueViews: 5, savedBy: 1, likes: 4 },
    { articleId: 'c3a1', views: 36, uniqueViews: 7, savedBy: 2, likes: 9 },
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
      passwordHash: hashPassword(DEMO_PASSWORD),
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
    communities: COMMUNITIES,
    communityMembers: COMMUNITY_MEMBERS,
    announcements: ANNOUNCEMENTS,
    communityPins: COMMUNITY_PINS,
    communitySanctions: [],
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
