import { useState } from 'react';
import {
  Modal,
  Keyboard,
  Platform,
  type KeyDownEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  signupDocuments,
  type SignupConsent,
  type SignupDocument,
} from '../lib/features/auth/signup-consent';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { SafeAreaView } from './safe-area-view';
import { ActionButton } from './action-button';
import type { AuthFormErrors } from '../lib/features/auth/form-validation';

export function SignupConsentFields({
  value,
  errors,
  disabled,
  onChange,
}: {
  value: SignupConsent;
  errors: AuthFormErrors;
  disabled: boolean;
  onChange(key: keyof SignupConsent, accepted: boolean): void;
}) {
  const [document, setDocument] = useState<SignupDocument | null>(null);
  // Let Modal finish dismissal and restore focus before reusing the form.
  const [documentOpen, setDocumentOpen] = useState(false);
  const openDocument = (kind: SignupDocument) => {
    Keyboard.dismiss();
    setDocument(kind);
    setDocumentOpen(true);
  };
  const selected = document ? signupDocuments[document] : null;
  return (
    <View style={styles.group}>
      {(['terms', 'privacy'] as const).map((kind) => {
        const key = kind === 'terms' ? 'termsAccepted' : 'privacyAccepted';
        const label = `[필수] ${kind === 'terms' ? '이용약관' : '개인정보 수집·이용'}에 동의합니다`;
        const keyboardProps =
          Platform.OS === 'web'
            ? {
                onKeyDown: (event: KeyDownEvent) => {
                  if (event.nativeEvent.key !== ' ') return;
                  event.preventDefault();
                  if (
                    !disabled &&
                    !('repeat' in event.nativeEvent && event.nativeEvent.repeat)
                  )
                    onChange(key, !value[key]);
                },
              }
            : {};
        return (
          <View key={kind}>
            <View style={styles.row}>
              <Pressable
                accessibilityRole="checkbox"
                aria-checked={value[key]}
                {...keyboardProps}
                accessibilityLabel={label}
                accessibilityState={{ checked: value[key], disabled }}
                disabled={disabled}
                onPress={() => onChange(key, !value[key])}
                style={({ pressed }) => [
                  styles.checkTarget,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.box, value[key] && styles.checked]}>
                  {value[key] ? <View style={styles.checkMark} /> : null}
                </View>
                <Text style={styles.label}>{label}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${signupDocuments[kind].title} 보기`}
                disabled={disabled}
                onPress={() => openDocument(kind)}
                style={({ pressed }) => [
                  styles.linkTarget,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.link}>보기</Text>
              </Pressable>
            </View>
            {errors[key] ? (
              <Text accessibilityLiveRegion="polite" style={styles.error}>
                {errors[key]}
              </Text>
            ) : null}
          </View>
        );
      })}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => openDocument('policy')}
        style={({ pressed }) => [styles.policy, pressed && styles.pressed]}
      >
        <Text style={styles.link}>개인정보 처리방침 보기</Text>
      </Pressable>
      {selected ? (
        <Modal
          visible={documentOpen}
          transparent
          animationType="none"
          onRequestClose={() => setDocumentOpen(false)}
        >
          <SafeAreaView style={styles.overlay}>
            <View
              style={styles.panel}
              role="dialog"
              aria-modal
              accessibilityViewIsModal
              accessibilityLabel={selected.title}
            >
              <Text accessibilityRole="header" style={styles.title}>
                {selected.title}
              </Text>
              <Text style={styles.caption}>
                검토용 초안 · {selected.version} · 시행일 미정
              </Text>
              <ScrollView
                style={styles.document}
                contentContainerStyle={styles.documentContent}
              >
                <Text style={styles.body}>{selected.content}</Text>
              </ScrollView>
              <ActionButton
                label="닫기"
                variant="tertiary"
                onPress={() => setDocumentOpen(false)}
              />
            </View>
          </SafeAreaView>
        </Modal>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  group: { gap: spacing.xs, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  checkTarget: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: spacing.sm,
  },
  box: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkMark: {
    width: 6,
    height: 10,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.surface,
    transform: [{ rotate: '45deg' }],
    marginBottom: 3,
  },
  label: { ...typography.caption, color: colors.text, flex: 1 },
  linkTarget: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.sm,
  },
  link: {
    ...typography.caption,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  policy: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    borderRadius: spacing.sm,
  },
  pressed: { backgroundColor: colors.tint },
  error: { ...typography.caption, color: colors.danger },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '100%',
    alignSelf: 'center',
    flexShrink: 1,
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: spacing.lg,
    backgroundColor: colors.surface,
  },
  title: { ...typography.section, color: colors.heading },
  caption: { ...typography.caption, color: colors.muted },
  document: { flexShrink: 1 },
  documentContent: { paddingBottom: spacing.lg },
  body: { ...typography.body, color: colors.text },
});
