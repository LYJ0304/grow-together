import { router } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppHeader } from '@/components/app-header';
import { SafeAreaView } from '@/components/safe-area-view';
import { colors } from '@/theme/colors';
import { useMotionPreference } from '@/theme/motion';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const schedule = [
  {
    key: 'morning',
    time: '09:00',
    activity: '아침 그림책 읽기',
    cue: [0.34, 0.48] as const,
  },
  {
    key: 'afternoon',
    time: '14:00',
    activity: '감각 놀이',
    cue: [0.49, 0.63] as const,
  },
];

const finaleStart = 0.87;
const signupReady = 0.96;
const scrollDistance = (height: number) =>
  Math.max(900, Math.round(height * 2.5));
const chapterTimeline = {
  schedule: [0.12, 0.36],
  diary: [0.36, 0.6],
  chat: [0.6, finaleStart],
} as const;
type Progress = Animated.AnimatedInterpolation<number> | undefined;
type Cue = readonly [number, number];

function interpolate(
  progress: NonNullable<Progress>,
  inputRange: number[],
  outputRange: number[],
) {
  return progress.interpolate({
    inputRange,
    outputRange,
    extrapolate: 'clamp',
  });
}

function Reveal({
  children,
  name,
  progress,
  cue,
  style,
}: {
  children: ReactNode;
  name: string;
  progress: Progress;
  cue: Cue;
  style?: ViewStyle;
}) {
  const motion = progress
    ? {
        opacity: interpolate(progress, [...cue], [0, 1]),
        transform: [{ translateY: interpolate(progress, [...cue], [16, 0]) }],
      }
    : undefined;
  return (
    <Animated.View testID={`preview-part-${name}`} style={[style, motion]}>
      {children}
    </Animated.View>
  );
}

function Chapter({
  name,
  title,
  description,
  progress,
  children,
}: {
  name: keyof typeof chapterTimeline;
  title: string;
  description: string;
  progress: Progress;
  children: (local: Progress) => ReactNode;
}) {
  const [start, end] = chapterTimeline[name];
  const local = progress && interpolate(progress, [start, end], [0, 1]);
  return (
    <Animated.View
      testID={`preview-scene-${name}`}
      pointerEvents={progress ? 'none' : 'auto'}
      style={[
        styles.chapter,
        progress && styles.layer,
        progress && {
          opacity: interpolate(
            progress,
            [start - 0.001, start, start + (end - start) * 0.81, end],
            [0, 1, 1, 0],
          ),
        },
      ]}
    >
      <Reveal name={`${name}-title`} progress={local} cue={[0, 0.13]}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </Reveal>
      <Reveal name={`${name}-description`} progress={local} cue={[0.14, 0.28]}>
        <Text style={styles.body}>{description}</Text>
      </Reveal>
      {children(local)}
    </Animated.View>
  );
}

