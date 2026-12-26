import { spacing } from '../../src/theme/spacing';
import {
  Skeleton,
  SkeletonGroup,
  ScheduleSkeleton,
} from '../../src/components/skeleton';
import { isInitialLoading } from '../../src/lib/loading-state';
import { ScheduleReactionModal } from '../../src/components/schedule-reaction-modal';
import { HomeScheduleRow } from '../../src/components/home-schedule-row';
import { useTabScrollToTop } from '../../src/lib/use-tab-scroll-to-top';
import { editorial } from '../../src/theme/editorial';
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area-view';
import { useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { HomeDayHeader } from '../../src/components/home-day-header';
import { createDiaryApi } from '../../src/lib/features/diary/diaryApi';
import { ApiError } from '../../src/lib/api/errors';
import { ActionButton } from '../../src/components/action-button';
import { typography } from '../../src/components/typography';
import { useAuth } from '../../src/components/auth-provider';
import { useChildProfile } from '../../src/lib/use-child-profile';
import { createScheduleApi } from '../../src/lib/features/schedule/scheduleApi';
import { diaryDateKey } from '../../src/lib/diary-date';
import type { ScheduleResponse } from '../../src/lib/features/schedule/types';
import { colors } from '../../src/theme/colors';
import { successFeedback } from '../../src/lib/haptics';
import { ScheduleProgress } from '../../src/components/schedule-progress';
const localDateKey = diaryDateKey;
export default function MainScreen() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useTabScrollToTop(scroll);
  const { client, status, epoch } = useAuth();
  const profile = useChildProfile();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => localDateKey(new Date()));
  const diary = useQuery({
    queryKey: ['diaryByDate', epoch, date],
    enabled: status === 'authenticated',
    retry: false,
    queryFn: async () => {
      try {
        return await createDiaryApi(client).getByDate(date);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
  const schedulesQuery = useQuery({
    queryKey: ['schedules', date],
    queryFn: () => createScheduleApi(client).getSchedules(date),
    enabled: status === 'authenticated',
    retry: false,
  });
  useFocusEffect(
    useCallback(() => {
      if (status !== 'authenticated') return;
      let timer: ReturnType<typeof setTimeout>;
      const refresh = () => {
        const now = new Date();
        const date = localDateKey(now);
        setDate(date);
        if (status === 'authenticated')
          void queryClient.invalidateQueries({
            queryKey: ['schedules', date],
          });
        if (status === 'authenticated')
          void queryClient.invalidateQueries({
            queryKey: ['diaryByDate', epoch, date],
          });
        clearTimeout(timer);
        const midnight = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1,
        );
        timer = setTimeout(refresh, midnight.getTime() - now.getTime());
      };
      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      if (Platform.OS === 'web') window.addEventListener('focus', refresh);
      return () => {
        clearTimeout(timer);
        subscription.remove();
        if (Platform.OS === 'web') window.removeEventListener('focus', refresh);
      };
    }, [queryClient, status, epoch]),
  );
  const schedules = [...(schedulesQuery.data ?? [])].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      a.scheduledTime.localeCompare(b.scheduledTime) ||
      a.id - b.id,
  );
  const [hasShownSchedules, setHasShownSchedules] = useState(false);
  useEffect(() => {
    if (schedulesQuery.data?.length) setHasShownSchedules(true);
  }, [schedulesQuery.data]);
  const completed = schedules.filter((schedule) => schedule.completed).length;
  const progress = schedules.length
    ? Math.round((completed / schedules.length) * 100)
    : 0;
  const [now, setNow] = useState(() => new Date().toTimeString().slice(0, 8));
  useFocusEffect(
    useCallback(() => {
      const update = () => setNow(new Date().toTimeString().slice(0, 8));
      update();
      const timer = setInterval(update, 60000);
      return () => clearInterval(timer);
    }, []),
  );
  const [reactionSchedule, setReactionSchedule] = useState<ScheduleResponse | null>(null);
  useEffect(() => {
    setReactionSchedule(null);
  }, [epoch]);
  const [completionError, setCompletionError] = useState('');
  const [pendingId, setPendingId] = useState<number | null>(null);
  const pending = useRef(false);
  const toggle = async (schedule: ScheduleResponse) => {
    if (pending.current || status !== 'authenticated') return;
    pending.current = true;
    setPendingId(schedule.id);
    setCompletionError('');
    try {
      const updated = await createScheduleApi(client).setCompletion(
        schedule.id,
        !schedule.completed,
      );
      // The session request rejects stale responses; do not write after a session change.
      if (client.getSnapshot().epoch !== epoch) return;
      queryClient.setQueryData<ScheduleResponse[]>(
        ['schedules', schedule.scheduledDate],
        (current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)),
      );
      await queryClient.invalidateQueries({
        queryKey: ['schedules', schedule.scheduledDate],
      });
      if (client.getSnapshot().epoch !== epoch) return;
      if (updated.completed) {
        successFeedback();
        setReactionSchedule(updated);
      }
    } catch {
      if (client.getSnapshot().epoch === epoch)
        setCompletionError(
          '완료 상태를 저장하지 못했어요. 목록을 다시 불러와 상태를 확인해주세요.',
        );
    } finally {
      pending.current = false;
      setPendingId(null);
    }
  };
  const hasDiary = diary.data?.id != null;
  const profileLoading = isInitialLoading(profile);
  const schedulesLoading = status === 'authenticated' && isInitialLoading(schedulesQuery);
  const diaryLoading = status === 'authenticated' && isInitialLoading(diary);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <StatusBar style="dark" />
      {reactionSchedule ? (
        <ScheduleReactionModal
          key={reactionSchedule.id}
          schedule={reactionSchedule}
          onClose={() => setReactionSchedule(null)}
        />
      ) : null}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <HomeDayHeader date={date} />
          <View>
            {profileLoading ? (
              <SkeletonGroup
                label="아이 정보를 불러오고 있어요."
                testID="profile-skeleton"
              >
                <Skeleton width="48%" height={16} />
              </SkeletonGroup>
            ) : profile.isPending ? (
              <Text style={styles.meta}>아이 정보 조회를 준비하고 있어요.</Text>
            ) : profile.isError && profile.data === undefined ? (
              <View>
                <Text accessibilityRole="alert" style={styles.meta}>
                  아이 정보를 불러오지 못했어요.
                </Text>
                <ActionButton
                  motionEnabled
                  label="아이 정보 다시 시도"
                  variant="secondary"
                  onPress={() => void profile.refetch()}
                />
              </View>
            ) : profile.data ? (
              <Text accessibilityRole="header" style={styles.meta}>
                {profile.data.name}의 하루 ·{' '}
                {ageMonths(profile.data.birthday, date)}개월
              </Text>
            ) : (
              <Text style={styles.meta}>
                마이페이지에서 아이 정보를 등록해주세요.
              </Text>
            )}
            {profile.isError && profile.data !== undefined ? (
              <View>
                <Text accessibilityRole="alert" style={styles.meta}>
                  아이 정보를 불러오지 못했어요.
                </Text>
                <ActionButton
                  label="아이 정보 다시 시도"
                  onPress={() => void profile.refetch()}
                />
              </View>
            ) : null}
          </View>
          <View testID="home-summary" style={styles.summaryRow}>
            {[
              {
                label: '계획한 활동',
                loading: schedulesLoading,
                value:
                  schedulesQuery.data === undefined ? '—' : String(schedules.length),
              },
              {
                label: '완료한 활동',
                loading: schedulesLoading,
                value: schedulesQuery.data === undefined ? '—' : String(completed),
              },
              {
                label: '남긴 일기',
                loading: diaryLoading,
                value: diary.data === undefined ? '—' : hasDiary ? '1' : '0',
              },
            ].map((metric, index) => (
              <View
                key={metric.label}
                accessible
                accessibilityLabel={`${metric.label} ${metric.loading ? '확인 중' : metric.value}`}
                aria-busy={metric.loading}
                style={[styles.metric, index > 0 && styles.metricDivider]}
              >
                {metric.loading ? (
                  <SkeletonGroup
                    label={`${metric.label} 확인 중`}
                    testID={`metric-skeleton-${index}`}
                  >
                    <Skeleton width={30} height={24} />
                  </SkeletonGroup>
                ) : (
                  <Text style={styles.metricValue}>{metric.value}</Text>
                )}
                <Text style={styles.metricLabel}>{metric.label}</Text>
              </View>
            ))}
          </View>
          <View style={styles.schedule}>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.title}>
                오늘의 활동
              </Text>
            </View>
            {schedulesLoading ? (
              <ScheduleSkeleton />
            ) : schedulesQuery.isPending ? (
              <Text style={styles.meta}>일정 조회 연결을 기다리고 있어요.</Text>
            ) : schedulesQuery.isError && schedulesQuery.data === undefined ? (
              <View>
                <Text accessibilityRole="alert" style={styles.body}>
                  일정을 불러오지 못했어요.
                </Text>
                <ActionButton
                  motionEnabled
                  label="일정 다시 불러오기"
                  variant="secondary"
                  onPress={() => void schedulesQuery.refetch()}
                />
              </View>
            ) : (
              <>
                <ScheduleProgress
                  progress={progress}
                  accessibilityLabel="오늘 일정 완료율"
                />
                {schedules.length === 0 ? (
                  <View style={styles.empty}>
                    <Text style={styles.body}>아직 계획된 활동이 없어요</Text>
                    <Text style={styles.meta}>
                      아이와 함께할 작은 활동을 찾아보세요.
                    </Text>
                  </View>
                ) : (
                  <>
                    {completed === schedules.length ? (
                      <Text style={styles.meta}>
                        오늘 일정을 모두 마쳤어요.
                      </Text>
                    ) : null}
                    {schedules.slice(0, 3).map((schedule, index) => (
                      <HomeScheduleRow
                        key={schedule.id}
                        schedule={schedule}
                        index={index}
                        entrance={!hasShownSchedules}
                        now={now}
                        pendingId={pendingId}
                        onToggle={() => void toggle(schedule)}
                        onReaction={() => setReactionSchedule(schedule)}
                      />
                    ))}
                  </>
                )}
              </>
            )}
            {schedulesQuery.isError && schedulesQuery.data !== undefined ? (
              <View>
                <Text accessibilityRole="alert" style={styles.body}>
                  일정을 불러오지 못했어요.
                </Text>
                <ActionButton
                  label="일정 다시 불러오기"
                  onPress={() => void schedulesQuery.refetch()}
                />
              </View>
            ) : null}
            {completionError ? (
              <View>
                <Text accessibilityRole="alert" style={styles.error}>
                  {completionError}
                </Text>
                <ActionButton
                  motionEnabled
                  label="일정 다시 불러오기"
                  variant="secondary"
                  onPress={() => {
                    setCompletionError('');
                    void schedulesQuery.refetch();
                  }}
                />
              </View>
            ) : null}
          </View>
          {diary.isError ? (
            <View>
              <Text accessibilityRole="alert" style={styles.meta}>
                일기를 불러오지 못했어요.
              </Text>
              <ActionButton
                label="일기 다시 불러오기"
                onPress={() => void diary.refetch()}
              />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
function ageMonths(birthday: string, today: string) {
  const born = new Date(`${birthday}T12:00:00`),
    date = new Date(`${today}T12:00:00`);
  return Math.max(
    0,
    (date.getFullYear() - born.getFullYear()) * 12 +
      date.getMonth() -
      born.getMonth() -
      (date.getDate() < born.getDate() ? 1 : 0),
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: 20,
    paddingTop: spacing.lg,
    // End-of-scroll clearance, without shrinking the scrolling viewport.
    paddingBottom: spacing.lg,
    gap: 16,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  metric: {
    flex: 1,
    paddingHorizontal: 4,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 78,
  },
  metricDivider: { borderLeftWidth: 1, borderLeftColor: colors.border },
  metricValue: { ...editorial.title, fontSize: 22, lineHeight: 28 },
  metricLabel: {
    ...typography.caption,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    overflow: 'hidden',
  },
  title: { ...typography.section, color: colors.heading, flexShrink: 1 },
  body: { ...typography.body, color: colors.text, flexShrink: 1 },
  meta: { ...typography.caption, color: colors.muted, flexShrink: 1 },
  schedule: { gap: 12, paddingHorizontal: 4 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  empty: { paddingVertical: 12, gap: 14 },
  error: { ...typography.caption, color: colors.danger, marginBottom: 8 },
});
