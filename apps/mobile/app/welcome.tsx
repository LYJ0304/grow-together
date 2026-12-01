import { Image } from 'expo-image';
import { Link, router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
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
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

// Phase 2 switches this destination to Guest Home.
const guestEntry = '/schedule-trial';

export default function WelcomeScreen() {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 1024 && fontScale <= 1.2;
  const motion = useLaunchTransition('/welcome');
  const { client, status, notice } = useAuth();

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.scroll, wide && styles.scrollWide]}
      >
        <Animated.View
          testID="welcome-frame"
          style={[styles.frame, wide && styles.frameWide, motion.fadeStyle]}
        >
          <View style={styles.header}>
            <View style={styles.brand}>
              <Image
                source={require('../assets/images/brand/emblem.svg')}
                style={styles.emblem}
                contentFit="contain"
                accessible={false}
              />
              <Text
                testID="welcome-wordmark"
                ref={motion.titleRef}
                onLayout={motion.onTitleLayout}
                style={[styles.brandName, motion.titleHidden && styles.hidden]}
              >
                같이 키우기
              </Text>
            </View>
            <WelcomeLink label="로그인" disabled={motion.busy} href="/login" />
          </View>

          <View style={[styles.editorial, wide && styles.editorialWide]}>
            <View style={[styles.visual, wide && styles.visualWide]}>
              <Image
                testID="welcome-hero"
                source={require('../assets/images/brand/welcome-reading.svg')}
                style={styles.hero}
                contentFit="contain"
                accessible={false}
              />
            </View>
            <View style={[styles.intro, wide && styles.introWide]}>
              <Text
                accessibilityRole="header"
                style={[styles.headline, wide && styles.headlineWide]}
              >
                오늘은 아이와{'\n'}무엇을 해볼까요?
              </Text>
              <Text style={styles.description}>
                우리 아이에게 맞는 작은 놀이부터{'\n'}소중한 하루의 기록까지.
              </Text>
              {notice ? (
                <Text accessibilityRole="alert" style={styles.description}>
                  {notice}
                </Text>
              ) : null}
              {status === 'restoreError' ? (
                <ActionButton
                  label="세션 다시 확인"
                  disabled={motion.busy}
                  onPress={() => void client.restore()}
                />
              ) : null}
              <View style={styles.actions}>
                <ActionButton
                  label="로그인 없이 체험하기"
                  variant="primary"
                  disabled={motion.busy}
                  onPress={() => router.push(guestEntry)}
                />
                <WelcomeLink
                  label="회원가입"
                  disabled={motion.busy}
                  href="/signup"
                />
              </View>
            </View>
          </View>

          <View style={styles.legal}>
            <WelcomeLink
              label="이용약관 초안"
              disabled={motion.busy}
              quiet
              href={{ pathname: '/legal', params: { kind: 'terms' } }}
            />
            <WelcomeLink
              label="개인정보 처리방침 초안"
              disabled={motion.busy}
              quiet
              href={{ pathname: '/legal', params: { kind: 'policy' } }}
            />
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function WelcomeLink({
  label,
  disabled = false,
  quiet = false,
  href,
}: {
  label: string;
  disabled?: boolean;
  quiet?: boolean;
  href: Href;
}) {
  const [pressed, setPressed] = useState(false);
  const target = (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={StyleSheet.flatten([styles.linkTarget, pressed && styles.pressed])}
    >
      <Text style={[styles.link, quiet && styles.quiet]}>{label}</Text>
    </Pressable>
  );
  return disabled ? (
    target
  ) : (
    <Link href={href} push asChild>
      {target}
    </Link>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  scrollWide: {
    paddingHorizontal: spacing.section,
    paddingVertical: spacing.lg,
  },
  frame: { width: '100%', flexGrow: 1, maxWidth: 510, gap: spacing.md },
  frameWide: { maxWidth: 1120, gap: spacing.section },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  brand: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emblem: { width: 32, height: 32 },
  brandName: {
    flexShrink: 1,
    fontFamily: 'Jua',
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.52,
    color: colors.brand,
  },
  hidden: { opacity: 0 },
  editorial: { gap: spacing.md, flexGrow: 1 },
  editorialWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.section * 2,
  },
  visual: { width: '100%' },
  visualWide: { flex: 1 },
  hero: { width: '100%', aspectRatio: 560 / 400 },
  intro: { gap: spacing.sm },
  introWide: { width: '42%', gap: spacing.lg },
  headline: {
    ...typography.section,
    color: colors.heading,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -1.25,
  },
  headlineWide: { fontSize: 54, lineHeight: 68, letterSpacing: -2 },
  description: { ...typography.body, color: colors.muted },
  actions: { gap: spacing.xs, marginTop: spacing.sm, maxWidth: 380 },
  legal: { flexDirection: 'row', flexWrap: 'wrap', marginLeft: -spacing.sm },
  linkTarget: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  link: {
    ...typography.label,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
  },
  quiet: { ...typography.caption, color: colors.muted },
  pressed: { backgroundColor: colors.tint },
});
