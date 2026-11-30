import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppHeader } from '@/components/app-header';
import { SafeAreaView } from '@/components/safe-area-view';
import { colors } from '@/theme/colors';
import { useReduceMotion } from '@/theme/motion';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const schedule = [
  { time: '09:00', activity: '아침 그림책 읽기' },
  { time: '14:00', activity: '감각 놀이' },
];

const scenes = ['schedule', 'diary', 'chat'] as const;
type Scene = (typeof scenes)[number];

const revealDistance = 144;

function useSceneReveal() {
  const reduced = useReduceMotion();
  const [progress] = useState(() => ({
    schedule: new Animated.Value(0),
    diary: new Animated.Value(0),
    chat: new Animated.Value(0),
  }));
  const [viewportHeight, setViewportHeight] = useState(0);
  const layouts = useRef<Partial<Record<Scene, number>>>({});
  const viewport = useRef({ top: 0, height: 0 });
  const complete = useRef(new Set<Scene>());

  const updateProgress = (fromScroll: boolean) => {
    const { top, height } = viewport.current;
    if (height <= 0) return;
    for (const scene of scenes) {
      const y = layouts.current[scene];
      if (y === undefined || complete.current.has(scene)) continue;
      const value = Math.min(
        1,
        Math.max(0, (top + height - y) / revealDistance),
      );
      progress[scene].setValue(value);
      if (fromScroll && value === 1) complete.current.add(scene);
    }
  };

  const showMotion = !reduced && viewportHeight > 0;
  const stagger = (start: number, end: number) =>
    showMotion
      ? {
          opacity: progress.chat.interpolate({
            inputRange: [start, end],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          }),
        }
      : undefined;

  return {
    viewportHeight,
    onViewportLayout(event: LayoutChangeEvent) {
      const { height } = event.nativeEvent.layout;
      viewport.current.height = height;
      setViewportHeight(height);
      updateProgress(false);
    },
    onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
      viewport.current.top = event.nativeEvent.contentOffset.y;
      updateProgress(true);
    },
    chapter(scene: Scene) {
      return {
        measure(event: LayoutChangeEvent) {
          layouts.current[scene] = event.nativeEvent.layout.y;
          updateProgress(false);
        },
        style: showMotion
          ? {
              opacity: progress[scene],
              transform: [
                {
                  translateY: progress[scene].interpolate({
                    inputRange: [0, 1],
                    outputRange: [36, 0],
                  }),
                },
              ],
            }
          : undefined,
      };
    },
    questionStyle: stagger(0.12, 0.72),
    answerStyle: stagger(0.36, 1),
  };
}

export default function ServicePreview() {
  const reveal = useSceneReveal();
  const { height: windowHeight } = useWindowDimensions();
  const viewportHeight = reveal.viewportHeight || windowHeight;
  const chapterSize = { minHeight: viewportHeight * 0.56 };
  const scheduleChapter = reveal.chapter('schedule');
  const diaryChapter = reveal.chapter('diary');
  const chatChapter = reveal.chapter('chat');
  return (
    <SafeAreaView style={styles.screen}>
      <AppHeader
        title="같이 키우기 둘러보기"
        onBack={() => router.dismissTo('/welcome')}
      />
      <ScrollView
        testID="preview-scroll"
        contentContainerStyle={styles.content}
        onLayout={reveal.onViewportLayout}
        onScroll={reveal.onScroll}
        scrollEventThrottle={16}
      >
        <View
          style={[styles.opening, { minHeight: viewportHeight }]}
          testID="preview-opening"
        >
          <Text accessibilityRole="header" style={styles.heading}>
            매일의 육아를{'\n'}조금 더 가볍게.
          </Text>
        </View>
        <View
          style={[styles.chapter, chapterSize]}
          onLayout={scheduleChapter.measure}
        >
          <Animated.View
            testID="preview-scene-schedule"
            style={[styles.section, scheduleChapter.style]}
          >
            <Text accessibilityRole="header" style={styles.title}>
              하루를 계획해요
            </Text>
            <Text style={styles.body}>
              아이의 성장에 맞춰 오늘 함께할 활동을 골라요. 아래 내용은
              예시예요.
            </Text>
            <View style={styles.sample}>
              {schedule.map(({ time, activity }) => (
                <View key={time} style={styles.scheduleRow}>
                  <Text style={styles.time}>{time}</Text>
                  <Text style={styles.activity}>{activity}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </View>
        <View
          style={[styles.chapter, chapterSize]}
          onLayout={diaryChapter.measure}
        >
          <Animated.View
            testID="preview-scene-diary"
            style={[styles.section, diaryChapter.style]}
          >
            <Text accessibilityRole="header" style={styles.title}>
              함께한 순간을 남겨요
            </Text>
            <Text style={styles.body}>
              아침에 읽은 그림책 이야기를 사진과 짧은 메모로 남겨요.
            </Text>
            <View style={styles.sample}>
              <Text style={styles.time}>오늘의 일기</Text>
              <Text style={styles.body}>
                아침에 그림책을 읽었다. 아이가 고양이 소리를 따라 해서 같이
                웃었다.
              </Text>
            </View>
          </Animated.View>
        </View>
        <View
          style={[styles.chapter, chapterSize]}
          onLayout={chatChapter.measure}
        >
          <Animated.View
            testID="preview-scene-chat"
            style={[styles.section, chatChapter.style]}
          >
            <Text accessibilityRole="header" style={styles.title}>
              궁금한 점을 물어봐요
            </Text>
            <Text style={styles.body}>
              오늘 아이가 좋아한 놀이를 바탕으로 다음에 해볼 일을 AI에게 물어요.
            </Text>
            <View style={styles.section}>
              <Animated.Text
                style={[styles.body, styles.bubble, reveal.questionStyle]}
              >
                아이가 그림책 속 동물 소리를 따라 했어요. 다음에는 어떤 놀이를
                해볼까요?
              </Animated.Text>
              <Animated.Text
                style={[styles.body, styles.sample, reveal.answerStyle]}
              >
                그림책을 다시 펼치고, 아이가 고른 동물의 소리를 번갈아 흉내 내
                보세요.
              </Animated.Text>
            </View>
          </Animated.View>
        </View>
        <ActionButton
          label="같이 키우기 시작하기"
          variant="primary"
          onPress={() => router.push('/signup')}
        />
      </ScrollView>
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
    paddingBottom: spacing.section,
  },
  section: { gap: spacing.sm },
  opening: { justifyContent: 'center', paddingVertical: spacing.section },
  chapter: { paddingBottom: spacing.section },
  heading: {
    ...typography.section,
    color: colors.heading,
    fontSize: 32,
    lineHeight: 42,
  },
  title: { ...typography.section, color: colors.heading },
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
