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
};

export type Article = {
  id: string;
  authorId: UserId;
  communityId: string;
  title: string;
  body: string;
  publishedAt: string;
};

export type ArticleStats = {
  articleId: string;
  views: number;
  uniqueViews: number;
  savedBy: number;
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

export type DbState = {
  currentUserId: UserId;
  users: User[];
  community: { id: string; name: string };
  articles: Article[];
  stats: ArticleStats[];
  rules: BadgeRule[];
  grants: Grant[];
  reactions: Reaction[];
  connections: Connection[];
};

export type ImpressionSummary = {
  user: User;
  previewBadges: Badge[];
  totalBadges: number;
  lastActiveAt: string;
};

export type PersonDetail = {
  user: User;
  badges: Badge[];
  totalBadges: number;
  connected: boolean;
  alreadyReacted: boolean;
  communityName: string;
};
