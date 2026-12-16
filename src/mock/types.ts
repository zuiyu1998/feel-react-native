/** MVP mock 数据模型：与未来真实 API 的字段保持一致，后续只替换实现。 */

export type UserId = string;

export type UserRole = 'member' | 'moderator' | 'operator';

export type Permission = 'reports:read' | 'reports:resolve' | 'roles:manage';

export type User = {
  id: UserId;
  nickname: string;
  initial: string;
  avatarColor: string;
  communityId: string;
  lastActiveAt: string;
  commentCount: number;
  repliesReceived: number;
  /** 最近一次修改昵称的时间；null 表示从未修改（30 天限改一次）。 */
  nicknameChangedAt: string | null;
  /** 成员 / 社区管理员（可审核举报）/ 运营（可改角色）。 */
  role: UserRole;
};

export type ContentKind = 'article' | 'video' | 'question' | 'answer';

/** 作品详情（契约中的 Work）。 */
export type Article = {
  id: string;
  authorId: UserId;
  communityId: string;
  title: string;
  body: string;
  status: 'draft' | 'published';
  publishedAt: string | null;
  updatedAt: string;
  /** 作品类型：图文 / 视频（MVP 视频为封面占位，不接入播放器）。 */
  kind: ContentKind;
  coverColor: string;
  /** 真实封面图 URL；null 时用 coverColor 兜底。 */
  coverUrl: string | null;
  /** 视频时长（秒）；图文为 null。 */
  durationSeconds: number | null;
  /** 仅回答（kind=answer）：所回答的问题作品 id；其他类型为 null。 */
  questionId: string | null;
};

/** 列表用作品摘要（契约 v2.0）：不含正文，带 60 字摘要与统计。 */
export type WorkSummary = {
  id: string;
  authorId: UserId;
  communityId: string;
  title: string;
  excerpt: string;
  status: 'draft' | 'published';
  publishedAt: string | null;
  updatedAt: string;
  kind: ContentKind;
  coverColor: string;
  coverUrl: string | null;
  durationSeconds: number | null;
  /** 仅回答（kind=answer）：所回答的问题作品 id；其他类型为 null。 */
  questionId: string | null;
  stats: ArticleStats;
};

/** 前端列表视图：摘要 + 作者（UI 渲染需要）。 */
export type WorkListItem = WorkSummary & { author: User };

export type ArticleStats = {
  articleId: string;
  views: number;
  uniqueViews: number;
  savedBy: number;
  /** 点赞数（情绪表达，不产徽章）。 */
  likes: number;
};

export type BadgeRule = {
  id: string;
  name: string;
  description: string;
  dimension: 'views' | 'saves';
  threshold: number;
  influence: number;
};

export type Grant = {
  id: string;
  userId: UserId;
  ruleId: string;
  articleId: string;
  awardedAt: string;
  snapshot: { views: number; uniqueViews: number; savedBy: number };
};

export type Badge = {
  grantId: string;
  ruleId: string;
  name: string;
  influence: number;
  awardedAt: string;
  articleId: string;
};

export type ReactionKind = 'feel' | 'want' | 'pass';

export type Reaction = {
  fromUserId: UserId;
  onUserId: UserId;
  kind: ReactionKind;
  createdAt: string;
};

export type Connection = {
  id: string;
  userIds: [UserId, UserId];
  createdAt: string;
};

/** 评论：情绪表达，两层楼中楼（parentId 指向一级评论），不产徽章。 */
export type Comment = {
  id: string;
  articleId: string;
  authorId: UserId;
  /** 一级评论为 null；回复统一指向一级评论 id（只做两层）。 */
  parentId: string | null;
  /** 回复某条回复时记录被回复者，用于展示「回复 @昵称」。 */
  replyToUserId: UserId | null;
  body: string;
  likes: number;
  editedAt: string | null;
  createdAt: string;
};

export type CommentWithAuthor = Comment & {
  author: User;
  /** 回复的回复展示「回复 @昵称」；一级评论为 null。 */
  replyToNickname: string | null;
  /** 当前用户是否已点赞该评论。 */
  liked: boolean;
};

/** 一级评论 + 它的回复（按时间正序）。 */
export type CommentThread = {
  comment: CommentWithAuthor;
  replies: CommentWithAuthor[];
};

/** 举报（v3/v4）：评论或作品。 */
export type Report = {
  id: string;
  communityId: string;
  targetType: 'comment' | 'work';
  targetId: string;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
  reviewedAt: string | null;
  note: string | null;
  reporterId: UserId;
  /** 被举报内容摘要（v5.3） */
  target: ReportTarget | null;
};

export type Media = {
  id: string;
  url: string;
  mime: string;
  size: number;
};

export type CommunityRole = 'owner' | 'admin' | 'moderator' | 'member';
export type CommunityStatus = 'active' | 'archived';

/** 社区记录（持久化用；对外的 Community 由服务层按当前用户补充 joined/myRole 等）。 */
export type CommunityRecord = {
  id: string;
  name: string;
  description: string;
  avatarColor: string;
  rules: string;
  status: CommunityStatus;
  createdAt: string;
  updatedAt: string;
  creatorId: string;
};

