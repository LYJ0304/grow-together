import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/action-button';
import { AppHeader } from '@/components/app-header';
import { SafeAreaView } from '@/components/safe-area-view';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const schedule = [
  { time: '09:00', activity: '아침 그림책 읽기' },
  { time: '14:00', activity: '감각 놀이' },
];

export default function ServicePreview() {
  return (
    <SafeAreaView style={styles.screen}>
      <AppHeader
        title="같이 키우기 둘러보기"
        onBack={() => router.dismissTo('/welcome')}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>
            매일의 육아를{'\n'}조금 더 가볍게.
          </Text>
          <Text style={styles.body}>
            같이 키우기에서 할 수 있는 일이에요. 아래 내용은 모두 예시예요.
          </Text>
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            우리 아이에게 맞는 하루
          </Text>
          <Text style={styles.body}>
            아이의 성장에 맞춰 활동과 일정을 추천해요.
          </Text>
          <View style={styles.sample}>
            {schedule.map(({ time, activity }) => (
              <View key={time} style={styles.scheduleRow}>
                <Text style={styles.time}>{time}</Text>
                <Text style={styles.activity}>{activity}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            잊고 싶지 않은 성장의 순간
          </Text>
          <Text style={styles.body}>
            사진과 짧은 메모로 육아 일기를 남겨요.
          </Text>
          <View style={styles.sample}>
            <Text style={styles.time}>오늘의 일기</Text>
            <Text style={styles.body}>
              오늘은 그림책을 읽으며 함께 웃었다. 작지만 소중한 하루였다.
            </Text>
          </View>
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            혼자 고민하지 않는 육아
          </Text>
          <Text style={styles.body}>
            육아에 관한 궁금증을 AI에게 물어보세요.
          </Text>
          <Text style={[styles.body, styles.bubble]}>
            아이와 집에서 할 수 있는 놀이에는 어떤 것들이 있을까요?
          </Text>
          <Text style={[styles.body, styles.sample]}>
            좋아하는 그림책에서 동물을 찾아 소리를 함께 흉내 내 보세요.
          </Text>
        </View>
        <ActionButton
          label="같이 키우기 시작하기"
          variant="primary"
          onPress={() => router.push('/signup')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg + spacing.sm,
    paddingBottom: spacing.section,
    gap: spacing.section,
  },
  section: { gap: spacing.sm },
  heading: {
    ...typography.section,
    color: colors.heading,
    fontSize: 32,
    lineHeight: 42,
  },
  title: { ...typography.section, color: colors.heading },
  body: { ...typography.body, color: colors.text },
  sample: {
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.lg,
  },
  time: { ...typography.caption, color: colors.primary },
  activity: { ...typography.body, flex: 1, color: colors.heading },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
});
