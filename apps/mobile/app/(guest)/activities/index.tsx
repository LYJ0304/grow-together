import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ActionButton } from '@/components/action-button';
import { GuestAgeButton } from '@/components/guest-age-button';
import { GuestHeader } from '@/components/guest-header';
import { SafeAreaView } from '@/components/safe-area-view';
import {
  activityAgeLabel,
  categories,
  filterActivities,
  type Activity,
  type ActivityFilters,
} from '@/lib/guest/catalog';
import { ageLabel, useGuestStore } from '@/lib/guest/store';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const categoryOptions = Object.entries(categories) as [
  Activity['category'],
  string,
][];
const durationOptions = [
  [null, '시간 전체'],
  ['up-to-five', '5분 이내'],
  ['six-plus', '6분 이상'],
] as const;

export default function ActivityExplorer() {
  const { width, fontScale } = useWindowDimensions();
  const grid = width >= 760 && fontScale <= 1.2;
  const age = useGuestStore((state) => state.age);
  const [category, setCategory] = useState<Activity['category'] | null>(null);
  const [duration, setDuration] = useState<ActivityFilters['duration']>(null);
  const results = filterActivities({ age, category, duration });

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <GuestHeader />
          <View style={styles.intro}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.dismissTo('/explore')}
              style={styles.back}
            >
              <Text style={styles.backLabel}>오늘로 돌아가기</Text>
            </Pressable>
            <Text
              accessibilityRole="header"
              style={[styles.heading, grid && styles.headingWide]}
            >
              놀이 탐색
            </Text>
            <View style={styles.ageRow}>
              <Text style={styles.body}>
                {age
                  ? `선택한 연령 · ${ageLabel(age)}`
                  : '전체 연령의 놀이를 둘러보고 있어요.'}
              </Text>
              <GuestAgeButton />
            </View>
          </View>
          <View style={styles.filters}>
            <View style={styles.options} aria-label="활동 카테고리">
              <FilterOption
                label="전체"
                selected={category === null}
                onPress={() => setCategory(null)}
              />
              {categoryOptions.map(([value, label]) => (
                <FilterOption
                  key={value}
                  label={label}
                  selected={category === value}
                  onPress={() => setCategory(value)}
                />
              ))}
            </View>
            <View style={styles.options} aria-label="소요 시간">
              {durationOptions.map(([value, label]) => (
                <FilterOption
                  key={label}
                  label={label}
                  selected={duration === value}
                  onPress={() => setDuration(value)}
                />
              ))}
            </View>
          </View>
          <View style={styles.results}>
            <Text accessibilityLiveRegion="polite" style={styles.caption}>
              놀이 {results.length}개
            </Text>
            {results.length > 0 ? (
              <View style={[styles.cards, grid && styles.grid]}>
                {results.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    grid={grid}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.empty}>
                <Text accessibilityRole="header" style={styles.title}>
                  조건에 맞는 놀이가 없어요
                </Text>
                <Text style={styles.body}>
                  카테고리와 시간 필터를 초기화하거나 연령을 바꿔 보세요.
                </Text>
                <ActionButton
                  label="필터 초기화"
                  variant="secondary"
                  onPress={() => {
                    setCategory(null);
                    setDuration(null);
                  }}
                />
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FilterOption({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.filter,
        (selected || pressed) && styles.filterSelected,
      ]}
    >
      <Text style={[styles.filterLabel, selected && styles.selectedLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ActivityCard({
  activity,
  grid,
}: {
  activity: Activity;
  grid: boolean;
}) {
  return (
    <Link
      href={{ pathname: '/activities/[id]', params: { id: activity.id } }}
      push
      asChild
    >
      <Pressable
        accessibilityRole="link"
        testID="activity-card"
        style={grid ? styles.cardWide : styles.card}
      >
        <Text style={styles.category}>{categories[activity.category]}</Text>
        <Text style={styles.title}>{activity.title}</Text>
        <Text style={styles.body}>{activity.summary}</Text>
        <Text style={styles.caption}>
          {activityAgeLabel(activity)} · {activity.durationMinutes}분
          {activity.reviewedAt ? '' : ' · 검토 전 예시'}
        </Text>
      </Pressable>
    </Link>
  );
}

const card = {
  gap: spacing.sm,
  padding: spacing.lg,
  backgroundColor: colors.surface,
  borderRadius: radius.md,
  borderColor: colors.border,
  borderWidth: 1,
} as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  frame: { width: '100%', maxWidth: 840, gap: spacing.section },
  intro: { gap: spacing.md, paddingTop: spacing.sm },
  heading: {
    ...typography.section,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -1,
    color: colors.heading,
  },
  back: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  backLabel: { ...typography.label, color: colors.primary, fontWeight: '700' },
  headingWide: { fontSize: 46, lineHeight: 56 },
  body: { ...typography.body, color: colors.text },
  caption: { ...typography.caption, color: colors.muted },
  ageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filters: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  filterSelected: { backgroundColor: colors.tint, borderColor: colors.primary },
  filterLabel: { ...typography.label, color: colors.text },
  selectedLabel: { color: colors.onTint, fontWeight: '700' },
  results: { gap: spacing.sm },
  cards: { gap: spacing.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card,
  cardWide: { ...card, width: '49%' },
  category: { ...typography.caption, fontWeight: '700', color: colors.primary },
  title: { ...typography.section, color: colors.heading },
  empty: {
    gap: spacing.md,
    paddingVertical: spacing.xl,
    alignItems: 'flex-start',
  },
});