export type CommunityMembership = {
  communityId: string;
  userId: string;
  role: CommunityRole;
  joinedAt: string;
};

export type Announcement = {
  id: string;
  communityId: string;
  authorId: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CommunityPin = {
  communityId: string;
  workId: string;
  kind: 'pin' | 'feature';
  pinnedAt: string;
};

export type CommunitySanction = {
  communityId: string;
  userId: string;
  banned: boolean;
  mutedUntil: string | null;
  reason: string;
  createdAt: string;
};

export type Community = {
  id: string;
  name: string;
  description: string;
  avatarColor: string;
  rules: string;
  status: CommunityStatus;
  memberCount: number;
  workCount: number;
  createdAt: string;
  joined: boolean;
  myRole: CommunityRole | null;
  latestAnnouncement: Announcement | null;
};

export type MyCommunity = {
  community: Community;
  role: CommunityRole;
  joinedAt: string;
};

export type CommunityStats = {
  communityId: string;
  memberCount: number;
  workCount: number;
  totalViews: number;
  totalUniqueViews: number;
  totalSaves: number;
  totalLikes: number;
  commentCount: number;
  newMembers7d: number;
  newWorks7d: number;
};

export type DbState = {
  currentUserId: UserId;
  /** 是否已登录；false 为游客态（可浏览，写操作需登录）。 */
  signedIn: boolean;
  /** 当前 Bearer token（mock 用，刷新后轮换）。 */
  token: string | null;
  users: User[];
  /** 手机号绑定（仅 mock 保存；User schema 不暴露）；passwordHash 为 mock 哈希。 */
  accounts: { userId: string; phone: string; passwordHash: string }[];
  communities: CommunityRecord[];
  communityMembers: CommunityMembership[];
  announcements: Announcement[];
  communityPins: CommunityPin[];
  communitySanctions: CommunitySanction[];
  articles: Article[];
  stats: ArticleStats[];
  rules: BadgeRule[];
  grants: Grant[];
  reactions: Reaction[];
  connections: Connection[];
  comments: Comment[];
  reports: Report[];
  media: Media[];
  savedArticleIds: string[];
  likedArticleIds: string[];
  likedCommentIds: string[];
  /** 软删除的作品 id（读取一律 404）。 */
  deletedWorkIds: string[];
  viewed: { articleId: string; date: string }[];
  lastDispatch: { at: string; granted: number } | null;
};

export type CommunityRecommendation = {
  community: Community;
  score: number;
  recentMembers7d: number;
  recentWorks7d: number;
};

export type CommunityMemberRanking = {
  rank: number;
  member: CommunityMember;
  score: number;
  workCount: number;
  likesReceived: number;
  commentCount: number;
};

export type CommunityWorkRanking = {
  rank: number;
  work: WorkSummary;
  score: number;
  commentCount: number;
};

export type ReportTarget = {
  type: 'work' | 'comment';
  workId: string | null;
  workTitle: string | null;
  authorId: string | null;
  body: string | null;
  excerpt: string | null;
};

export type CommunityMember = {
  user: User;
  badgeCount: number;
  lastActiveAt: string;
  role: CommunityRole;
  joinedAt: string;
};

export type PersonDetail = {
  user: User;
  badges: Badge[];
  totalBadges: number;
  connected: boolean;
  alreadyReacted: boolean;
  communityName: string;
};

/** 文章详情：正文 + 作者 + 统计 + 当前用户是否已收藏 / 点赞 */
export type ArticleView = {
  article: Article;
  author: User;
  stats: ArticleStats;
  saved: boolean;
  liked: boolean;
  communityName: string;
};

/** 徽章详情：规则 + 达标快照 + 证据文章 */
export type BadgeDetail = {
  badge: Badge;
  rule: BadgeRule;
  article: { id: string; title: string } | null;
  snapshot: Grant['snapshot'];
  awardedAt: string;
};

/** 我的页面：徽章墙 + 前 20 自我预览（徽章不可隐藏或挑选） */
export type ProfileStats = {
  workCount: number;
  articleCount: number;
  videoCount: number;
  totalUniqueViews: number;
  totalSaves: number;
};

export type MyProfile = {
  user: User;
  preview: Badge[];
  wall: Badge[];
  stats: ProfileStats;
};

/** 会话：是否登录 + 当前用户 + Bearer token */
export type Session = {
  signedIn: boolean;
  user: User | null;
  token?: string;
  /** 当前会话权限（v4.6）；游客为空数组。 */
  permissions: Permission[];
};

/** 动态：关注/互动过的人的文章发布与徽章派发 */
export type ActivityEvent = {
  id: string;
  kind: 'article' | 'badge';
  at: string;
  user: User;
  article?: {
    id: string;
    title: string;
    excerpt: string;
    coverUrl: string | null;
    coverColor: string;
    kind: ContentKind;
    uniqueViews: number;
    savedBy: number;
    likes: number;
  };
  badge?: {
    grantId: string;
    name: string;
    influence: number;
    description: string;
    articleTitle: string | null;
  };
};
