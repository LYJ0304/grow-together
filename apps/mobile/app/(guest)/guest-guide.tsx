import { router } from 'expo-router';
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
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
import { ScheduleCandidateSummary } from '@/components/schedule-candidate-summary';
import { ApiError } from '@/lib/api/errors';
import type { SchedulePreview } from '@/lib/features/todo/types';
import {
  getGuestWindow,
  guestSituations,
  previewGuestSchedule,
  type GuestSituation,
} from '@/lib/guest/schedule-preview';
import {
  ageBands,
  ageLabel,
  useGuestStore,
  type AgeBand,
} from '@/lib/guest/store';
import { diaryDateKey } from '@/lib/diary-date';
import { trialTimes } from '@/lib/schedule-trial';
import { useGuestSave } from '@/lib/guest/save';
import { colors } from '@/theme/colors';
import { useEntranceOnce } from '@/theme/motion';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const steps = ['아이 연령', '오늘의 상황', '일정 추천', '일기 작성'] as const;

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
  const [situation, setSituation] = useState<GuestSituation | null>(null);
  const [minutes, setMinutes] = useState(10);
  const [start, setStart] = useState<string>(trialTimes[0]);
  const [preview, setPreview] = useState<SchedulePreview | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [includeSchedule, setIncludeSchedule] = useState(false);
  const [diary, setDiary] = useState('');
  const pending = useRef<AbortController | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const changedStep = useRef(false);
  const activity = preview?.candidates[0];

  useEffect(() => () => pending.current?.abort(), []);

  function move(next: number) {
    if (next !== 2 && pending.current) {
      pending.current.abort();
      pending.current = null;
      setBusy(false);
    }
    useGuestSave.setState({ draft: null });
    changedStep.current = true;
    scroll.current?.scrollTo({ y: 0, animated: false });
    setStep(next);
  }

  function openScheduleStep() {
    setPreview(null);
    setNotice('');
    move(2);
  }

  async function generate() {
    if (pending.current) return;
    const window = getGuestWindow(start, minutes);
    if (!window) {
      setNotice('오늘 안에 끝나는 시작 시간을 09:00처럼 입력해 주세요.');
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setPreview(null);
    setNotice('');
    try {
      const date = diaryDateKey(new Date());
      const result = await previewGuestSchedule(
        date,
        age,
        situation,
        window,
        controller.signal,
      );
      if (!controller.signal.aborted) setPreview(result);
    } catch (error) {
      if (!controller.signal.aborted) {
        setNotice(
          error instanceof ApiError && error.status === 429
            ? '추천 요청이 많아요. 잠시 후 다시 시도해 주세요.'
            : '일정을 추천하지 못했어요. 같은 조건으로 다시 시도할 수 있어요.',
        );
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  function finish(note: string) {
    useGuestStore.getState().selectAge(age);
    const todo = includeSchedule && activity ? activity : null;
    if (!todo && !note) {
      router.replace('/explore');
      return;
    }
    useGuestSave.setState({
      draft: {
        date: todo && preview ? preview.date : diaryDateKey(new Date()),
        todo,
        diary: note,
      },
    });
    router.push({ pathname: '/login', params: { guestSave: 'true' } });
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
                    월령에 맞는 놀이를 추천해요. 건너뛰어도 추천을 받을 수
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
                        aria-checked={age === band}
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
                    label="다음"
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
                    오늘 필요한 도움은?
                  </Text>
                  <Text style={styles.body}>
                    고른 상황과 시간에 맞춰 오늘 해볼 활동을 찾아요.
                  </Text>
                  <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel="오늘의 상황"
                    style={styles.options}
                  >
                    {(Object.keys(guestSituations) as GuestSituation[]).map(
                      (option) => (
                        <Pressable
                          key={option}
                          accessibilityRole="radio"
                          aria-checked={situation === option}
                          onPress={() =>
                            setSituation(situation === option ? null : option)
                          }
                          style={({ pressed }) => [
                            styles.age,
                            styles.situation,
                            (pressed || situation === option) &&
                              styles.ageSelected,
                          ]}
                        >
                          <Text style={styles.quietText}>
                            {guestSituations[option]}
                          </Text>
                        </Pressable>
                      ),
                    )}
                  </View>
                  <View style={styles.options}>
                    <Text accessibilityRole="header" style={styles.cardTitle}>
                      얼마나 시간이 있나요?
                    </Text>
                    <View
                      accessibilityRole="radiogroup"
                      accessibilityLabel="가용 시간"
                      style={styles.ages}
                    >
                      {[5, 10, 20].map((limit) => (
                        <Pressable
                          key={limit}
                          accessibilityRole="radio"
                          aria-checked={minutes === limit}
                          onPress={() => setMinutes(limit)}
                          style={({ pressed }) => [
                            styles.age,
                            (pressed || minutes === limit) &&
                              styles.ageSelected,
                          ]}
                        >
                          <Text style={styles.quietText}>{limit}분</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  <ActionButton
                    variant="primary"
                    label="추천 보기"
                    onPress={openScheduleStep}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => {
                      setSituation(null);
                      setMinutes(10);
                      openScheduleStep();
                    }}
                  >
                    <Text style={styles.quietText}>건너뛰기</Text>
                  </Pressable>
                </>
              ) : step === 2 ? (
                <>
                  <Text accessibilityRole="header" style={styles.title}>
                    언제 함께할 수 있나요?
                  </Text>
                  <Text style={styles.body}>
                    {[
                      age && ageLabel(age),
                      situation && guestSituations[situation],
                      minutes + '분',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel="가용 시간 시작"
                    style={styles.ages}
                  >
                    {trialTimes.map((option) => (
                      <Pressable
                        key={option}
                        accessibilityRole="radio"
                        aria-checked={start === option}
                        disabled={busy}
                        onPress={() => {
                          setStart(option);
                          setPreview(null);
                          setNotice('');
                        }}
                        style={({ pressed }) => [
                          styles.age,
                          (pressed || start === option) && styles.ageSelected,
                        ]}
                      >
                        <Text style={styles.quietText}>{option}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.quietText}>시작 시간 직접 입력</Text>
                  <TextInput
                    accessibilityLabel="시작 시간 직접 입력"
                    value={start}
                    onChangeText={(value) => {
                      setStart(value);
                      setPreview(null);
                      setNotice('');
                    }}
                    maxLength={5}
                    editable={!busy}
                    placeholder="09:00"
                    style={styles.timeInput}
                  />
                  {notice !== '' && (
                    <Text accessibilityRole="alert" style={styles.body}>
                      {notice}
                    </Text>
                  )}
                  {preview && !activity && (
                    <Text accessibilityLiveRegion="polite" style={styles.body}>
                      이 시간에 배치할 활동을 찾지 못했어요. 시간을 바꾸거나
                      이전 단계에서 조건을 조정해 보세요.
                    </Text>
                  )}
                  {activity && (
                    <View style={styles.card}>
                      <Text style={styles.progress}>AI 추천 활동</Text>
                      <ScheduleCandidateSummary candidate={activity} />
                    </View>
                  )}
                  <ActionButton
                    variant="primary"
                    label={
                      busy
                        ? '일정 추천 중…'
                        : activity
                          ? '오늘 일정에 담기'
                          : '일정 추천 받기'
                    }
                    disabled={busy}
                    onPress={() => {
                      if (!activity) {
                        void generate();
                        return;
                      }
                      setIncludeSchedule(true);
                      move(3);
                    }}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => {
                      setIncludeSchedule(false);
                      move(3);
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
                    {includeSchedule && activity
                      ? '이 놀이를 함께한다면 어떤 순간을 기억하고 싶나요?'
                      : '아이와 함께한 순간 중 기억하고 싶은 장면이 있나요?'}
                  </Text>
                  {includeSchedule && activity && (
                    <Text style={styles.accent}>{activity.planName}</Text>
                  )}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.cardTitle}>한 줄 일기</Text>
                    <TextInput
                      accessibilityLabel="한 줄 일기"
                      multiline
                      maxLength={200}
                      onChangeText={(text) => {
                        useGuestSave.setState({ draft: null });
                        setDiary(text);
                      }}
                      value={diary}
                      placeholder="예: 같이 웃었던 순간을 기억하고 싶다."
                      placeholderTextColor={colors.muted}
                      style={styles.field}
                    />
                    <Text style={styles.progress}>
                      로그인하면 내 일기에 저장할 수 있어요.
                    </Text>
                  </View>
                  <ActionButton
                    variant="primary"
                    label="작성 마치기"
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
  options: { gap: spacing.sm, marginVertical: spacing.sm },
  situation: {
    flexBasis: 'auto',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
  },
  timeInput: {
    ...typography.body,
    color: colors.heading,
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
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
