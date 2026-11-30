import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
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

const parts = {
  schedule: ['title', 'description', 'example'],
  diary: ['title', 'description', 'example'],
  chat: ['title', 'description', 'question', 'answer'],
} as const;

type Scene = keyof typeof parts;
type Part = (typeof parts)[Scene][number];
type RevealNode = { value: Animated.Value; offset?: number; settled: boolean };

const revealDistance = 112;

function usePreviewReveal() {
  const reduced = useReduceMotion();
  const [measured, setMeasured] = useState(false);
  const [nodes] = useState(
    () =>
      Object.entries(parts).flatMap(([scene, names]) =>
        names.map((part) => ({
          key: `${scene}-${part}`,
          scene: scene as Scene,
          value: new Animated.Value(0),
          settled: false,
        })),
      ) as (RevealNode & { key: string; scene: Scene })[],
  );
  const positions = useRef<Partial<Record<Scene, number>>>({});
  const viewport = useRef({ top: 0, height: 0, contentHeight: 0 });

  const update = (fromScroll = false) => {
    const { top, height, contentHeight } = viewport.current;
    if (height <= 0) return;
    const bottom = top + height;
    const fits = contentHeight > 0 && contentHeight <= height;
    const reachedEnd =
      fromScroll && contentHeight > height && bottom >= contentHeight - 1;
    for (const node of nodes) {
      const sectionTop = positions.current[node.scene];
      if (node.settled || sectionTop === undefined || node.offset === undefined)
        continue;
      const progress =
        fits || reachedEnd
          ? 1
          : Math.min(
              1,
              Math.max(0, (bottom - sectionTop - node.offset) / revealDistance),
            );
      node.value.setValue(progress);
      if (fromScroll && progress === 1) node.settled = true;
    }
  };

  return {
    onViewportLayout(event: LayoutChangeEvent) {
      viewport.current.height = event.nativeEvent.layout.height;
      update();
      setMeasured(viewport.current.height > 0);
    },
    onContentSizeChange(_width: number, height: number) {
      viewport.current.contentHeight = height;
      update();
    },
    onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
      viewport.current.top = event.nativeEvent.contentOffset.y;
      update(true);
    },
    scene(scene: Scene) {
      return (event: LayoutChangeEvent) => {
        positions.current[scene] = event.nativeEvent.layout.y;
        update();
      };
    },
    part(scene: Scene, part: Part) {
      const key = `${scene}-${part}`;
      const node = nodes.find((candidate) => candidate.key === key)!;
      return {
        testID: `preview-part-${key}`,
        value: !reduced && measured ? node.value : undefined,
        onLayout(event: LayoutChangeEvent) {
          node.offset = event.nativeEvent.layout.y;
          update();
        },
      };
    },
  };
}

function Reveal({
  children,
  testID,
  value,
  onLayout,
}: {
  children: ReactNode;
  testID: string;
  value?: Animated.Value;
  onLayout: (event: LayoutChangeEvent) => void;
}) {
  return (
    <View onLayout={onLayout}>
      <Animated.View
        testID={testID}
        style={
          value
            ? {
                opacity: value,
                transform: [
                  {
                    translateY: value.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, 0],
                    }),
                  },
                ],
              }
            : undefined
        }
      >
        {children}
      </Animated.View>
    </View>
  );
}

export default function ServicePreview() {
  const reveal = usePreviewReveal();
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
        onContentSizeChange={reveal.onContentSizeChange}
        onScroll={reveal.onScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.opening} testID="preview-opening">
          <Text accessibilityRole="header" style={styles.heading}>
            매일의 육아를{'\n'}조금 더 가볍게.
          </Text>
        </View>
        <View
          style={styles.chapter}
          testID="preview-scene-schedule"
          onLayout={reveal.scene('schedule')}
        >
          <Reveal {...reveal.part('schedule', 'title')}>
            <Text accessibilityRole="header" style={styles.title}>
              하루를 계획해요
            </Text>
          </Reveal>
          <Reveal {...reveal.part('schedule', 'description')}>
            <Text style={styles.body}>
              아이의 성장에 맞춰 오늘 함께할 활동을 골라요. 아래 내용은
              예시예요.
            </Text>
          </Reveal>
          <Reveal {...reveal.part('schedule', 'example')}>
            <View style={styles.sample}>
              {schedule.map(({ time, activity }) => (
                <View key={time} style={styles.scheduleRow}>
                  <Text style={styles.time}>{time}</Text>
                  <Text style={styles.activity}>{activity}</Text>
                </View>
              ))}
            </View>
          </Reveal>
        </View>
        <View
          style={styles.chapter}
          testID="preview-scene-diary"
          onLayout={reveal.scene('diary')}
        >
          <Reveal {...reveal.part('diary', 'title')}>
            <Text accessibilityRole="header" style={styles.title}>
              함께한 순간을 남겨요
            </Text>
          </Reveal>
          <Reveal {...reveal.part('diary', 'description')}>
            <Text style={styles.body}>
              아침에 읽은 그림책 이야기를 사진과 짧은 메모로 남겨요.
            </Text>
          </Reveal>
          <Reveal {...reveal.part('diary', 'example')}>
            <View style={styles.sample}>
              <Text style={styles.time}>오늘의 일기</Text>
              <Text style={styles.body}>
                아침에 그림책을 읽었다. 아이가 고양이 소리를 따라 해서 같이
                웃었다.
              </Text>
            </View>
          </Reveal>
        </View>
        <View
          style={styles.chapter}
          testID="preview-scene-chat"
          onLayout={reveal.scene('chat')}
        >
          <Reveal {...reveal.part('chat', 'title')}>
            <Text accessibilityRole="header" style={styles.title}>
              궁금한 점을 물어봐요
            </Text>
          </Reveal>
          <Reveal {...reveal.part('chat', 'description')}>
            <Text style={styles.body}>
              오늘 아이가 좋아한 놀이를 바탕으로 다음에 해볼 일을 AI에게 물어요.
            </Text>
          </Reveal>
          <Reveal {...reveal.part('chat', 'question')}>
            <Text style={[styles.body, styles.bubble]}>
              아이가 그림책 속 동물 소리를 따라 했어요. 다음에는 어떤 놀이를
              해볼까요?
            </Text>
          </Reveal>
          <Reveal {...reveal.part('chat', 'answer')}>
            <Text style={[styles.body, styles.sample]}>
              그림책을 다시 펼치고, 아이가 고른 동물의 소리를 번갈아 흉내 내
              보세요.
            </Text>
          </Reveal>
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
  opening: { paddingTop: spacing.xl, paddingBottom: spacing.section },
  chapter: { gap: spacing.md, paddingBottom: spacing.section + spacing.lg },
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
