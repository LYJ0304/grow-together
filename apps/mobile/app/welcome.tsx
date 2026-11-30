import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ActionButton } from '@/components/action-button';
import { useAuth } from '@/components/auth-provider';
import { useLaunchTransition } from '@/components/launch-transition';
import { SafeAreaView } from '@/components/safe-area-view';
import { trialActivities } from '@/lib/schedule-trial';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function WelcomeScreen() {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 1024 && fontScale <= 1.2;
  const motion = useLaunchTransition('/welcome');
  const { client, status, notice } = useAuth();

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View
          style={[styles.frame, wide && styles.wide, motion.fadeStyle]}
        >
          <View style={[styles.brand, wide && styles.brandWide]}>
            <Image
              source={require('../assets/images/brand/emblem.svg')}
              style={[styles.emblem, wide && styles.emblemWide]}
              contentFit="contain"
              accessible={false}
            />
            <Text
              testID="welcome-wordmark"
              ref={motion.titleRef}
              onLayout={motion.onTitleLayout}
              style={[styles.brandName, motion.titleHidden && { opacity: 0 }]}
            >
              같이 키우기
            </Text>
          </View>
          <View style={styles.intro}>
            <View style={styles.copy}>
              <Text
                accessibilityRole="header"
                style={[styles.headline, wide && styles.headlineWide]}
              >
                아이와 함께 자라는{'\n'}우리의 매일
              </Text>
              <Text style={styles.description}>
                우리 아이에게 맞는 하루를 만들고, 소중한 성장의 순간을 기록해
                보세요.
              </Text>
            </View>
            <View style={styles.activity}>
              <View style={styles.activityHeader}>
                <Text style={styles.activityLabel}>오늘의 추천 활동</Text>
                <Text style={styles.sample}>예시</Text>
              </View>
              <View style={styles.activityBody}>
                <View style={styles.iconSurface}>
                  <Image
                    source={require('../assets/images/diary-book.svg')}
                    style={styles.book}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
                <View style={styles.activityText}>
                  <Text style={styles.activityTitle}>
                    {trialActivities.book.title}
                  </Text>
                  <Text style={styles.sample}>
                    {trialActivities.book.durationMinutes}분 ·{' '}
                    {trialActivities.book.category}
                  </Text>
                </View>
              </View>
              <ActionButton
                label="오늘 일정 만들어보기"
                disabled={motion.busy}
                onPress={() => router.push('/schedule-trial')}
              />
            </View>
            {notice ? (
              <Text accessibilityRole="alert" style={styles.description}>
                {notice}
              </Text>
            ) : null}
            {status === 'restoreError' ? (
              <ActionButton
                label="세션 다시 확인"
                onPress={() => void client.restore()}
              />
            ) : null}
            <View style={styles.actions}>
              <WelcomeLink
                label="서비스 미리보기 →"
                disabled={motion.busy}
                onPress={() => router.push('/preview')}
              />
              <ActionButton
                label="시작하기"
                variant="primary"
                disabled={motion.busy}
                onPress={() => router.push('/signup')}
              />
              <View style={styles.inline}>
                <Text style={styles.sample}>이미 계정이 있으신가요?</Text>
                <WelcomeLink
                  label="로그인"
                  disabled={motion.busy}
                  onPress={() => router.push('/login')}
                />
              </View>
            </View>
          </View>
        </Animated.View>
        <View style={[styles.inline, styles.legal]}>
          <WelcomeLink
            label="이용약관 초안"
            onPress={() =>
              router.push({ pathname: '/legal', params: { kind: 'terms' } })
            }
          />
          <WelcomeLink
            label="개인정보 처리방침 초안"
            onPress={() =>
              router.push({ pathname: '/legal', params: { kind: 'policy' } })
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function WelcomeLink({
  label,
  disabled = false,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.linkTarget, pressed && styles.pressed]}
    >
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.section,
    paddingHorizontal: spacing.lg + spacing.sm,
  },
  frame: { width: '100%', maxWidth: 440, gap: spacing.section },
  wide: {
    maxWidth: 960,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.section * 2,
  },
  brand: { alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  brandWide: {
    flex: 1,
    minHeight: 440,
    backgroundColor: colors.tint,
    borderRadius: radius.sheet,
  },
  emblem: { width: '58%', maxWidth: 164, height: 120 },
  emblemWide: { maxWidth: 290, height: 216 },
  brandName: {
    fontFamily: 'Jua',
    fontSize: 35,
    lineHeight: 44,
    letterSpacing: -0.7,
    color: colors.brand,
    textAlign: 'center',
  },
  intro: { flex: 1, minWidth: 0, gap: spacing.lg },
  copy: { gap: spacing.sm },
  headline: {
    ...typography.section,
    color: colors.heading,
    fontSize: 30,
    lineHeight: 40,
    textAlign: 'center',
  },
  headlineWide: { fontSize: 40, lineHeight: 52, textAlign: 'left' },
  description: { ...typography.body, color: colors.muted },
  activity: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  activityHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  activityLabel: { ...typography.caption, color: colors.muted },
  activityBody: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconSurface: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  book: { width: 24, height: 24 },
  activityText: { flex: 1, gap: spacing.xs },
  activityTitle: { ...typography.label, color: colors.heading },
  sample: { ...typography.caption, color: colors.muted },
  actions: { gap: spacing.xs },
  inline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: spacing.xs,
  },
  legal: { marginTop: spacing.md },
  linkTarget: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  link: { ...typography.caption, color: colors.primary, textAlign: 'center' },
  pressed: { backgroundColor: colors.tint },
});
