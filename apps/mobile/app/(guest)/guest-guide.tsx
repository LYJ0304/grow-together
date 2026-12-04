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
  guideActivities,
  guideContexts,
  guideSituations,
  guideTimeLimits,
  type GuideSituation,
  type Activity,
} from '@/lib/guest/catalog';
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

const steps = [
  '아이 연령',
  '오늘의 상황',
  '일정 추천',
  '일기 작성',
  '저장',
] as const;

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
  const [situation, setSituation] = useState<GuideSituation | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [scheduled, setScheduled] = useState<Activity | null>(null);
  const [diary, setDiary] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const changedStep = useRef(false);
  const situations = guideSituations(age);
  const timeLimits = guideTimeLimits(age);
  const activeSituation =
    situation && situations.includes(situation) ? situation : null;
  const activeMinutes =
    minutes !== null && timeLimits.includes(minutes) ? minutes : null;
  const candidates = guideActivities(age, activeSituation, activeMinutes);
  const activity = candidates[candidateIndex];
  const context = activeSituation ? guideContexts[activeSituation] : null;
  const when = context?.when ?? '오늘 함께할 시간이 생기면';

  function showRecommendations() {
    setCandidateIndex(0);
    move(2);
  }

  function move(next: number) {
    if (step === 4 && next < 4) useGuestSave.setState({ draft: null });
    changedStep.current = true;
    scroll.current?.scrollTo({ y: 0, animated: false });
    setStep(next);
  }

  function finish(note: string) {
    useGuestStore.getState().selectAge(age);
    if (!scheduled && !note) {
      router.replace('/explore');
      return;
    }
    setSavedNote(note);
    setDate(diaryDateKey(new Date()));
    move(4);
  }

  function openLogin() {
    if (scheduled && !time) return;
    useGuestSave.setState({
      draft: {
        date,
        todo:
          scheduled && time
            ? {
                planName: scheduled.title,
                content: scheduled.summary,
                scheduledDate: date,
                scheduledTime: time + ':00',
                durationMinutes: scheduled.durationMinutes,
              }
            : null,
        diary: savedNote,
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
                    {situations.map((option) => (
                      <Pressable
                        key={option}
                        accessibilityRole="radio"
                        aria-checked={activeSituation === option}
                        onPress={() =>
                          setSituation(
                            activeSituation === option ? null : option,
                          )
                        }
                        style={({ pressed }) => [
                          styles.age,
                          styles.situation,
                          (pressed || activeSituation === option) &&
                            styles.ageSelected,
                        ]}
                      >
                        <Text style={styles.quietText}>
                          {guideContexts[option].label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  {timeLimits.length > 0 && (
                    <View style={styles.options}>
                      <Text accessibilityRole="header" style={styles.cardTitle}>
                        얼마나 시간이 있나요?
                      </Text>
                      <View
                        accessibilityRole="radiogroup"
                        accessibilityLabel="가용 시간"
                        style={styles.ages}
                      >
                        {timeLimits.map((limit) => (
                          <Pressable
                            key={limit}
                            accessibilityRole="radio"
                            aria-checked={activeMinutes === limit}
                            onPress={() =>
                              setMinutes(activeMinutes === limit ? null : limit)
                            }
                            style={({ pressed }) => [
                              styles.age,
                              (pressed || activeMinutes === limit) &&
                                styles.ageSelected,
                            ]}
                          >
                            <Text style={styles.quietText}>{limit}분</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}
                  <ActionButton
                    variant="primary"
                    label="추천 보기"
                    onPress={showRecommendations}
                  />
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => {
                      setSituation(null);
                      setMinutes(null);
                      showRecommendations();
                    }}
                  >
                    <Text style={styles.quietText}>건너뛰기</Text>
                  </Pressable>
                </>
              ) : step === 2 ? (
                <>
                  <Text accessibilityRole="header" style={styles.title}>
                    오늘은 이 활동 어때요?
                  </Text>
                  {activity ? (
                    <>
                      <View style={styles.card}>
                        <Text style={styles.accent}>
                          {when} · {activity.durationMinutes}분
                        </Text>
                        <Text
                          accessibilityRole="header"
                          style={styles.cardTitle}
                        >
                          {activity.title}
                        </Text>
                        <Text style={styles.body}>{activity.summary}</Text>
                        <View style={styles.details}>
                          <Text style={styles.quietText}>
                            이 활동을 고른 이유
                          </Text>
                          <Text style={styles.body}>
                            {[
                              age ? ageLabel(age) + ' 활동' : '공통 활동',
                              context?.label,
                              activeMinutes !== null
                                ? activeMinutes + '분 이내'
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                          <Text style={styles.quietText}>이렇게 시작해요</Text>
                          <Text style={styles.body}>{activity.steps[0]}</Text>
                          <Text style={styles.progress}>
                            준비물 · {activity.materials.join(', ') || '없어요'}
                          </Text>
                        </View>
                        <Text style={styles.progress}>검토 전 예시</Text>
                      </View>
                      <ActionButton
                        variant="primary"
                        label="오늘 일정에 담기"
                        onPress={() => {
                          setScheduled(activity);
                          move(3);
                        }}
                      />
                      {candidates.length > 1 && (
                        <ActionButton
                          label="다른 활동 보기"
                          onPress={() => {
                            setCandidateIndex(
                              (index) => (index + 1) % candidates.length,
                            );
                            scroll.current?.scrollTo({ y: 0, animated: false });
                          }}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <Text style={styles.body}>
                        선택한 상황과 시간에 맞는 활동이 없어요. 시간을 늘리거나
                        상황을 바꿔보세요.
                      </Text>
                      <ActionButton
                        variant="primary"
                        label="조건 바꾸기"
                        onPress={() => move(1)}
                      />
                    </>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    style={styles.skip}
                    onPress={() => {
                      setScheduled(null);
                      move(3);
                    }}
                  >
                    <Text style={styles.quietText}>건너뛰기</Text>
                  </Pressable>
                </>
              ) : step === 3 ? (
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
              ) : (
                <>
                  <Text accessibilityRole="header" style={styles.title}>
                    오늘 만든 기록을 저장할까요?
                  </Text>
                  <Text style={styles.body}>
                    로그인하면{' '}
                    {scheduled && savedNote
                      ? '놀이와 한 줄 일기를'
                      : scheduled
                        ? '담아둔 놀이를'
                        : '한 줄 일기를'}{' '}
                    내 기록에 남길 수 있어요.
                  </Text>
                  {scheduled && (
                    <View style={styles.card}>
                      <Text style={styles.accent}>
                        오늘의 활동 · {scheduled.durationMinutes}분
                      </Text>
                      <Text style={styles.cardTitle}>{scheduled.title}</Text>
                      <Text style={styles.body}>{when}</Text>
                      <Text style={styles.quietText}>일정 시작 시간</Text>
                      <View
                        accessibilityRole="radiogroup"
                        accessibilityLabel="일정 시작 시간"
                        style={styles.ages}
                      >
                        {trialTimes.map((option) => (
                          <Pressable
                            key={option}
                            accessibilityRole="radio"
                            aria-checked={time === option}
                            onPress={() => setTime(option)}
                            style={({ pressed }) => [
                              styles.age,
                              (pressed || time === option) &&
                                styles.ageSelected,
                            ]}
                          >
                            <Text style={styles.quietText}>{option}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}
                  {savedNote !== '' && (
                    <View style={styles.card}>
                      <Text style={styles.accent}>한 줄 일기</Text>
                      <Text style={styles.body}>{savedNote}</Text>
                    </View>
                  )}
                  <ActionButton
                    variant="primary"
                    label="로그인하고 저장하기"
                    disabled={!!scheduled && !time}
                    onPress={openLogin}
                  />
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
  details: { gap: spacing.xs, marginVertical: spacing.sm },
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
