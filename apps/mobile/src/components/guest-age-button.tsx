import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ActionButton } from '@/components/action-button';
import { SafeAreaView } from '@/components/safe-area-view';
import {
  ageBands,
  ageLabel,
  useGuestStore,
  type AgeBand,
} from '@/lib/guest/store';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export function GuestAgeButton() {
  const age = useGuestStore((state) => state.age);
  const selectAge = useGuestStore((state) => state.selectAge);
  const [choosingAge, setChoosingAge] = useState(false);
  const closePicker = () => setChoosingAge(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="아이 연령 선택"
        accessibilityState={{ expanded: choosingAge }}
        onPress={() => setChoosingAge(true)}
        style={({ pressed }) => [styles.ageButton, pressed && styles.pressed]}
      >
        <Text style={styles.accentText}>
          {age ? '연령 변경' : '아이 연령 선택'}
        </Text>
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={styles.accentText}
        >
          ⌄
        </Text>
      </Pressable>
      {choosingAge && (
        <AgePicker
          age={age}
          onClose={closePicker}
          onSelect={(next) => {
            selectAge(next);
            closePicker();
          }}
        />
      )}
    </>
  );
}

function AgePicker({
  age,
  onClose,
  onSelect,
}: {
  age: AgeBand | null;
  onClose(): void;
  onSelect(age: AgeBand | null): void;
}) {
  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay} edges={['top', 'left', 'right']}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <ScrollView contentContainerStyle={styles.sheetContent}>
            <View
              role="dialog"
              aria-modal
              accessibilityViewIsModal
              accessibilityLabel="아이 연령 선택"
              style={styles.choices}
            >
              <Text accessibilityRole="header" style={styles.section}>
                아이 연령 선택
              </Text>
              {[null, ...ageBands].map((option) => {
                const selected = option === age;
                const label = option ? ageLabel(option) : '선택하지 않음';
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={label}
                    onPress={() => onSelect(option)}
                    style={({ pressed }) => [
                      styles.option,
                      (selected || pressed) && styles.pressed,
                    ]}
                  >
                    <Text style={styles.body}>{label}</Text>
                    {selected && (
                      <Text accessible={false} style={styles.accentText}>
                        선택됨
                      </Text>
                    )}
                  </Pressable>
                );
              })}
              <ActionButton variant="tertiary" label="닫기" onPress={onClose} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  section: { ...typography.section, color: colors.heading },
  body: { ...typography.body, color: colors.text },
  ageButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: radius.pill,
  },
  pressed: { backgroundColor: colors.tint },
  accentText: { ...typography.label, color: colors.primary, fontWeight: '700' },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  sheetContent: { padding: spacing.xl },
  choices: { gap: spacing.xs },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
});
