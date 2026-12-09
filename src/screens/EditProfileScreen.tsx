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

import { useSession, useUpdateProfile } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import { AVATAR_COLORS } from '../mock/services';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function EditProfileScreen({
  navigation,
}: RootStackScreenProps<'EditProfile'>) {
  const theme = useAppTheme();
  const session = useSession();
  const updateProfile = useUpdateProfile();

  const user = session.data?.user ?? null;
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [avatarColor, setAvatarColor] = useState(
    user?.avatarColor ?? '#2f6fed',
  );

  if (!user) {
    return (
      <Screen>
        <StateView
          actionLabel="去登录"
          description="登录后才能编辑资料。"
          icon="person-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  const submit = () => {
    updateProfile.mutate(
      { nickname, avatarColor },
      {
        onSuccess: () => navigation.goBack(),
        onError: (error: Error) => Alert.alert('保存失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          昵称
        </Text>
        <TextInput
          accessibilityLabel="昵称"
          maxLength={20}
          onChangeText={setNickname}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={nickname}
        />
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          2–20 个字符，全局唯一；昵称 30 天内只能修改一次。
        </Text>

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          头像颜色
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

        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          不做照片墙、不提供简介与外链：昵称和头像是唯一的自我表达。
        </Text>

        <AppButton
          disabled={updateProfile.isPending}
          label="保存"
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
  hint: {
    fontSize: 11,
    lineHeight: 17,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  swatchSelected: {
    borderWidth: 3,
  },
  swatchUnselected: {
    borderWidth: 3,
    borderColor: 'transparent',
  },
});
