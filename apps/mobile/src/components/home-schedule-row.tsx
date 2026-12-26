import { childReactionLabels } from './schedule-reaction-modal';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { motion, useEntranceOnce, useReduceMotion } from '../theme/motion';
import { typography } from './typography';
import { MotionPressable } from './motion-pressable';
import { homeActivityStyles } from './home-activity-styles';
import { ScheduleCheck } from './schedule-check';
import type { ScheduleResponse } from '../lib/features/schedule/types';

export function HomeScheduleRow({
  schedule,
  now,
  pendingId,
  onToggle,
  onReaction,
  entrance,
  index,
}: {
  schedule: ScheduleResponse;
  now: string;
  pendingId: number | null;
  onToggle: () => void;
  onReaction: () => void;
  entrance: boolean;
  index: number;
}) {
  const entry = useEntranceOnce(entrance, index * motion.stagger);
  const reduced = useReduceMotion();
  const completion = useSharedValue(Number(schedule.completed));
  useEffect(() => {
    completion.value = withTiming(Number(schedule.completed), {
      duration: reduced ? 0 : motion.state,
      reduceMotion: ReduceMotion.System,
    });
  }, [schedule.completed, reduced, completion]);
  const text = useAnimatedStyle(() => ({
    color: interpolateColor(
      completion.value,
      [0, 1],
      [colors.text, colors.muted],
    ),
  }));
  return (
    <Animated.View
      testID="home-schedule-row"
      style={[homeActivityStyles.row, entry]}
    >
      <MotionPressable
        accessibilityRole="checkbox"
        aria-checked={schedule.completed}
        aria-busy={pendingId === schedule.id}
        accessibilityLabel={`${schedule.planName} 완료${schedule.completed ? ' 취소' : ''}`}
        accessibilityState={{
          checked: schedule.completed,
          disabled: pendingId !== null,
          busy: pendingId === schedule.id,
        }}
        disabled={pendingId !== null}
        onPress={onToggle}
        style={styles.checkTarget}
      >
        <ScheduleCheck completed={schedule.completed} />
      </MotionPressable>
      <View style={homeActivityStyles.copy}>
        <Animated.Text
          style={[
            homeActivityStyles.name,
            text,
            schedule.completed && styles.completed,
          ]}
        >
          {schedule.planName}
        </Animated.Text>
        <Text style={homeActivityStyles.meta}>
          {schedule.scheduledTime.slice(0, 5)} ·{' '}
          {schedule.completed
            ? '완료'
            : schedule.scheduledTime < now
              ? '시간이 지난 미완료 일정'
              : '예정'}
        </Text>
        {schedule.completed ? (
          <MotionPressable
            accessibilityRole="button"
            accessibilityLabel={`${schedule.planName} 반응 ${schedule.childReaction ? '수정' : '기록'}`}
            disabled={pendingId !== null}
            accessibilityState={{ disabled: pendingId !== null }}
            onPress={onReaction}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={[typography.caption, { color: colors.onTint }]}>
              {schedule.childReaction
                ? `${childReactionLabels[schedule.childReaction]} · 수정`
                : '반응 남기기'}
            </Text>
          </MotionPressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  checkTarget: {
    minWidth: 44,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completed: { textDecorationLine: 'line-through' },
});
