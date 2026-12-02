import { StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

export const homeActivityStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  name: { ...typography.body, fontWeight: '500', flexShrink: 1 },
  meta: { ...typography.caption, color: colors.muted, flexShrink: 1 },
});
