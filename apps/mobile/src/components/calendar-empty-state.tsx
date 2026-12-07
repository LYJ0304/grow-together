import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

// Used only after a successful empty query, never for loading or failed reads.
export function CalendarEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View testID="calendar-empty-state" style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.xs },
  title: { ...typography.body, color: colors.text },
  description: { ...typography.caption, color: colors.muted },
});
