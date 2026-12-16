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
