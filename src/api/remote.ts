import { apiRequest, getApiBaseUrl, setAuthToken } from './http';
import type { ListQuery, MyWorksStatus } from '../mock/services';
import type {
  ActivityEvent,
  Article,
  ArticleView,
  Badge,
  BadgeDetail,
  CommentThread,
  CommentWithAuthor,
  Announcement,
  Community,
  CommunityMember,
  CommunityMemberRanking,
  CommunityPin,
  CommunityRecommendation,
  CommunityRole,
  CommunitySanction,
  CommunityStats,
  CommunityWorkRanking,
  ContentKind,
  Media,
  MyProfile,
  PersonDetail,
  ReactionKind,
  Report,
  Session,
  User,
  UserRole,
  MyCommunity,
  WorkListItem,
  WorkSummary,
} from '../mock/types';

/**
 * 真实后端实现（契约 v5.2.0）：函数签名与 src/mock/services.ts 一致，
 * 每个函数对应 docs/contracts/openapi.yaml 的一个操作。
 */

function fallbackAuthor(authorId: string, communityId: string): User {
  const now = new Date().toISOString();
  return {
    id: authorId,
    nickname: '未知作者',
    initial: '?',
    avatarColor: '#9e9e9e',
    communityId,
    lastActiveAt: now,
    commentCount: 0,
    repliesReceived: 0,
    nicknameChangedAt: null,
    role: 'member',
  };
}

/** 契约列表返回 WorkSummary（只有 authorId）；补查作者得到 UI 需要的 WorkListItem。 */
async function enrichWorkList(items: WorkSummary[]): Promise<WorkListItem[]> {
  const authorIds = Array.from(new Set(items.map(item => item.authorId)));
  const authors = new Map<string, User>();
  await Promise.all(
    authorIds.map(async authorId => {
      try {
        const detail = await apiRequest<PersonDetail>(
          `/users/${encodeURIComponent(authorId)}`,
        );
        authors.set(authorId, detail.user);
      } catch {
        // 作者查询失败时使用兜底资料，避免整个列表渲染失败
      }
    }),
  );
  return items.map(item => ({
    ...item,
    author:
      authors.get(item.authorId) ??
      fallbackAuthor(item.authorId, item.communityId),
  }));
}

async function saveTokenFromSession(session: Session): Promise<Session> {
  if (session?.token) {
    await setAuthToken(session.token);
  }
  return session;
}

export async function fetchCommunityMembers(): Promise<CommunityMember[]> {
  return apiRequest<CommunityMember[]>('/community/members');
}

export async function fetchCommunityArticles(
  query: ListQuery = {},
): Promise<WorkListItem[]> {
  return apiRequest<WorkListItem[]>(
    '/community/works',
    {},
    {
      limit: query.limit,
      cursor: query.cursor,
    },
  );
}

export async function fetchPersonDetail(userId: string): Promise<PersonDetail> {
  return apiRequest<PersonDetail>(`/users/${encodeURIComponent(userId)}`);
}

export async function sendFeedback(
  userId: string,
  kind: ReactionKind,
): Promise<{ connected: boolean }> {
  return apiRequest<{ connected: boolean }>(
    `/users/${encodeURIComponent(userId)}/reactions`,
    { method: 'POST', body: { kind } },
  );
}

export async function resetMockData(): Promise<void> {
  await apiRequest<void>('/dev/reset', { method: 'POST' });
}

export async function fetchArticle(articleId: string): Promise<ArticleView> {
  return apiRequest<ArticleView>(`/works/${encodeURIComponent(articleId)}`);
}

