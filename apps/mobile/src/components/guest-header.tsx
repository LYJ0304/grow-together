import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export function GuestHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <View style={styles.brand}>
          <Image
            source={require('../../assets/images/brand/emblem.svg')}
            style={styles.emblem}
            contentFit="contain"
            accessible={false}
          />
          <Text style={styles.wordmark}>같이 키우기</Text>
        </View>
        <Link href="/login" push style={styles.login}>
          로그인
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  emblem: { width: 32, height: 32 },
  wordmark: {
    fontFamily: 'Jua',
    fontSize: 26,
    color: colors.brand,
    flexShrink: 1,
  },
  login: {
    ...typography.label,
    fontWeight: '700',
    color: colors.primary,
    paddingVertical: spacing.md,
  },
});
