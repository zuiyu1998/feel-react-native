import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useCreateCommunity } from '../api/communities';
import { AVATAR_COLORS } from '../api/services';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function CreateCommunityScreen({
  navigation,
}: RootStackScreenProps<'CreateCommunity'>) {
  const theme = useAppTheme();
  const session = useSession();
  const createCommunity = useCreateCommunity();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);

  if (session.isPending) {
    return (
      <Screen>
        <StateView loading title="正在读取登录状态…" />
      </Screen>
    );
  }

  if (!session.data?.signedIn) {
    return (
      <Screen>
        <StateView
          actionLabel="去登录"
          description="登录后才能创建社区。"
          icon="people-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  const submit = () => {
    if (name.trim().length < 2 || name.trim().length > 20) {
      Alert.alert('无法创建', '社区名称需要 2–20 个字符');
      return;
    }
    if (description.trim().length > 200) {
      Alert.alert('无法创建', '社区简介最多 200 字');
      return;
    }
    if (rules.trim().length > 1000) {
      Alert.alert('无法创建', '社区规则最多 1000 字');
      return;
    }
    createCommunity.mutate(
      {
        name: name.trim(),
        description: description.trim(),
        rules: rules.trim(),
        avatarColor,
      },
      {
        onSuccess: community =>
          navigation.replace('CommunityDetail', {
            communityId: community.id,
          }),
        onError: error => Alert.alert('创建失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          创建社区
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          创建者自动成为社区 owner 并加入社区；每用户最多创建 5 个社区。
        </Text>

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          社区名称（2–20 字）
        </Text>
        <TextInput
          accessibilityLabel="社区名称"
          maxLength={20}
          onChangeText={setName}
          placeholder="例如：夜跑小队"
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

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          社区简介
        </Text>
        <TextInput
          accessibilityLabel="社区简介"
          maxLength={200}
          multiline
          onChangeText={setDescription}
          placeholder="这个社区聊什么？"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.textarea,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={description}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          社区规则
        </Text>
        <TextInput
          accessibilityLabel="社区规则"
          maxLength={1000}
          multiline
          onChangeText={setRules}
          placeholder="例如：友善交流、不发布广告…"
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

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          社区头像颜色
        </Text>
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
                  ? [styles.swatchSelected, { borderColor: theme.colors.text }]
                  : styles.swatchUnselected,
              ]}
            />
          ))}
        </View>

        <AppButton
          disabled={createCommunity.isPending}
          label={createCommunity.isPending ? '创建中…' : '创建社区'}
          onPress={submit}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  swatchSelected: {
    borderWidth: 3,
  },
  swatchUnselected: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
});
