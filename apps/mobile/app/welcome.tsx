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

export default function WelcomeScreen() {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 1024 && fontScale <= 1.2;
  const motion = useLaunchTransition('/welcome');
  const { notice } = useAuth();

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View
          testID="welcome-frame"
          style={[styles.frame, motion.fadeStyle]}
        >
          <View style={styles.intro}>
            <Animated.View style={[styles.header, motion.revealStyle]}>
              <View style={styles.brand}>
                <View
                  ref={motion.emblemRef}
                  onLayout={motion.onTitleLayout}
                  collapsable={false}
                  testID="welcome-emblem"
                  style={[styles.emblem, motion.emblemHidden && styles.hidden]}
                >
                  <Image
                    source={require('../assets/images/brand/emblem.svg')}
                    style={StyleSheet.absoluteFill}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
                <Text
                  testID="welcome-wordmark"
                  ref={motion.titleRef}
                  onLayout={motion.onTitleLayout}
                  style={[
                    styles.brandName,
                    motion.titleHidden && styles.hidden,
                  ]}
                >
                  같이 키우기
                </Text>
              </View>
            </Animated.View>

            <Animated.Text
              testID="welcome-headline-reveal"
              accessibilityRole="header"
              style={[
                styles.headline,
                wide && styles.headlineWide,
                width < 360 && styles.headlineCompact,
                motion.headlineReveal,
              ]}
            >
              아이와 함께한 하루를{'\n'}계획하고 기록해요.
            </Animated.Text>
            {notice ? (
              <Text accessibilityRole="alert" style={styles.description}>
                {notice}
              </Text>
            ) : null}
            <Animated.View
              testID="welcome-action-reveal"
              style={[styles.actions, motion.actionReveal]}
            >
              <ActionButton
                label="시작하기"
                variant="primary"
                disabled={motion.busy}
                onPress={() => router.push('/signup')}
              />
              <WelcomeLink
                label="기존 회원 로그인"
                disabled={motion.busy}
                href="/login"
              />
            </Animated.View>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  frame: { width: '100%', flexGrow: 1, maxWidth: 440 },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: spacing.lg,
    gap: spacing.xs,
  },
  brand: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emblem: { width: 64, height: 64 },
  brandName: {
    flexShrink: 1,
    fontFamily: 'Jua',
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.52,
    color: colors.brand,
  },
  hidden: { opacity: 0 },
  intro: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing.section,
    gap: spacing.md,
  },
  headline: {
    ...typography.section,
    color: colors.heading,
    fontSize: 28,
    lineHeight: 38,
    textAlign: 'center',
    letterSpacing: -1.25,
  },
  headlineWide: { fontSize: 32, lineHeight: 44, letterSpacing: -1.25 },
  headlineCompact: { fontSize: 24, lineHeight: 34 },
  description: { ...typography.body, color: colors.muted },
  actions: { gap: spacing.xs, marginTop: spacing.md },
  legal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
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
