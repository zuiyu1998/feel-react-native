import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  useAnnouncements,
  useArchiveCommunity,
  useCommunity,
  useCommunityBans,
  useCommunityMembersOf,
  useCommunityWorks,
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useMuteCommunityMember,
  usePinCommunityWork,
  useRemoveCommunityMember,
  useTransferCommunityOwner,
  useUnarchiveCommunity,
  useUnbanCommunityMember,
  useUnmuteCommunityMember,
  useUnpinCommunityWork,
  useUpdateCommunity,
  useUpdateCommunityMemberRole,
  useBanCommunityMember,
} from '../api/communities';
import { AVATAR_COLORS } from '../api/services';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { CommunityMember } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';
import { kindLabel, roleLabel } from './CommunityView';

export function CommunityManageScreen({
  route,
  navigation,
}: RootStackScreenProps<'CommunityManage'>) {
  const theme = useAppTheme();
  const { communityId } = route.params;
  const session = useSession();
  const communityQuery = useCommunity(communityId);
  const announcementsQuery = useAnnouncements(communityId);
  const bansQuery = useCommunityBans(communityId, { limit: 50 });
  const membersQuery = useCommunityMembersOf(communityId, { limit: 50 });
  const worksQuery = useCommunityWorks(communityId, { limit: 50 });
  const pinnedQuery = useCommunityWorks(communityId, {
    feed: 'pinned',
    limit: 50,
  });
  const featuredQuery = useCommunityWorks(communityId, {
    feed: 'featured',
    limit: 50,
  });

  const updateCommunity = useUpdateCommunity();
  const createAnnouncement = useCreateAnnouncement();
  const deleteAnnouncement = useDeleteAnnouncement();
  const pinWork = usePinCommunityWork();
  const unpinWork = useUnpinCommunityWork();
  const updateRole = useUpdateCommunityMemberRole();
  const removeMember = useRemoveCommunityMember();
  const muteMember = useMuteCommunityMember();
  const unmuteMember = useUnmuteCommunityMember();
  const banMember = useBanCommunityMember();
  const unbanMember = useUnbanCommunityMember();
  const transferOwner = useTransferCommunityOwner();
  const archive = useArchiveCommunity();
  const unarchive = useUnarchiveCommunity();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [initialized, setInitialized] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const community = communityQuery.data;
  useEffect(() => {
    if (community && !initialized) {
      setName(community.name);
      setDescription(community.description);
      setRules(community.rules);
      setAvatarColor(community.avatarColor);
      setInitialized(true);
    }
  }, [community, initialized]);

  if (session.isPending || communityQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在加载社区管理…" />
      </Screen>
    );
  }

  if (!session.data?.signedIn) {
    return (
      <Screen>
        <StateView
          actionLabel="去登录"
          description="登录后才能管理社区。"
          icon="people-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  if (communityQuery.isError || !community) {
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          onAction={() => communityQuery.refetch()}
          title="社区加载失败"
        />
      </Screen>
    );
  }

  const user = session.data.user;
  const isOperator = user?.role === 'operator';
  const myRole = community.myRole;
  const canManage = isOperator || myRole === 'owner' || myRole === 'admin';
  const canModerate =
    canManage || myRole === 'moderator' || user?.role === 'moderator';

  if (!canManage && !canModerate) {
    return (
      <Screen>
        <StateView
          description="只有社区 owner / 管理员 / 版主或平台运营可以进入管理。"
          icon="lock-closed-outline"
          title="没有管理权限"
        />
      </Screen>
    );
  }

  const actorIsOwnerOrOperator = isOperator || myRole === 'owner';
  const actorIsAdminOnly = !actorIsOwnerOrOperator && myRole === 'admin';
  const members = membersQuery.data ?? [];
  const announcements = announcementsQuery.data ?? [];
  const works = worksQuery.data ?? [];
  const pinnedIds = new Set((pinnedQuery.data ?? []).map(item => item.id));
  const featuredIds = new Set((featuredQuery.data ?? []).map(item => item.id));
  const selectedMember = members.find(
    item => item.user.id === selectedMemberId,
  );

  const run = async (action: () => Promise<unknown>, done?: string) => {
    try {
      await action();
      if (done) {
        Alert.alert('已完成', done);
      }
    } catch (error) {
      Alert.alert('操作失败', (error as Error).message);
    }
  };

  const saveCommunity = () => {
    if (!canManage) {
      return;
    }
    if (name.trim().length < 2 || name.trim().length > 20) {
      Alert.alert('无法保存', '社区名称需要 2–20 个字符');
      return;
    }
    run(
      () =>
        updateCommunity.mutateAsync({
          communityId,
          patch: {
            name: name.trim(),
            description: description.trim(),
            rules: rules.trim(),
            avatarColor,
          },
        }),
      '社区资料已更新',
    );
  };

  const submitAnnouncement = () => {
    if (!canManage) {
      return;
    }
    if (annTitle.trim().length === 0 || annTitle.trim().length > 100) {
      Alert.alert('无法发布', '公告标题需要 1–100 个字符');
      return;
    }
    run(async () => {
      await createAnnouncement.mutateAsync({
        communityId,
        input: {
          title: annTitle.trim(),
          body: annBody.trim(),
          pinned: annPinned,
        },
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnPinned(false);
    }, '公告已发布');
  };

  const confirmDeleteAnnouncement = (announcementId: string) => {
    Alert.alert('删除公告', '删除后无法恢复，确定吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () =>
          run(
            () =>
              deleteAnnouncement.mutateAsync({
                communityId,
                announcementId,
              }),
            '公告已删除',
          ),
      },
    ]);
  };

  const togglePin = (
    workId: string,
    kind: 'pin' | 'feature',
    isPinned: boolean,
  ) => {
    run(
      () =>
        isPinned
          ? unpinWork.mutateAsync({ communityId, workId, kind })
          : pinWork.mutateAsync({ communityId, workId, kind }),
      isPinned
        ? kind === 'pin'
          ? '已取消置顶'
          : '已取消精选'
        : kind === 'pin'
        ? '已置顶'
        : '已设为精选',
    );
  };

  const changeRole = (
    member: CommunityMember,
    role: 'member' | 'moderator' | 'admin',
  ) => {
    run(
      () =>
        updateRole.mutateAsync({
          communityId,
          userId: member.user.id,
          role,
        }),
      `已设为${roleLabel(role)}`,
    );
  };

  const confirmRemove = (member: CommunityMember) => {
    Alert.alert('移除成员', `确定将 ${member.user.nickname} 移出社区吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '移除',
        style: 'destructive',
        onPress: () =>
          run(
            () =>
              removeMember.mutateAsync({
                communityId,
                userId: member.user.id,
              }),
            '已移除成员',
          ),
      },
    ]);
  };

  const confirmBan = (member: CommunityMember) => {
    Alert.alert(
      '封禁成员',
      `封禁 ${member.user.nickname} 后将移出社区并禁止再次加入。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '封禁',
          style: 'destructive',
          onPress: () =>
            run(
              () =>
                banMember.mutateAsync({
                  communityId,
                  userId: member.user.id,
                }),
              '已封禁并移出社区',
            ),
        },
      ],
    );
  };

  const confirmTransfer = (member: CommunityMember) => {
    Alert.alert(
      '转让社区',
      `将社区 owner 转让给 ${member.user.nickname}？转让后你将成为管理员。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确认转让',
          onPress: () =>
            run(
              () =>
                transferOwner.mutateAsync({
                  communityId,
                  userId: member.user.id,
                }),
              '已完成社区转让',
            ),
        },
      ],
    );
  };

  const confirmArchive = (shouldArchive: boolean) => {
    Alert.alert(
      shouldArchive ? '归档社区' : '取消归档',
      shouldArchive
        ? '归档后社区只读：禁止加入、发帖、导入、评论和发布。'
        : '取消归档后社区恢复可写和可加入。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: shouldArchive ? '确认归档' : '确认取消归档',
          style: shouldArchive ? 'destructive' : 'default',
          onPress: () =>
            run(
              () =>
                shouldArchive
                  ? archive.mutateAsync(communityId)
                  : unarchive.mutateAsync(communityId),
              shouldArchive ? '社区已归档' : '社区已取消归档',
            ),
        },
      ],
    );
  };

  const mute = (member: CommunityMember, durationSeconds: number) => {
    run(
      () =>
        muteMember.mutateAsync({
          communityId,
          userId: member.user.id,
          durationSeconds,
        }),
      durationSeconds >= 86400 ? '已禁言 1 天' : '已禁言 1 小时',
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.statusCard,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              社区状态
            </Text>
            <Text
              style={[
                styles.rowHint,
                {
                  color:
                    community.status === 'archived'
                      ? theme.colors.warning
                      : theme.colors.textMuted,
                },
              ]}
            >
              {community.status === 'archived'
                ? '已归档：只读（禁止加入、发帖、导入、评论、发布）'
                : '活跃中'}
            </Text>
          </View>
          {canManage ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => confirmArchive(community.status !== 'archived')}
            >
              <Text
                style={[
                  styles.actionText,
                  {
                    color:
                      community.status === 'archived'
                        ? theme.colors.primary
                        : theme.colors.danger,
                  },
                ]}
              >
                {community.status === 'archived' ? '取消归档' : '归档社区'}
              </Text>
            </Pressable>
          ) : null}
        </View>
        {canManage ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              社区资料
            </Text>
            <TextInput
              accessibilityLabel="社区名称"
              maxLength={20}
              onChangeText={setName}
              placeholder="社区名称（2–20 字）"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.card,
                },
              ]}
              value={name}
            />
            <TextInput
              accessibilityLabel="社区简介"
              maxLength={200}
              onChangeText={setDescription}
              placeholder="社区简介"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.card,
                },
              ]}
              value={description}
            />
            <TextInput
              accessibilityLabel="社区规则"
              maxLength={1000}
              multiline
              onChangeText={setRules}
              placeholder="社区规则"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.textarea,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.card,
                },
              ]}
              value={rules}
            />
            <View style={styles.swatches}>
              {AVATAR_COLORS.map(color => (
                <Pressable
                  accessibilityRole="button"
                  key={color}
                  onPress={() => setAvatarColor(color)}
                  style={[
                    styles.swatch,
                    { backgroundColor: color },
                    color === avatarColor
                      ? [
                          styles.swatchSelected,
                          { borderColor: theme.colors.text },
                        ]
                      : styles.swatchUnselected,
                  ]}
                />
              ))}
            </View>
            <AppButton
              disabled={updateCommunity.isPending}
              label={updateCommunity.isPending ? '保存中…' : '保存社区资料'}
              onPress={saveCommunity}
            />

            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              公告管理
            </Text>
            {announcements.length === 0 ? (
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                还没有公告。
              </Text>
            ) : (
              announcements.map(item => (
                <View
                  key={item.id}
                  style={[
                    styles.rowCard,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <View style={styles.rowText}>
                    <Text
                      style={[styles.rowTitle, { color: theme.colors.text }]}
                    >
                      {item.pinned ? '[置顶] ' : ''}
                      {item.title}
                    </Text>
                    {item.body ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          styles.rowHint,
                          { color: theme.colors.textMuted },
                        ]}
                      >
                        {item.body}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => confirmDeleteAnnouncement(item.id)}
                  >
                    <Text
                      style={[
                        styles.dangerText,
                        { color: theme.colors.danger },
                      ]}
                    >
                      删除
                    </Text>
                  </Pressable>
                </View>
              ))
            )}
            <TextInput
              accessibilityLabel="公告标题"
              maxLength={100}
              onChangeText={setAnnTitle}
              placeholder="公告标题（1–100 字）"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.card,
                },
              ]}
              value={annTitle}
            />
            <TextInput
              accessibilityLabel="公告正文"
              maxLength={2000}
              multiline
              onChangeText={setAnnBody}
              placeholder="公告正文（可选）"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.textarea,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.card,
                },
              ]}
              value={annBody}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setAnnPinned(value => !value)}
              style={styles.checkRow}
            >
              <Text style={[styles.checkText, { color: theme.colors.primary }]}>
                {annPinned ? '☑' : '☐'} 置顶公告
              </Text>
            </Pressable>
            <AppButton
              disabled={createAnnouncement.isPending}
              label={createAnnouncement.isPending ? '发布中…' : '发布公告'}
              onPress={submitAnnouncement}
            />
          </>
        ) : null}

        {canManage ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              置顶与精选
            </Text>
            {works.length === 0 ? (
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                这个社区还没有已发布作品。
              </Text>
            ) : (
              works.map(item => {
                const isPinned = pinnedIds.has(item.id);
                const isFeatured = featuredIds.has(item.id);
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.rowCard,
                      {
                        backgroundColor: theme.colors.card,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <View style={styles.rowText}>
                      <Text
                        numberOfLines={1}
                        style={[styles.rowTitle, { color: theme.colors.text }]}
                      >
                        [{kindLabel(item.kind)}] {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.rowHint,
                          { color: theme.colors.textMuted },
                        ]}
                      >
                        {item.author.nickname} · {item.stats.uniqueViews} 阅读
                      </Text>
                    </View>
                    <View style={styles.pinActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => togglePin(item.id, 'pin', isPinned)}
                      >
                        <Text
                          style={[
                            styles.actionText,
                            {
                              color: isPinned
                                ? theme.colors.danger
                                : theme.colors.primary,
                            },
                          ]}
                        >
                          {isPinned ? '取消置顶' : '置顶'}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          togglePin(item.id, 'feature', isFeatured)
                        }
                      >
                        <Text
                          style={[
                            styles.actionText,
                            {
                              color: isFeatured
                                ? theme.colors.danger
                                : theme.colors.primary,
                            },
                          ]}
                        >
                          {isFeatured ? '取消精选' : '精选'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </>
        ) : null}

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          成员管理（{members.length}）
        </Text>
        {members.map(item => {
          const isSelf = item.user.id === user?.id;
          const selected = selectedMemberId === item.user.id;
          return (
            <Pressable
              accessibilityRole="button"
              key={item.user.id}
              onPress={() =>
                setSelectedMemberId(selected ? null : item.user.id)
              }
              style={[
                styles.rowCard,
                {
                  backgroundColor: selected
                    ? theme.colors.background
                    : theme.colors.card,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ]}
            >
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                  {item.user.nickname}
                  {isSelf ? '（我）' : ''}
                </Text>
                <Text
                  style={[styles.rowHint, { color: theme.colors.textMuted }]}
                >
                  {roleLabel(item.role)} · {item.badgeCount} 枚徽章
                </Text>
              </View>
              {selected ? (
                <Text style={[styles.rowHint, { color: theme.colors.primary }]}>
                  已选中
                </Text>
              ) : null}
            </Pressable>
          );
        })}

        {selectedMember &&
        selectedMember.user.id !== user?.id &&
        selectedMember.role !== 'owner' ? (
          <View
            style={[
              styles.panel,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.primary,
              },
            ]}
          >
            <Text style={[styles.panelTitle, { color: theme.colors.text }]}>
              管理 {selectedMember.user.nickname}（
              {roleLabel(selectedMember.role)}）
            </Text>
            {canManage &&
            (!actorIsAdminOnly || selectedMember.role !== 'admin') ? (
              <View style={styles.buttonRow}>
                {selectedMember.role !== 'member' ? (
                  <AppButton
                    label="设为成员"
                    onPress={() => changeRole(selectedMember, 'member')}
                    variant="ghost"
                  />
                ) : null}
                {selectedMember.role !== 'moderator' ? (
                  <AppButton
                    label="设为版主"
                    onPress={() => changeRole(selectedMember, 'moderator')}
                    variant="ghost"
                  />
                ) : null}
                {actorIsOwnerOrOperator && selectedMember.role !== 'admin' ? (
                  <AppButton
                    label="设为管理员"
                    onPress={() => changeRole(selectedMember, 'admin')}
                    variant="ghost"
                  />
                ) : null}
                <AppButton
                  label="移除成员"
                  onPress={() => confirmRemove(selectedMember)}
                  variant="ghost"
                />
                <AppButton
                  label="封禁"
                  onPress={() => confirmBan(selectedMember)}
                  variant="danger"
                />
                {actorIsOwnerOrOperator ? (
                  <AppButton
                    label="转让 owner"
                    onPress={() => confirmTransfer(selectedMember)}
                    variant="ghost"
                  />
                ) : null}
              </View>
            ) : null}
            {canModerate ? (
              <View style={styles.buttonRow}>
                <AppButton
                  label="禁言 1 小时"
                  onPress={() => mute(selectedMember, 3600)}
                  variant="ghost"
                />
                <AppButton
                  label="禁言 1 天"
                  onPress={() => mute(selectedMember, 86400)}
                  variant="ghost"
                />
                <AppButton
                  label="解除禁言"
                  onPress={() =>
                    run(
                      () =>
                        unmuteMember.mutateAsync({
                          communityId,
                          userId: selectedMember.user.id,
                        }),
                      '已解除禁言',
                    )
                  }
                  variant="ghost"
                />
                <AppButton
                  label="解除封禁"
                  onPress={() =>
                    run(
                      () =>
                        unbanMember.mutateAsync({
                          communityId,
                          userId: selectedMember.user.id,
                        }),
                      '已解除封禁',
                    )
                  }
                  variant="ghost"
                />
              </View>
            ) : null}
          </View>
        ) : null}
        {selectedMember?.role === 'owner' ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            owner 不能被设置角色、移除、禁言或封禁；可先转让 owner。
          </Text>
        ) : null}

        {canModerate ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              处分记录（{bansQuery.data?.length ?? 0}）
            </Text>
            {bansQuery.isPending ? (
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                正在加载处分记录…
              </Text>
            ) : bansQuery.isError ? (
              <Text style={[styles.hint, { color: theme.colors.danger }]}>
                {bansQuery.error.message}
              </Text>
            ) : (bansQuery.data ?? []).length === 0 ? (
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                暂无禁言或封禁记录。
              </Text>
            ) : (
              (bansQuery.data ?? []).map(item => {
                const muted =
                  !!item.mutedUntil &&
                  new Date(item.mutedUntil).getTime() > Date.now();
                return (
                  <View
                    key={item.userId}
                    style={[
                      styles.rowCard,
                      {
                        backgroundColor: theme.colors.card,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <View style={styles.rowText}>
                      <Text
                        style={[styles.rowTitle, { color: theme.colors.text }]}
                      >
                        {item.userId}
                        {item.banned ? ' · 封禁中' : muted ? ' · 禁言中' : ''}
                      </Text>
                      <Text
                        style={[
                          styles.rowHint,
                          { color: theme.colors.textMuted },
                        ]}
                      >
                        {item.banned ? '已封禁' : muted ? '禁言中' : '已解除'}
                        {item.reason ? ` · ${item.reason}` : ''}
                      </Text>
                    </View>
                    <View style={styles.rowActions}>
                      {item.banned ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            run(
                              () =>
                                unbanMember.mutateAsync({
                                  communityId,
                                  userId: item.userId,
                                }),
                              '已解除封禁',
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.actionText,
                              { color: theme.colors.primary },
                            ]}
                          >
                            解除封禁
                          </Text>
                        </Pressable>
                      ) : null}
                      {muted ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            run(
                              () =>
                                unmuteMember.mutateAsync({
                                  communityId,
                                  userId: item.userId,
                                }),
                              '已解除禁言',
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.actionText,
                              { color: theme.colors.primary },
                            ]}
                          >
                            解除禁言
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })
            )}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
  },
  statusCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  swatchSelected: {
    borderWidth: 3,
  },
  swatchUnselected: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
  rowCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  rowHint: {
    fontSize: 11,
  },
  dangerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pinActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  checkRow: {
    paddingVertical: 4,
  },
  checkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  panel: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  panelTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  buttonRow: {
    gap: 6,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
});
