import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { useAuth } from '@/components/auth-provider';
import { SafeAreaView } from '@/components/safe-area-view';
import { saveGuestRecords, useGuestSave } from '@/lib/guest/save';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const resultLabels = {
  pending: '저장 중',
  saved: '저장 완료',
  error: '저장 실패',
  uncertain: '저장 여부 확인 필요',
  conflict: '이 날짜에 이미 작성한 일기가 있어요',
};

export default function GuestSaveScreen() {
  const { client, epoch } = useAuth();
  const cache = useQueryClient();
  const save = useGuestSave((state) => state.continuation);
  const started = useRef(false);

  async function submit() {
    const complete = await saveGuestRecords(client, epoch);
    const current = useGuestSave.getState().continuation;
    if (
      !current ||
      current.epoch !== epoch ||
      client.getSnapshot().epoch !== epoch
    )
      return;
    if (current.todo === 'saved') {
      void cache.invalidateQueries({ queryKey: ['todos', current.draft.date] });
      void cache.invalidateQueries({ queryKey: ['todoMonth'] });
    }
    if (current.diary === 'saved') {
      for (const key of [
        'diaryByDate',
        'savedDiary',
        'savedDiaryDates',
        'diarySummary',
      ]) {
        void cache.invalidateQueries({ queryKey: [key] });
      }
    }
    if (complete) {
      router.replace('/main');
      useGuestSave.setState({ continuation: null });
    }
  }

  useEffect(() => {
    if (started.current || save?.epoch !== epoch) return;
    started.current = true;
    if (save.todo === 'pending' && save.diary === 'pending') void submit();
  });

  if (!save || save.epoch !== epoch) return <Redirect href="/main" />;
  const { draft, running, todo, diary } = save;
  const busy = running || !started.current;
  const canRetry =
    (draft.todo && (todo === 'error' || todo === 'uncertain')) ||
    (draft.diary && (diary === 'error' || diary === 'uncertain'));
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <Text accessibilityRole="header" style={styles.title}>
            {busy ? '오늘 만든 기록을 저장하고 있어요' : '체험 기록 저장 결과'}
          </Text>
          <View accessibilityLiveRegion="polite" style={styles.results}>
            {draft.todo && (
              <Text style={styles.body}>
                일정 ·{' '}
                {todo === 'conflict'
                  ? '기존 일정이나 활동 시간 설정과 맞지 않아요'
                  : resultLabels[todo]}
              </Text>
            )}
            {draft.diary !== '' && (
              <Text style={styles.body}>일기 · {resultLabels[diary]}</Text>
            )}
          </View>
          {!busy && diary === 'conflict' && (
            <>
              <Text style={styles.body}>
                기존 일기는 그대로 있어요. 아래 문장을 복사해서 기존 일기에
                추가할 수 있어요.
              </Text>
              <Text selectable style={styles.body}>
                {draft.diary}
              </Text>
            </>
          )}
          {!busy && todo === 'uncertain' && (
            <Text style={styles.body}>
              중복을 막기 위해 일정을 다시 만들기 전에 저장 내역을 확인해요.
            </Text>
          )}
          {!busy && !!canRetry && (
            <ActionButton
              variant="primary"
              label="저장 다시 확인하기"
              onPress={() => void submit()}
            />
          )}
          {!busy && (
            <ActionButton
              variant={canRetry ? 'tertiary' : 'primary'}
              label="오늘 화면으로"
              onPress={() => router.replace('/main')}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  frame: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: spacing.lg },
  title: { ...typography.section, color: colors.heading },
  body: { ...typography.body, color: colors.text },
  results: { gap: spacing.sm },
});
