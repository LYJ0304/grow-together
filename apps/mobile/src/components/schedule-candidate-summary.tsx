import { StyleSheet, Text, View } from 'react-native';
import type { ScheduleCandidate } from '@/lib/features/todo/types';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export function ScheduleCandidateSummary({
  candidate,
}: {
  candidate: ScheduleCandidate;
}) {
  return (
    <View style={styles.summary}>
      <Text style={styles.time}>
        {candidate.scheduledTime.slice(0, 5)} · {candidate.durationMinutes}분
      </Text>
      <Text accessibilityRole="header" style={styles.title}>
        {candidate.planName}
      </Text>
      {candidate.content ? (
        <Text style={styles.body}>{candidate.content}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.xs },
  time: { ...typography.body, color: colors.muted },
  title: { ...typography.body, fontWeight: '700', color: colors.heading },
  body: { ...typography.body, color: colors.text },
});