export default function ServicePreview() {
  const { reduced, ready } = useMotionPreference();
  const { fontScale } = useWindowDimensions();
  const [viewportHeight, setViewportHeight] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const [signupVisible, setSignupVisible] = useState(false);
  const scrollOffset = useRef(0);
  const measured = viewportHeight > 0;
  const pending = !ready || (!reduced && !measured);
  // The static layout lets short windows and large system text scroll every line.
  const story =
    !pending && !reduced && viewportHeight >= 440 && fontScale <= 1.3;
  const distance = scrollDistance(viewportHeight);
  const progress = useMemo(
    () =>
      story
        ? offset.interpolate({
            inputRange: [0, distance],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          })
        : undefined,
    [distance, offset, story],
  );
  const onScroll = useMemo(() => {
    return Animated.event([{ nativeEvent: { contentOffset: { y: offset } } }], {
      useNativeDriver: Platform.OS !== 'web',
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const y = event.nativeEvent.contentOffset.y;
        const wasVisible = scrollOffset.current >= signupReady * distance;
        const isVisible = y >= signupReady * distance;
        scrollOffset.current = y;
        if (wasVisible !== isVisible) setSignupVisible(isVisible);
      },
    });
  }, [distance, offset]);
  const signupAccessible = !story || signupVisible;

  return (
    <SafeAreaView style={styles.screen}>
      <AppHeader
        title="같이 키우기 둘러보기"
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.dismissTo('/welcome');
        }}
      />
      <Animated.ScrollView
        testID="preview-scroll"
        tabIndex={0}
        contentContainerStyle={[styles.content, !story && styles.staticContent]}
        stickyHeaderIndices={story ? [0] : undefined}
        onLayout={(event) => {
          const height = event.nativeEvent.layout.height;
          setViewportHeight(height);
          setSignupVisible(
            scrollOffset.current >= signupReady * scrollDistance(height),
          );
        }}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <View style={story && { height: viewportHeight }}>
          <Animated.View
            testID="preview-opening"
            pointerEvents={story ? 'none' : 'auto'}
            style={[
              styles.opening,
              // The opening keeps its flow position when the sticky stage mounts.
              progress && {
                opacity: interpolate(progress, [0.055, 0.12], [1, 0]),
              },
            ]}
          >
            <Text accessibilityRole="header" style={styles.heading}>
              매일의 육아를{'\n'}조금 더 가볍게.
            </Text>
          </Animated.View>
          {!pending && (
            <>
              <Chapter
                name="schedule"
                title="하루를 계획해요"
                description="아이의 성장에 맞춰 오늘 함께할 활동을 골라요. 아래 내용은 예시예요."
                progress={progress}
              >
                {(local) => (
                  <Reveal
                    name="schedule-example"
                    progress={local}
                    cue={[0.27, 0.41]}
                    style={styles.sample}
                  >
                    {schedule.map(({ key, time, activity, cue }) => (
                      <Reveal
                        key={key}
                        name={`schedule-${key}`}
                        progress={local}
                        cue={cue}
                        style={styles.scheduleRow}
                      >
                        <Text style={styles.time}>{time}</Text>
                        <Text style={styles.activity}>{activity}</Text>
                      </Reveal>
                    ))}
                  </Reveal>
                )}
              </Chapter>
              <Chapter
                name="diary"
                title="함께한 순간을 남겨요"
                description="아침에 읽은 그림책 이야기를 사진과 짧은 메모로 남겨요."
                progress={progress}
              >
                {(local) => (
                  <Reveal
                    name="diary-example"
                    progress={local}
                    cue={[0.29, 0.44]}
                    style={styles.sample}
                  >
                    <Text style={styles.time}>오늘의 일기</Text>
                    <Reveal
                      name="diary-body"
                      progress={local}
                      cue={[0.47, 0.62]}
                    >
                      <Text style={styles.body}>
                        아침에 그림책을 읽었다. 아이가 고양이 소리를 따라 해서
                        같이 웃었다.
                      </Text>
                    </Reveal>
                  </Reveal>
                )}
              </Chapter>
              <Chapter
                name="chat"
                title="궁금한 점을 물어봐요"
                description="오늘 아이가 좋아한 놀이를 바탕으로 다음에 해볼 일을 AI에게 물어요."
                progress={progress}
              >
                {(local) => (
                  <>
                    <Reveal
                      name="chat-question"
                      progress={local}
                      cue={[0.31, 0.47]}
                      style={styles.bubble}
                    >
                      <Text style={styles.body}>
                        아이가 그림책 속 동물 소리를 따라 했어요. 다음에는 어떤
                        놀이를 해볼까요?
                      </Text>
                    </Reveal>
                    <Reveal
                      name="chat-answer"
                      progress={local}
                      cue={[0.52, 0.67]}
                      style={styles.sample}
                    >
                      <Text style={styles.body}>
                        그림책을 다시 펼치고, 아이가 고른 동물의 소리를 번갈아
                        흉내 내 보세요.
                      </Text>
                    </Reveal>
                  </>
                )}
              </Chapter>
              <Animated.View
                testID="preview-signup"
                pointerEvents="box-none"
                style={[
                  styles.finale,
                  story && styles.layer,
                  progress && {
                    opacity: interpolate(
                      progress,
                      [finaleStart - 0.001, finaleStart],
                      [0, 1],
                    ),
                  },
                ]}
              >
                <Reveal
                  name="finale-title"
                  progress={progress}
                  cue={[finaleStart, 0.9]}
                >
                  <Text accessibilityRole="header" style={styles.heading}>
                    오늘의 놀이가{'\n'}내일의 추억이 돼요.
                  </Text>
                </Reveal>
                <Reveal
                  name="finale-description"
                  progress={progress}
                  cue={[0.905, 0.933]}
                >
                  <Text style={styles.body}>
                    아이와 함께할 하루를 계획하고, 기억하고 싶은 순간을 남겨
                    보세요.
                  </Text>
                </Reveal>
                <View
                  aria-hidden={!signupAccessible}
                  importantForAccessibility={
                    signupAccessible ? 'auto' : 'no-hide-descendants'
                  }
                  pointerEvents={signupAccessible ? 'auto' : 'none'}
                >
                  <Reveal
                    name="finale-action"
                    progress={progress}
                    cue={[0.94, signupReady]}
                    style={styles.finaleAction}
                  >
                    <ActionButton
                      label="같이 키우기 시작하기"
                      variant="primary"
                      disabled={!signupAccessible}
                      onPress={() => router.push('/signup')}
                    />
                  </Reveal>
                </View>
              </Animated.View>
            </>
          )}
        </View>
        {story && <View style={{ height: distance }} accessible={false} />}
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg + spacing.sm,
  },
  staticContent: { paddingBottom: spacing.section },
  opening: { paddingTop: spacing.xl, paddingBottom: spacing.section },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    paddingVertical: 0,
  },
  chapter: { gap: spacing.md, paddingBottom: spacing.section + spacing.lg },
  heading: {
    ...typography.section,
    color: colors.heading,
    fontSize: 32,
    lineHeight: 42,
  },
  title: { ...typography.section, color: colors.heading },
  finale: { gap: spacing.md },
  finaleAction: { marginTop: spacing.sm },
  body: { ...typography.body, color: colors.text },
  sample: {
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.lg,
  },
  time: { ...typography.caption, color: colors.primary },
  activity: { ...typography.body, flex: 1, color: colors.heading },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
});