export async function createWork(input: {
  title: string;
  body: string;
  kind: Article['kind'];
  coverColor: string;
  coverUrl?: string | null;
  durationSeconds?: number | null;
  questionId?: string | null;
  communityId?: string | null;
}): Promise<Article> {
  return apiRequest<Article>('/works', {
    method: 'POST',
    body: {
      title: input.title,
      body: input.body,
      kind: input.kind,
      coverColor: input.coverColor,
      coverUrl: input.coverUrl ?? null,
      durationSeconds: input.durationSeconds ?? null,
      questionId: input.questionId ?? null,
      communityId: input.communityId ?? null,
    },
  });
}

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
  return apiRequest<Article>(`/works/${encodeURIComponent(articleId)}`, {
    method: 'PATCH',
    body: patch,
  });
}

export async function publishWork(articleId: string): Promise<Article> {
  return apiRequest<Article>(
    `/works/${encodeURIComponent(articleId)}/publish`,
    { method: 'POST' },
  );
}

export async function unpublishWork(articleId: string): Promise<Article> {
  return apiRequest<Article>(
    `/works/${encodeURIComponent(articleId)}/unpublish`,
    { method: 'POST' },
  );
}

export async function deleteWork(articleId: string): Promise<void> {
  await apiRequest<void>(`/works/${encodeURIComponent(articleId)}`, {
    method: 'DELETE',
  });
}

export async function recordArticleView(
  articleId: string,
): Promise<{ counted: boolean }> {
  return apiRequest<{ counted: boolean }>(
    `/works/${encodeURIComponent(articleId)}/views`,
    { method: 'POST' },
  );
}

export async function toggleArticleSave(
  articleId: string,
): Promise<{ saved: boolean }> {
  return apiRequest<{ saved: boolean }>(
    `/works/${encodeURIComponent(articleId)}/save`,
    { method: 'PUT' },
  );
}

export async function toggleArticleLike(
  articleId: string,
): Promise<{ liked: boolean }> {
  return apiRequest<{ liked: boolean }>(
    `/works/${encodeURIComponent(articleId)}/like`,
    { method: 'PUT' },
  );
}

export async function fetchMyWorks(
  options: ListQuery & { status?: MyWorksStatus } = {},
): Promise<WorkListItem[]> {
  return apiRequest<WorkListItem[]>(
    '/me/works',
    {},
    {
      status: options.status,
      limit: options.limit,
      cursor: options.cursor,
    },
  );
}

export async function fetchQuestionAnswers(
  questionId: string,
  query: ListQuery = {},
): Promise<WorkListItem[]> {
  const items = await apiRequest<WorkSummary[]>(
    `/works/${encodeURIComponent(questionId)}/answers`,
    {},
    { limit: query.limit, cursor: query.cursor },
  );
  return enrichWorkList(items);
}

export async function fetchMyBadges(): Promise<Badge[]> {
  return apiRequest<Badge[]>('/me/badges');
}

export async function fetchBadgeDetail(grantId: string): Promise<BadgeDetail> {
  return apiRequest<BadgeDetail>(`/badges/${encodeURIComponent(grantId)}`);
}

export async function fetchMyProfile(): Promise<MyProfile> {
  return apiRequest<MyProfile>('/me');
}

export async function fetchArticleComments(
  articleId: string,
  query: ListQuery = {},
): Promise<CommentThread[]> {
  return apiRequest<CommentThread[]>(
    `/works/${encodeURIComponent(articleId)}/comments`,
    {},
    { limit: query.limit, cursor: query.cursor },
  );
}

export async function addComment(
  articleId: string,
  body: string,
  parentId?: string | null,
): Promise<CommentWithAuthor> {
  return apiRequest<CommentWithAuthor>(
    `/works/${encodeURIComponent(articleId)}/comments`,
    { method: 'POST', body: { body, parentId: parentId ?? null } },
  );
}

