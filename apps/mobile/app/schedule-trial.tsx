import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppHeader } from '@/components/app-header';
import { SafeAreaView } from '@/components/safe-area-view';
import { diaryDateKey } from '@/lib/diary-date';
import {
  trialActivities,
  trialEndTime,
  trialTimes,
  useScheduleTrial,
} from '@/lib/schedule-trial';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const activityIds = Object.keys(
  trialActivities,
) as (keyof typeof trialActivities)[];

export default function ScheduleTrialScreen() {
  const [date] = useState(() => diaryDateKey(new Date()));
  const draft = useScheduleTrial((state) => state.draft) ?? {
    activity: 'book',
    time: null,
    date,
  };
  const [showGate, setShowGate] = useState(false);
  const activity = trialActivities[draft.activity];
  const openAuth = (pathname: '/login' | '/signup') => {
    setShowGate(false);
    router.push({ pathname, params: { trial: 'true' } });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <AppHeader
        title="일정 체험"
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.dismissTo('/welcome');
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.heading}>
            오늘 일정 만들어보기
          </Text>
          <Text style={styles.body}>
            예시 활동과 시작 시간을 골라 하루에 넣어 보세요.
          </Text>
          <View
            style={styles.group}
            accessibilityRole="radiogroup"
            accessibilityLabel="활동 고르기"
          >
            <Text accessibilityRole="header" style={styles.label}>
              활동 고르기
            </Text>
            {activityIds.map((id) => (
              <TrialChoice
                key={id}
                label={trialActivities[id].title}
                detail={`${trialActivities[id].durationMinutes}분 · ${trialActivities[id].category}`}
                selected={draft.activity === id}
                onPress={() =>
                  useScheduleTrial.setState({
                    draft: { ...draft, activity: id },
                  })
                }
              />
            ))}
          </View>
          <View
            style={styles.group}
            accessibilityRole="radiogroup"
            accessibilityLabel="시작 시간 고르기"
          >
            <Text accessibilityRole="header" style={styles.label}>
              시작 시간 고르기
            </Text>
            <View style={styles.times}>
              {trialTimes.map((time) => (
                <TrialChoice
                  key={time}
                  label={time}
                  selected={draft.time === time}
                  onPress={() =>
                    useScheduleTrial.setState({ draft: { ...draft, time } })
                  }
                />
              ))}
            </View>
          </View>
          <View style={styles.group} accessibilityLiveRegion="polite">
            <Text accessibilityRole="header" style={styles.label}>
              만들어 본 일정
            </Text>
            {draft.time ? (
              <View style={[styles.choice, styles.summary]}>
                <Text style={styles.body}>
                  {draft.date.replace(/-/g, '. ')}
                </Text>
                <Text style={styles.label}>{activity.title}</Text>
                <Text style={styles.body}>
                  {draft.time}–
                  {trialEndTime(draft.time, activity.durationMinutes)}
                </Text>
              </View>
            ) : (
              <Text style={styles.body}>
                시작 시간을 고르면 여기에 일정이 표시돼요.
              </Text>
            )}
          </View>
          {showGate ? (
            <View style={[styles.group, styles.choice]}>
              <Text accessibilityRole="header" style={styles.label}>
                이 일정을 내 캘린더에 담아볼까요?
              </Text>
              <Text style={styles.body}>
                로그인하면 선택한 활동과 시간이 이어져요. 캘린더에서 내용을
                확인하고 추가할 수 있어요.
              </Text>
              <ActionButton
                label="로그인하고 이어서"
                variant="primary"
                onPress={() => openAuth('/login')}
              />
              <ActionButton
                label="회원가입"
                onPress={() => openAuth('/signup')}
              />
              <ActionButton
                label="계속 체험하기"
                variant="tertiary"
                onPress={() => setShowGate(false)}
              />
            </View>
          ) : (
            <ActionButton
              label="내 일정에 저장"
              variant="primary"
              disabled={!draft.time}
              onPress={() => setShowGate(true)}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TrialChoice({
  label,
  detail,
  selected,
  onPress,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        (selected || pressed) && styles.selected,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
      {detail ? <Text style={styles.body}>{detail}</Text> : null}
      {selected ? (
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={styles.indicator}
        >
          ✓
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.section,
  },
  content: { width: '100%', maxWidth: 480, gap: spacing.lg },
  heading: { ...typography.section, color: colors.heading },
  label: { ...typography.label, color: colors.heading },
  body: { ...typography.body, color: colors.muted },
  group: { gap: spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: 48,
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    padding: spacing.md,
    paddingRight: spacing.section,
  },
  summary: { gap: spacing.xs },
  selected: { borderColor: colors.primary, backgroundColor: colors.tint },
  indicator: { position: 'absolute', right: spacing.sm, color: colors.primary },
});
