/** MVP mock 数据模型：与未来真实 API 的字段保持一致，后续只替换实现。 */

export type UserId = string;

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
};

export type ContentKind = 'article' | 'video';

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
};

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
  createdAt: string;
};

export type CommentWithAuthor = Comment & {
  author: User;
  /** 回复的回复展示「回复 @昵称」；一级评论为 null。 */
  replyToNickname: string | null;
};

/** 一级评论 + 它的回复（按时间正序）。 */
export type CommentThread = {
  comment: CommentWithAuthor;
  replies: CommentWithAuthor[];
};

export type DbState = {
  currentUserId: UserId;
  /** 是否已登录；false 为游客态（可浏览，写操作需登录）。 */
  signedIn: boolean;
  users: User[];
  community: { id: string; name: string };
  articles: Article[];
  stats: ArticleStats[];
  rules: BadgeRule[];
  grants: Grant[];
  reactions: Reaction[];
  connections: Connection[];
  comments: Comment[];
  savedArticleIds: string[];
  likedArticleIds: string[];
  viewed: { articleId: string; date: string }[];
  lastDispatch: { at: string; granted: number } | null;
};

export type CommunityMember = {
  user: User;
  badgeCount: number;
  lastActiveAt: string;
};

/** 社区代表作：一篇文章 + 作者 + 统计 */
export type CommunityArticle = {
  article: Article;
  author: User;
  stats: ArticleStats;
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

/** 会话：是否登录 + 当前用户 */
export type Session = {
  signedIn: boolean;
  user: User | null;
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