export async function deleteComment(
  commentId: string,
): Promise<{ deleted: boolean }> {
  await apiRequest<void>(`/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  });
  return { deleted: true };
}

export async function updateComment(
  commentId: string,
  body: string,
): Promise<CommentWithAuthor> {
  return apiRequest<CommentWithAuthor>(
    `/comments/${encodeURIComponent(commentId)}`,
    { method: 'PATCH', body: { body } },
  );
}

export async function toggleCommentLike(
  commentId: string,
): Promise<{ liked: boolean }> {
  return apiRequest<{ liked: boolean }>(
    `/comments/${encodeURIComponent(commentId)}/like`,
    { method: 'PUT' },
  );
}

export async function reportComment(
  commentId: string,
  reason: string,
): Promise<Report> {
  return apiRequest<Report>(
    `/comments/${encodeURIComponent(commentId)}/reports`,
    { method: 'POST', body: { reason } },
  );
}

export async function reportWork(
  articleId: string,
  reason: string,
): Promise<Report> {
  return apiRequest<Report>(`/works/${encodeURIComponent(articleId)}/reports`, {
    method: 'POST',
    body: { reason },
  });
}

export async function listModerationReports(
  options: ListQuery & {
    status?: Report['status'];
    communityId?: string;
  } = {},
): Promise<Report[]> {
  return apiRequest<Report[]>(
    '/moderation/reports',
    {},
    {
      status: options.status,
      limit: options.limit,
      cursor: options.cursor,
      communityId: options.communityId,
    },
  );
}

export async function resolveReport(
  reportId: string,
  decision: 'dismiss' | 'delete_comment' | 'delete_work',
  note?: string | null,
): Promise<Report> {
  return apiRequest<Report>(
    `/moderation/reports/${encodeURIComponent(reportId)}/resolve`,
    { method: 'POST', body: { decision, note: note ?? null } },
  );
}

export async function listModerationUsers(
  options: ListQuery & { role?: UserRole } = {},
): Promise<User[]> {
  return apiRequest<User[]>(
    '/moderation/users',
    {},
    {
      role: options.role,
      limit: options.limit,
      cursor: options.cursor,
    },
  );
}

export async function setUserRole(
  userId: string,
  role: UserRole,
): Promise<User> {
  return apiRequest<User>(
    `/moderation/users/${encodeURIComponent(userId)}/role`,
    { method: 'PATCH', body: { role } },
  );
}

export async function uploadMedia(input: {
  mime: string;
  size: number;
  dataUrl?: string;
  uri?: string;
  name?: string;
}): Promise<Media> {
  if (!input.uri) {
    throw new Error('真实后端上传需要提供图片 URI');
  }
  const form = new FormData();
  form.append('file', {
    uri: input.uri,
    name: input.name ?? 'upload',
    type: input.mime,
  } as unknown as Blob);
  return apiRequest<Media>('/media', { method: 'POST', formData: form });
}

export async function fetchMedia(mediaId: string): Promise<Media> {
  // 契约 GET /media/{id} 返回二进制图片；这里只解析出可访问地址（供 <Image> 使用）。
  return {
    id: mediaId,
    url: `${getApiBaseUrl()}/media/${encodeURIComponent(mediaId)}`,
    mime: 'image/jpeg',
    size: 0,
  };
}

export async function importWork(input: {
  format: 'markdown' | 'text';
  content: string;
  coverColor?: string;
  uri?: string;
  name?: string;
  coverUri?: string;
}): Promise<Article> {
  if (!input.uri) {
    throw new Error('真实后端导入需要提供文件 URI');
  }
  const form = new FormData();
  form.append('file', {
    uri: input.uri,
    name:
      input.name ?? (input.format === 'markdown' ? 'draft.md' : 'draft.txt'),
    type: input.format === 'markdown' ? 'text/markdown' : 'text/plain',
  } as unknown as Blob);
  if (input.coverUri) {
    form.append('cover', {
      uri: input.coverUri,
      name: 'cover',
      type: 'image/jpeg',
    } as unknown as Blob);
  }
  if (input.coverColor) {
    form.append('coverColor', input.coverColor);
  }
  return apiRequest<Article>('/works/import', {
    method: 'POST',
    formData: form,
  });
}

export async function fetchRecommendedArticles(): Promise<WorkListItem[]> {
  const items = await apiRequest<WorkSummary[]>('/community/works/recommended');
  return enrichWorkList(items);
}

export async function fetchActivityFeed(
  query: ListQuery & { communityId?: string } = {},
): Promise<ActivityEvent[]> {
  return apiRequest<ActivityEvent[]>(
    '/activity',
    {},
    {
      limit: query.limit,
      cursor: query.cursor,
      communityId: query.communityId,
    },
  );
}

export async function fetchSession(): Promise<Session> {
  const session = await apiRequest<Session>('/session');
  if (!session.signedIn) {
    await setAuthToken(null);
  }
  return session;
}

export async function login(input: {
  phone: string;
  password: string;
}): Promise<Session> {
  const session = await apiRequest<Session>('/auth/login', {
    method: 'POST',
    body: input,
    auth: false,
  });
  return saveTokenFromSession(session);
}

export async function register(input: {
  phone: string;
  nickname: string;
  password: string;
}): Promise<Session> {
  const session = await apiRequest<Session>('/auth/register', {
    method: 'POST',
    body: input,
    auth: false,
  });
  return saveTokenFromSession(session);
}

export async function resetPassword(input: {
  phone: string;
  code: string;
  newPassword: string;
}): Promise<void> {
  await apiRequest<void>('/auth/password/reset', {
    method: 'POST',
    body: input,
    auth: false,
  });
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiRequest<void>('/me/password', {
    method: 'PATCH',
    body: input,
  });
}

export async function refreshSession(): Promise<Session> {
  const session = await apiRequest<Session>('/auth/refresh', {
    method: 'POST',
  });
  return saveTokenFromSession(session);
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>('/auth/logout', { method: 'POST' });
  } finally {
    await setAuthToken(null);
  }
}

export async function deleteAccount(): Promise<void> {
  try {
    await apiRequest<void>('/me', { method: 'DELETE' });
  } finally {
    await setAuthToken(null);
  }
}

export async function updateProfile(input: {
  nickname: string;
  avatarColor: string;
}): Promise<User> {
  return apiRequest<User>('/me', { method: 'PATCH', body: input });
}

export async function switchUser(userId: string): Promise<Session> {
  const session = await apiRequest<Session>('/dev/switch-user', {
    method: 'POST',
    body: { userId },
  });
  return saveTokenFromSession(session);
}

export async function simulateReads(
  articleId: string,
  count: number,
): Promise<{ uniqueViews: number }> {
  return apiRequest<{ uniqueViews: number }>('/dev/simulate-reads', {
    method: 'POST',
    body: { articleId, count },
  });
}

export async function advanceDay(): Promise<{ granted: number }> {
  return apiRequest<{ granted: number }>('/dev/advance-day', {
    method: 'POST',
  });
}

// ── 社区（v5.0–v5.2） ─────────────────────────────────

export async function fetchCommunities(
  query: ListQuery & { q?: string } = {},
): Promise<Community[]> {
  return apiRequest<Community[]>(
    '/communities',
    {},
    { q: query.q, limit: query.limit, cursor: query.cursor },
  );
}

export async function createCommunity(input: {
  name: string;
  description?: string;
  avatarColor?: string;
  rules?: string;
}): Promise<Community> {
  return apiRequest<Community>('/communities', {
    method: 'POST',
    body: input,
  });
}

export async function fetchCommunity(communityId: string): Promise<Community> {
  return apiRequest<Community>(
    `/communities/${encodeURIComponent(communityId)}`,
  );
}

export async function updateCommunity(
  communityId: string,
  patch: {
    name?: string;
    description?: string;
    avatarColor?: string;
    rules?: string;
  },
): Promise<Community> {
  return apiRequest<Community>(
    `/communities/${encodeURIComponent(communityId)}`,
    { method: 'PATCH', body: patch },
  );
}

export async function fetchMyCommunities(): Promise<MyCommunity[]> {
  return apiRequest<MyCommunity[]>('/me/communities');
}

export async function fetchCommunityMembersOf(
  communityId: string,
  options: ListQuery & { role?: CommunityRole; q?: string } = {},
): Promise<CommunityMember[]> {
  return apiRequest<CommunityMember[]>(
    `/communities/${encodeURIComponent(communityId)}/members`,
    {},
    {
      role: options.role,
      q: options.q,
      limit: options.limit,
      cursor: options.cursor,
    },
  );
}

export async function joinCommunity(communityId: string): Promise<{
  communityId: string;
  role: CommunityRole;
  joinedAt: string;
}> {
  return apiRequest(`/communities/${encodeURIComponent(communityId)}/join`, {
    method: 'POST',
  });
}

export async function leaveCommunity(communityId: string): Promise<void> {
  await apiRequest<void>(
    `/communities/${encodeURIComponent(communityId)}/join`,
    { method: 'DELETE' },
  );
}

export async function updateCommunityMemberRole(
  communityId: string,
  userId: string,
  role: 'member' | 'moderator' | 'admin',
): Promise<CommunityMember> {
  return apiRequest<CommunityMember>(
    `/communities/${encodeURIComponent(
      communityId,
    )}/members/${encodeURIComponent(userId)}/role`,
    { method: 'PATCH', body: { role } },
  );
}

export async function removeCommunityMember(
  communityId: string,
  userId: string,
): Promise<void> {
  await apiRequest<void>(
    `/communities/${encodeURIComponent(
      communityId,
    )}/members/${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
  );
}

export async function transferCommunityOwner(
  communityId: string,
  userId: string,
): Promise<CommunityMember> {
  return apiRequest<CommunityMember>(
    `/communities/${encodeURIComponent(communityId)}/owner`,
    { method: 'PUT', body: { userId } },
  );
}

export async function muteCommunityMember(
  communityId: string,
  userId: string,
  durationSeconds: number,
  reason?: string,
): Promise<CommunitySanction> {
  return apiRequest<CommunitySanction>(
    `/communities/${encodeURIComponent(
      communityId,
    )}/members/${encodeURIComponent(userId)}/mute`,
    { method: 'POST', body: { durationSeconds, reason } },
  );
}

export async function unmuteCommunityMember(
  communityId: string,
  userId: string,
): Promise<void> {
  await apiRequest<void>(
    `/communities/${encodeURIComponent(
      communityId,
    )}/members/${encodeURIComponent(userId)}/mute`,
    { method: 'DELETE' },
  );
}

export async function banCommunityMember(
  communityId: string,
  userId: string,
  reason?: string,
): Promise<CommunitySanction> {
  return apiRequest<CommunitySanction>(
    `/communities/${encodeURIComponent(communityId)}/bans`,
    { method: 'POST', body: { userId, reason } },
  );
}

export async function unbanCommunityMember(
  communityId: string,
  userId: string,
): Promise<void> {
  await apiRequest<void>(
    `/communities/${encodeURIComponent(communityId)}/bans/${encodeURIComponent(
      userId,
    )}`,
    { method: 'DELETE' },
  );
}

export async function fetchAnnouncements(
  communityId: string,
  query: ListQuery = {},
): Promise<Announcement[]> {
  return apiRequest<Announcement[]>(
    `/communities/${encodeURIComponent(communityId)}/announcements`,
    {},
    { limit: query.limit, cursor: query.cursor },
  );
}

export async function createAnnouncement(
  communityId: string,
  input: { title: string; body?: string; pinned?: boolean },
): Promise<Announcement> {
  return apiRequest<Announcement>(
    `/communities/${encodeURIComponent(communityId)}/announcements`,
    { method: 'POST', body: input },
  );
}

export async function updateAnnouncement(
  communityId: string,
  announcementId: string,
  patch: { title?: string; body?: string; pinned?: boolean },
): Promise<Announcement> {
  return apiRequest<Announcement>(
    `/communities/${encodeURIComponent(
      communityId,
    )}/announcements/${encodeURIComponent(announcementId)}`,
    { method: 'PATCH', body: patch },
  );
}

export async function deleteAnnouncement(
  communityId: string,
  announcementId: string,
): Promise<void> {
  await apiRequest<void>(
    `/communities/${encodeURIComponent(
      communityId,
    )}/announcements/${encodeURIComponent(announcementId)}`,
    { method: 'DELETE' },
  );
}

export async function pinCommunityWork(
  communityId: string,
  input: { workId: string; kind: 'pin' | 'feature' },
): Promise<CommunityPin> {
  return apiRequest<CommunityPin>(
    `/communities/${encodeURIComponent(communityId)}/pins`,
    { method: 'POST', body: input },
  );
}

export async function unpinCommunityWork(
  communityId: string,
  workId: string,
  kind: 'pin' | 'feature',
): Promise<void> {
  await apiRequest<void>(
    `/communities/${encodeURIComponent(communityId)}/pins/${encodeURIComponent(
      workId,
    )}`,
    { method: 'DELETE' },
    { kind },
  );
}

export async function fetchCommunityWorks(
  communityId: string,
  options: ListQuery & {
    kind?: ContentKind;
    feed?: 'latest' | 'pinned' | 'featured';
    q?: string;
  } = {},
): Promise<WorkListItem[]> {
  const items = await apiRequest<WorkSummary[]>(
    `/communities/${encodeURIComponent(communityId)}/works`,
    {},
    {
      kind: options.kind,
      feed: options.feed,
      q: options.q,
      limit: options.limit,
      cursor: options.cursor,
    },
  );
  return enrichWorkList(items);
}

export async function fetchRecommendedCommunityWorks(
  communityId: string,
  limit = 20,
): Promise<WorkListItem[]> {
  const items = await apiRequest<WorkSummary[]>(
    `/communities/${encodeURIComponent(communityId)}/works/recommended`,
    {},
    { limit },
  );
  return enrichWorkList(items);
}

export async function fetchCommunityStats(
  communityId: string,
): Promise<CommunityStats> {
  return apiRequest<CommunityStats>(
    `/communities/${encodeURIComponent(communityId)}/stats`,
  );
}

// ── 社区发现/排行/归档/处分（v5.3–v5.5） ────────────────

export async function fetchDiscoverCommunities(
  limit = 10,
): Promise<CommunityRecommendation[]> {
  return apiRequest<CommunityRecommendation[]>(
    '/discover/communities',
    {},
    {
      limit,
    },
  );
}

export async function fetchCommunityMemberLeaderboard(
  communityId: string,
  options: { window?: 'all' | '7d' | '30d'; limit?: number } = {},
): Promise<CommunityMemberRanking[]> {
  return apiRequest<CommunityMemberRanking[]>(
    `/communities/${encodeURIComponent(communityId)}/leaderboard/members`,
    {},
    { window: options.window, limit: options.limit },
  );
}

export async function fetchCommunityWorkLeaderboard(
  communityId: string,
  options: { window?: 'all' | '7d' | '30d'; limit?: number } = {},
): Promise<CommunityWorkRanking[]> {
  return apiRequest<CommunityWorkRanking[]>(
    `/communities/${encodeURIComponent(communityId)}/leaderboard/works`,
    {},
    { window: options.window, limit: options.limit },
  );
}

export async function archiveCommunity(
  communityId: string,
): Promise<Community> {
  return apiRequest<Community>(
    `/communities/${encodeURIComponent(communityId)}/archive`,
    { method: 'POST' },
  );
}

export async function unarchiveCommunity(
  communityId: string,
): Promise<Community> {
  return apiRequest<Community>(
    `/communities/${encodeURIComponent(communityId)}/unarchive`,
    { method: 'POST' },
  );
}

export async function fetchCommunityBans(
  communityId: string,
  query: ListQuery = {},
): Promise<CommunitySanction[]> {
  return apiRequest<CommunitySanction[]>(
    `/communities/${encodeURIComponent(communityId)}/bans`,
    {},
    { limit: query.limit, cursor: query.cursor },
  );
}
