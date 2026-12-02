import { router } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { ActionButton } from '@/components/action-button';
import { GuestHeader } from '@/components/guest-header';
import { SafeAreaView } from '@/components/safe-area-view';
import {
  categories,
  featuredActivity,
  type Activity,
} from '@/lib/guest/catalog';
import {
  ageBands,
  ageLabel,
  useGuestStore,
  type AgeBand,
} from '@/lib/guest/store';
import { colors } from '@/theme/colors';
import { useEntranceOnce } from '@/theme/motion';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const steps = ['아이 연령', '일정 추천', '일기 작성'] as const;

function StepContent({
  children,
  animate,
}: {
  children: ReactNode;
  animate: boolean;
}) {
  const entrance = useEntranceOnce(animate);
  return (
    <Animated.View style={[styles.content, entrance]}>{children}</Animated.View>
  );
}

export default function GuestGuide() {
  const [step, setStep] = useState(0);
  const [age, setAge] = useState<AgeBand | null>(
    () => useGuestStore.getState().age,
  );
  const [scheduled, setScheduled] = useState<Activity | null>(null);
  const [diary, setDiary] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const changedStep = useRef(false);
  const activity = featuredActivity(age);

  function move(next: number) {
    changedStep.current = true;
    scroll.current?.scrollTo({ y: 0, animated: false });
    setStep(next);
  }

  function finish(note: string) {
    useGuestStore.setState({
      age,
      preview: scheduled || note ? { activity: scheduled, diary: note } : null,
    });
    router.replace('/explore');
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <GuestHeader />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.frame}>
            <View style={styles.navigation}>
              {step > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => move(step - 1)}
                  style={styles.quiet}
                >
                  <Text style={styles.quietText}>이전 단계</Text>
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace('/explore')}
                  style={styles.quiet}
                >
                  <Text style={styles.quietText}>바로 오늘 보기</Text>
                </Pressable>
              )}
              <Text accessibilityLiveRegion="polite" style={styles.progress}>
                {step + 1}/{steps.length} · {steps[step]}
              </Text>
            </View>
            <View accessible={false} style={styles.track}>
              {steps.map((label, index) => (
                <View
                  key={label}
                  style={[
                    styles.segment,
                    index <= step && styles.segmentActive,
                  ]}
                />
              ))}
            </View>
            <StepContent key={step} animate={changedStep.current}>
              {step === 0 ? (
                <>
                  <Text accessibilityRole="header" style={styles.title}>
                    아이의 연령을 알려주세요
                  </Text>
                  <Text style={styles.body}>
                    월령에 맞는 놀이를 보여드려요. 건너뛰면 공통 놀이를 볼 수
                    있어요.
                  </Text>
                  <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel="아이 연령"
                    style={styles.ages}
                  >
                    {ageBands.map((band) => (
                      <Pressable
                        key={band.min}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: age === band }}
                        onPress={() => setAge(band)}
                        style={({ pressed }) => [
                          styles.age,
                          (pressed || age === band) && styles.ageSelected,
                        ]}
                      >
                        <Text style={styles.quietText}>{ageLabel(band)}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <ActionButton
                    variant="primary"
                    label="놀이 추천 보기"
                    disabled={!age}
                    onPress={() => move(1)}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => {
                      setAge(null);
                      move(1);
                    }}
                  >
                    <Text style={styles.quietText}>건너뛰기</Text>
                  </Pressable>
                </>
              ) : step === 1 ? (
                <>
                  <Text accessibilityRole="header" style={styles.title}>
                    오늘은 이 놀이 어때요?
                  </Text>
                  <Text style={styles.body}>
                    함께 해보고 싶은 놀이를 오늘의 체험 일정에 담아보세요.
                  </Text>
                  <View style={styles.card}>
                    <Text style={styles.accent}>
                      {categories[activity.category]} ·{' '}
                      {activity.durationMinutes}분
                    </Text>
                    <Text accessibilityRole="header" style={styles.cardTitle}>
                      {activity.title}
                    </Text>
                    <Text style={styles.body}>{activity.summary}</Text>
                    <Text style={styles.progress}>
                      {age ? ageLabel(age) : '공통 놀이'} · 검토 전 예시
                    </Text>
                  </View>
                  <ActionButton
                    variant="primary"
                    label="오늘 일정에 담기"
                    onPress={() => {
                      setScheduled(activity);
                      move(2);
                    }}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => {
                      setScheduled(null);
                      move(2);
                    }}
                  >
                    <Text style={styles.quietText}>건너뛰기</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text accessibilityRole="header" style={styles.title}>
                    오늘을 한 줄로 남겨볼까요?
                  </Text>
                  <Text style={styles.body}>
                    {scheduled
                      ? '이 놀이를 함께한다면 어떤 순간을 기억하고 싶나요?'
                      : '아이와 함께한 순간 중 기억하고 싶은 장면이 있나요?'}
                  </Text>
                  {scheduled && (
                    <Text style={styles.accent}>{scheduled.title}</Text>
                  )}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.cardTitle}>한 줄 일기</Text>
                    <TextInput
                      accessibilityLabel="한 줄 일기"
                      multiline
                      maxLength={200}
                      onChangeText={setDiary}
                      value={diary}
                      placeholder="예: 같이 웃었던 순간을 기억하고 싶다."
                      placeholderTextColor={colors.muted}
                      style={styles.field}
                    />
                    <Text style={styles.progress}>
                      이 체험에서만 볼 수 있는 기록이에요.
                    </Text>
                  </View>
                  <ActionButton
                    variant="primary"
                    label="오늘 화면 보기"
                    disabled={!diary.trim()}
                    onPress={() => finish(diary.trim())}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => finish('')}
                  >
                    <Text style={styles.quietText}>건너뛰기</Text>
                  </Pressable>
                </>
              )}
            </StepContent>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
  },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing.section },
  frame: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    paddingTop: spacing.lg,
  },
  navigation: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: spacing.md,
  },
  quiet: { minHeight: 44, justifyContent: 'center' },
  quietText: { ...typography.label, color: colors.heading, fontWeight: '700' },
  progress: { ...typography.caption, color: colors.muted },
  track: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
  segment: {
    flex: 1,
    height: 3,
    backgroundColor: colors.border,
    borderRadius: radius.pill,
  },
  segmentActive: { backgroundColor: colors.primary },
  content: { paddingTop: spacing.section, gap: spacing.md },
  title: {
    ...typography.section,
    fontSize: 30,
    lineHeight: 39,
    color: colors.heading,
  },
  body: { ...typography.body, color: colors.text },
  ages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  age: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  ageSelected: { backgroundColor: colors.tint, borderColor: colors.primary },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  accent: { ...typography.label, color: colors.onTint, fontWeight: '700' },
  cardTitle: { ...typography.section, color: colors.heading },
  fieldGroup: { gap: spacing.sm, marginVertical: spacing.sm },
  field: {
    ...typography.body,
    color: colors.heading,
    textAlignVertical: 'top',
    backgroundColor: colors.field,
    minHeight: 104,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  skip: {
    alignSelf: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
});
