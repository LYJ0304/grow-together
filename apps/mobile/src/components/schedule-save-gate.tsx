import { Image } from 'expo-image';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ActionButton } from '@/components/action-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const title = '이 일정을 내 캘린더에 저장할까요?';

export function ScheduleSaveGate({
  activity,
  time,
  onLogin,
  onSignup,
  onClose,
}: {
  activity: string;
  time: string;
  onLogin(): void;
  onSignup(): void;
  onClose(): void;
}) {
  const { width } = useWindowDimensions();
  const centered = width >= 760;

  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.overlay, centered && styles.overlayWide]}
      >
        <SafeAreaView
          edges={['bottom']}
          style={[styles.sheet, centered && styles.sheetWide]}
        >
          <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
            <View
              role="dialog"
              accessibilityViewIsModal
              aria-modal
              accessibilityLabel={title}
              style={styles.content}
            >
              <View style={styles.headingGroup}>
                <Text accessibilityRole="header" style={styles.title}>
                  {centered ? title : '이 일정을 내 캘린더에\n저장할까요?'}
                </Text>
                <Text style={styles.body}>
                  로그인하면 선택한 활동과 시간을 이어갈 수 있어요.
                </Text>
              </View>
              <View style={styles.summary}>
                <View style={styles.iconSurface}>
                  <Image
                    source={require('../../assets/images/main/calendar.svg')}
                    style={styles.icon}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
                <View style={styles.summaryText}>
                  <Text style={styles.activity}>{activity}</Text>
                  <Text style={styles.body}>{time}</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <ActionButton
                  label="로그인하고 이어서"
                  variant="primary"
                  onPress={onLogin}
                />
                <View style={styles.signup}>
                  <Text style={styles.body}>처음이신가요?</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={onSignup}
                    style={styles.textTarget}
                  >
                    <Text style={styles.signupLabel}>회원가입</Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={onClose}
                  style={styles.textTarget}
                >
                  <Text style={styles.cancel}>계속 체험하기</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.36)',
  },
  overlayWide: { justifyContent: 'center', padding: spacing.xl },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '100%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  sheetWide: { borderRadius: radius.sheet },
  scroll: { padding: spacing.xl },
  content: { gap: spacing.lg },
  headingGroup: { gap: spacing.sm },
  title: {
    ...typography.section,
    color: colors.heading,
    fontSize: 23,
    lineHeight: 32,
  },
  body: { ...typography.label, color: colors.muted },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
  iconSurface: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { width: 22, height: 22 },
  summaryText: { flex: 1, gap: spacing.xs },
  activity: { ...typography.label, color: colors.heading, fontWeight: '700' },
  actions: { gap: spacing.xs },
  signup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTarget: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupLabel: {
    ...typography.label,
    color: colors.primary,
    fontWeight: '700',
  },
  cancel: { ...typography.label, color: colors.text },
});
