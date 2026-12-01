import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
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
import { categories, featuredActivity } from '@/lib/guest/catalog';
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

const plannerEntry = '/schedule-trial';

export default function GuestHome() {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 900 && fontScale <= 1.2;
  const age = useGuestStore((state) => state.age);
  const selectAge = useGuestStore((state) => state.selectAge);
  const [choosingAge, setChoosingAge] = useState(false);
  const activity = featuredActivity(age);
  const closePicker = () => setChoosingAge(false);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <View style={styles.header}>
            <View style={styles.brand}>
              <Image
                source={require('../../assets/images/brand/emblem.svg')}
                style={styles.emblem}
                contentFit="contain"
                accessible={false}
              />
              <Text style={styles.wordmark}>같이 키우기</Text>
            </View>
            <Link href="/login" push style={styles.link}>
              로그인
            </Link>
          </View>
          <View style={styles.intro}>
            <Text
              accessibilityRole="header"
              style={[styles.headline, wide && styles.wideHeadline]}
            >
              작은 놀이로 채우는{'\n'}소중한 하루.
            </Text>
            <View style={styles.ageRow}>
              <Text style={styles.body}>
                {age
                  ? `선택한 연령 · ${ageLabel(age)}`
                  : '연령을 아직 선택하지 않았어요.'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="아이 연령 선택"
                accessibilityState={{ expanded: choosingAge }}
                onPress={() => setChoosingAge(true)}
                style={({ pressed }) => [
                  styles.ageButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.accentText}>
                  {age ? '연령 변경' : '아이 연령 선택'}
                </Text>
              </Pressable>
            </View>
          </View>
          <View style={[styles.content, wide && styles.columns]}>
            <View style={styles.featured}>
              <Text accessibilityRole="header" style={styles.section}>
                함께할 놀이
              </Text>
              <View style={styles.featureBody}>
                <View style={styles.graphic}>
                  <Image
                    source={require('../../assets/images/diary-book.svg')}
                    style={styles.book}
                    contentFit="contain"
                    accessible={false}
                  />
                  <Text style={styles.meta}>
                    {categories[activity.category]} · {activity.durationMinutes}
                    분
                  </Text>
                </View>
                <Text accessibilityRole="header" style={styles.activityTitle}>
                  {activity.title}
                </Text>
                <Text accessibilityLiveRegion="polite" style={styles.body}>
                  {activity.summary}
                </Text>
                <Text style={styles.note}>
                  개발용 놀이 예시 · 연령 적합성 및 안전성 검토 전
                </Text>
              </View>
            </View>
            <View style={[styles.planner, wide && styles.plannerWide]}>
              <Text accessibilityRole="header" style={styles.section}>
                오늘의 하루를 만들어 볼까요?
              </Text>
              <Text style={styles.body}>
                예시 활동과 시간을 골라 간단한 일정을 만들어 보세요.
              </Text>
              <ActionButton
                variant="primary"
                label="일정 체험하기"
                onPress={() => router.push(plannerEntry)}
              />
            </View>
          </View>
          <View style={styles.footer}>
            <Link href="/preview" push style={styles.link}>
              서비스 미리보기
            </Link>
            <Link href="/signup" push style={styles.link}>
              회원가입
            </Link>
          </View>
        </View>
      </ScrollView>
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
    </SafeAreaView>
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
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  frame: { width: '100%', maxWidth: 940, gap: spacing.section },
  header: {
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
  intro: { gap: spacing.md, paddingTop: spacing.sm },
  headline: {
    ...typography.section,
    color: colors.heading,
    fontSize: 34,
    lineHeight: 43,
    letterSpacing: -1,
  },
  wideHeadline: { fontSize: 50, lineHeight: 61 },
  body: { ...typography.body, color: colors.text },
  ageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.md,
  },
  ageButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: radius.sm,
  },
  pressed: { backgroundColor: colors.tint },
  accentText: { ...typography.label, color: colors.primary, fontWeight: '700' },
  content: { gap: spacing.section },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.section * 2,
  },
  featured: { flex: 1, minWidth: 0, gap: spacing.md },
  section: { ...typography.section, color: colors.heading },
  featureBody: { gap: spacing.sm },
  graphic: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
  },
  book: { width: 40, height: 40 },
  meta: { ...typography.label, color: colors.onTint, flexShrink: 1 },
  activityTitle: {
    ...typography.section,
    color: colors.heading,
    fontSize: 24,
    lineHeight: 32,
  },
  note: { ...typography.caption, color: colors.muted },
  planner: {
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  plannerWide: { width: '37%' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg },
  link: {
    ...typography.label,
    fontWeight: '700',
    color: colors.primary,
    minHeight: 44,
    paddingVertical: spacing.sm,
  },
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
