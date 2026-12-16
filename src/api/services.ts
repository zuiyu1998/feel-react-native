import * as mock from '../mock/services';
import * as remote from './remote';
import { useSettingsStore } from '../state/settingsStore';

/**
 * 服务门面：按设置里的 backendMode 在「本地 mock」与「真实后端 HTTP」之间切换。
 * 页面/ hooks 只依赖这里，不直接依赖 mock 或 http 实现。
 */

export const MAX_COMMENT_LENGTH = mock.MAX_COMMENT_LENGTH;
export const AVATAR_COLORS = mock.AVATAR_COLORS;
export type { ListQuery, MyWorksStatus } from '../mock/services';

const impl = () =>
  useSettingsStore.getState().backendMode === 'http' ? remote : mock;

export function fetchCommunityMembers() {
  return impl().fetchCommunityMembers();
}

export function fetchCommunityArticles(
  query?: Parameters<typeof mock.fetchCommunityArticles>[0],
) {
  return impl().fetchCommunityArticles(query);
}

export function fetchPersonDetail(userId: string) {
  return impl().fetchPersonDetail(userId);
}

export function sendFeedback(
  userId: string,
  kind: Parameters<typeof mock.sendFeedback>[1],
) {
  return impl().sendFeedback(userId, kind);
}

export function resetMockData() {
  return impl().resetMockData();
}

export function fetchArticle(articleId: string) {
  return impl().fetchArticle(articleId);
}

export function createWork(input: Parameters<typeof mock.createWork>[0]) {
  return impl().createWork(input);
}

export function updateWork(
  articleId: string,
  patch: Parameters<typeof mock.updateWork>[1],
) {
  return impl().updateWork(articleId, patch);
}

export function publishWork(articleId: string) {
  return impl().publishWork(articleId);
}

export function unpublishWork(articleId: string) {
  return impl().unpublishWork(articleId);
}

export function deleteWork(articleId: string) {
  return impl().deleteWork(articleId);
}

export function recordArticleView(articleId: string) {
  return impl().recordArticleView(articleId);
}

export function toggleArticleSave(articleId: string) {
  return impl().toggleArticleSave(articleId);
}

export function toggleArticleLike(articleId: string) {
  return impl().toggleArticleLike(articleId);
}

export function fetchMyWorks(
  options?: Parameters<typeof mock.fetchMyWorks>[0],
) {
  return impl().fetchMyWorks(options);
}

export function fetchQuestionAnswers(
  questionId: string,
  query?: Parameters<typeof mock.fetchQuestionAnswers>[1],
) {
  return impl().fetchQuestionAnswers(questionId, query);
}

export function fetchMyBadges() {
  return impl().fetchMyBadges();
}

export function fetchBadgeDetail(grantId: string) {
  return impl().fetchBadgeDetail(grantId);
}

export function fetchMyProfile() {
  return impl().fetchMyProfile();
}

export function fetchArticleComments(
  articleId: string,
  query?: Parameters<typeof mock.fetchArticleComments>[1],
) {
  return impl().fetchArticleComments(articleId, query);
}

export function addComment(
  articleId: string,
  body: string,
  parentId?: string | null,
) {
  return impl().addComment(articleId, body, parentId);
}

export function deleteComment(commentId: string) {
  return impl().deleteComment(commentId);
}

export function updateComment(commentId: string, body: string) {
  return impl().updateComment(commentId, body);
}

export function toggleCommentLike(commentId: string) {
  return impl().toggleCommentLike(commentId);
}

export function reportComment(commentId: string, reason: string) {
  return impl().reportComment(commentId, reason);
}

export function reportWork(articleId: string, reason: string) {
  return impl().reportWork(articleId, reason);
}

export function listModerationReports(
  options?: Parameters<typeof mock.listModerationReports>[0],
) {
  return impl().listModerationReports(options);
}

export function resolveReport(
  reportId: string,
  decision: Parameters<typeof mock.resolveReport>[1],
  note?: string | null,
) {
  return impl().resolveReport(reportId, decision, note);
}

export function listModerationUsers(
  options?: Parameters<typeof mock.listModerationUsers>[0],
) {
  return impl().listModerationUsers(options);
}

export function setUserRole(
  userId: string,
  role: Parameters<typeof mock.setUserRole>[1],
) {
  return impl().setUserRole(userId, role);
}

export function uploadMedia(input: Parameters<typeof mock.uploadMedia>[0]) {
  return impl().uploadMedia(input);
}

export function fetchMedia(mediaId: string) {
  return impl().fetchMedia(mediaId);
}

export function importWork(input: Parameters<typeof mock.importWork>[0]) {
  return impl().importWork(input);
}

export function fetchRecommendedArticles() {
  return impl().fetchRecommendedArticles();
}

export function fetchActivityFeed(
  query?: Parameters<typeof mock.fetchActivityFeed>[0],
) {
  return impl().fetchActivityFeed(query);
}

export function fetchSession() {
  return impl().fetchSession();
}

export function login(input: Parameters<typeof mock.login>[0]) {
  return impl().login(input);
}

export function register(input: Parameters<typeof mock.register>[0]) {
  return impl().register(input);
}

export function resetPassword(input: Parameters<typeof mock.resetPassword>[0]) {
  return impl().resetPassword(input);
}

export function changePassword(
  input: Parameters<typeof mock.changePassword>[0],
) {
  return impl().changePassword(input);
}

