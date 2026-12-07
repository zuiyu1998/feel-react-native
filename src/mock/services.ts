import { loadDb, resetDb as resetMockDb, saveDb } from './db';
import { isMutual, topBadges } from './engine';
import type {
  ImpressionSummary,
  PersonDetail,
  ReactionKind,
  User,
} from './types';

const NETWORK_DELAY_MS = 180;

const delay = () =>
  new Promise<void>(resolve => setTimeout(resolve, NETWORK_DELAY_MS));

function totalBadges(grants: { userId: string }[], userId: string): number {
  return grants.filter(grant => grant.userId === userId).length;
}

/** 今日 9 张：同社区里最近活跃的 9 人，排除自己与已跳过的人。 */
export async function fetchTodayImpressions(): Promise<ImpressionSummary[]> {
  const db = await loadDb();
  await delay();

  const viewerId = db.currentUserId;
  const skipped = new Set(
    db.reactions
      .filter(
        reaction =>
          reaction.fromUserId === viewerId && reaction.kind === 'pass',
      )
      .map(reaction => reaction.onUserId),
  );

  return db.users
    .filter(user => user.id !== viewerId && !skipped.has(user.id))
    .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt))
    .slice(0, 9)
    .map(user => ({
      user,
      previewBadges: topBadges(db.grants, db.rules, user.id, 3),
      totalBadges: totalBadges(db.grants, user.id),
      lastActiveAt: user.lastActiveAt,
    }));
}

export async function fetchPersonDetail(userId: string): Promise<PersonDetail> {
  const db = await loadDb();
  await delay();

  const user = db.users.find(item => item.id === userId);
  if (!user) {
    throw new Error('找不到这个玩家');
  }

  const viewerId = db.currentUserId;
  const badges = topBadges(db.grants, db.rules, userId, 20);
  const connected = db.connections.some(
    connection =>
      connection.userIds.includes(viewerId) &&
      connection.userIds.includes(userId),
  );
  const alreadyReacted = db.reactions.some(
    reaction =>
      reaction.fromUserId === viewerId &&
      reaction.onUserId === userId &&
      reaction.kind !== 'pass',
  );

  return {
    user,
    badges,
    totalBadges: totalBadges(db.grants, userId),
    connected,
    alreadyReacted,
    communityName: db.community.name,
  };
}

export async function sendFeedback(
  userId: string,
  kind: ReactionKind,
): Promise<{ connected: boolean }> {
  const db = await loadDb();
  await delay();

  const viewerId = db.currentUserId;
  db.reactions = db.reactions.filter(
    reaction =>
      !(reaction.fromUserId === viewerId && reaction.onUserId === userId),
  );
  db.reactions.push({
    fromUserId: viewerId,
    onUserId: userId,
    kind,
    createdAt: new Date().toISOString(),
  });

  let connected = false;
  if (kind !== 'pass' && isMutual(db.reactions, viewerId, userId)) {
    const exists = db.connections.some(
      connection =>
        connection.userIds.includes(viewerId) &&
        connection.userIds.includes(userId),
    );
    if (!exists) {
      db.connections.push({
        id: `c-${viewerId}-${userId}`,
        userIds: [viewerId, userId],
        createdAt: new Date().toISOString(),
      });
    }
    connected = true;
  }

  await saveDb();
  return { connected };
}

export async function fetchConnections(): Promise<User[]> {
  const db = await loadDb();
  await delay();

  const viewerId = db.currentUserId;
  const connectedIds = db.connections
    .filter(connection => connection.userIds.includes(viewerId))
    .map(connection => connection.userIds.find(id => id !== viewerId))
    .filter((id): id is string => Boolean(id));

  return db.users.filter(user => connectedIds.includes(user.id));
}

export async function resetMockData(): Promise<void> {
  await resetMockDb();
}