export function refreshSession() {
  return impl().refreshSession();
}

export function logout() {
  return impl().logout();
}

export function deleteAccount() {
  return impl().deleteAccount();
}

export function updateProfile(input: Parameters<typeof mock.updateProfile>[0]) {
  return impl().updateProfile(input);
}

export function switchUser(userId: string) {
  return impl().switchUser(userId);
}

export function simulateReads(articleId: string, count: number) {
  return impl().simulateReads(articleId, count);
}

export function advanceDay() {
  return impl().advanceDay();
}

export function fetchCommunities(
  query?: Parameters<typeof mock.fetchCommunities>[0],
) {
  return impl().fetchCommunities(query);
}

export function createCommunity(
  input: Parameters<typeof mock.createCommunity>[0],
) {
  return impl().createCommunity(input);
}

export function fetchCommunity(communityId: string) {
  return impl().fetchCommunity(communityId);
}

export function updateCommunity(
  communityId: string,
  patch: Parameters<typeof mock.updateCommunity>[1],
) {
  return impl().updateCommunity(communityId, patch);
}

export function fetchMyCommunities() {
  return impl().fetchMyCommunities();
}

export function fetchCommunityMembersOf(
  communityId: string,
  options?: Parameters<typeof mock.fetchCommunityMembersOf>[1],
) {
  return impl().fetchCommunityMembersOf(communityId, options);
}

export function joinCommunity(communityId: string) {
  return impl().joinCommunity(communityId);
}

export function leaveCommunity(communityId: string) {
  return impl().leaveCommunity(communityId);
}

export function updateCommunityMemberRole(
  communityId: string,
  userId: string,
  role: Parameters<typeof mock.updateCommunityMemberRole>[2],
) {
  return impl().updateCommunityMemberRole(communityId, userId, role);
}

export function removeCommunityMember(communityId: string, userId: string) {
  return impl().removeCommunityMember(communityId, userId);
}

export function transferCommunityOwner(communityId: string, userId: string) {
  return impl().transferCommunityOwner(communityId, userId);
}

export function muteCommunityMember(
  communityId: string,
  userId: string,
  durationSeconds: number,
  reason?: string,
) {
  return impl().muteCommunityMember(
    communityId,
    userId,
    durationSeconds,
    reason,
  );
}

export function unmuteCommunityMember(communityId: string, userId: string) {
  return impl().unmuteCommunityMember(communityId, userId);
}

export function banCommunityMember(
  communityId: string,
  userId: string,
  reason?: string,
) {
  return impl().banCommunityMember(communityId, userId, reason);
}

export function unbanCommunityMember(communityId: string, userId: string) {
  return impl().unbanCommunityMember(communityId, userId);
}

export function fetchAnnouncements(
  communityId: string,
  query?: Parameters<typeof mock.fetchAnnouncements>[1],
) {
  return impl().fetchAnnouncements(communityId, query);
}

export function createAnnouncement(
  communityId: string,
  input: Parameters<typeof mock.createAnnouncement>[1],
) {
  return impl().createAnnouncement(communityId, input);
}

export function updateAnnouncement(
  communityId: string,
  announcementId: string,
  patch: Parameters<typeof mock.updateAnnouncement>[2],
) {
  return impl().updateAnnouncement(communityId, announcementId, patch);
}

export function deleteAnnouncement(
  communityId: string,
  announcementId: string,
) {
  return impl().deleteAnnouncement(communityId, announcementId);
}

export function pinCommunityWork(
  communityId: string,
  input: Parameters<typeof mock.pinCommunityWork>[1],
) {
  return impl().pinCommunityWork(communityId, input);
}

export function unpinCommunityWork(
  communityId: string,
  workId: string,
  kind: Parameters<typeof mock.unpinCommunityWork>[2],
) {
  return impl().unpinCommunityWork(communityId, workId, kind);
}

export function fetchCommunityWorks(
  communityId: string,
  options?: Parameters<typeof mock.fetchCommunityWorks>[1],
) {
  return impl().fetchCommunityWorks(communityId, options);
}

export function fetchRecommendedCommunityWorks(
  communityId: string,
  limit?: number,
) {
  return impl().fetchRecommendedCommunityWorks(communityId, limit);
}

export function fetchCommunityStats(communityId: string) {
  return impl().fetchCommunityStats(communityId);
}

export function fetchDiscoverCommunities(limit?: number) {
  return impl().fetchDiscoverCommunities(limit);
}

export function fetchCommunityMemberLeaderboard(
  communityId: string,
  options?: Parameters<typeof mock.fetchCommunityMemberLeaderboard>[1],
) {
  return impl().fetchCommunityMemberLeaderboard(communityId, options);
}

export function fetchCommunityWorkLeaderboard(
  communityId: string,
  options?: Parameters<typeof mock.fetchCommunityWorkLeaderboard>[1],
) {
  return impl().fetchCommunityWorkLeaderboard(communityId, options);
}

export function archiveCommunity(communityId: string) {
  return impl().archiveCommunity(communityId);
}

export function unarchiveCommunity(communityId: string) {
  return impl().unarchiveCommunity(communityId);
}

export function fetchCommunityBans(
  communityId: string,
  query?: Parameters<typeof mock.fetchCommunityBans>[1],
) {
  return impl().fetchCommunityBans(communityId, query);
}
