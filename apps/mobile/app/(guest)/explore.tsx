import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { diaryDateKey } from '@/lib/diary-date';
import { trialActivities } from '@/lib/schedule-trial';
import { HomeDayHeader } from '@/components/home-day-header';
import { homeActivityStyles } from '@/components/home-activity-styles';
import { ActionButton } from '@/components/action-button';
import { SafeAreaView } from '@/components/safe-area-view';
import { categories, featuredActivity } from '@/lib/guest/catalog';
import { ageLabel, useGuestStore } from '@/lib/guest/store';
import { GuestAgeButton } from '@/components/guest-age-button';
import { GuestHeader } from '@/components/guest-header';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const plannerEntry = '/schedule-trial';

export default function GuestHome() {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 900 && fontScale <= 1.2;
  const age = useGuestStore((state) => state.age);
  const activity = featuredActivity(age);
  const preview = useGuestStore((state) => state.preview);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          <GuestHeader />
          <View style={styles.intro}>
            <HomeDayHeader date={diaryDateKey(new Date())} />
            <Text accessibilityRole="header" style={styles.example}>
              {preview ? '체험한 하루' : '하루 예시'}
            </Text>
            <Text style={styles.body}>
              {preview
                ? '체험에서 담은 놀이와 한 줄 일기를 여기서 다시 볼 수 있어요.'
                : '놀이 시간을 정하고, 함께한 순간을 남기고, 궁금한 점을 물어볼 수 있어요.'}
            </Text>
          </View>
          <View style={styles.daySection}>
            <View style={styles.sectionHeader} testID="guest-activity-header">
              <Text accessibilityRole="header" style={styles.section}>
                오늘의 활동
              </Text>
              <Link href="/activities" push style={styles.link}>
                놀이 찾아보기
              </Link>
            </View>
            <View style={styles.schedule}>
              {preview && !preview.activity && (
                <Text style={styles.filterStatus}>일정 예시</Text>
              )}
              {preview?.activity ? (
                <View style={[homeActivityStyles.row, styles.sampleRow]}>
                  <View style={homeActivityStyles.copy}>
                    <Text style={styles.sampleTime}>
                      체험 일정 · {preview.when}
                    </Text>
                    <Text style={[homeActivityStyles.name, styles.sampleName]}>
                      {preview.activity.title}
                    </Text>
                    <Text style={homeActivityStyles.meta}>
                      {preview.activity.durationMinutes}분 ·{' '}
                      {categories[preview.activity.category]}
                    </Text>
                  </View>
                </View>
              ) : (
                [
                  { time: '09:00', activity: trialActivities.book },
                  { time: '14:00', activity: trialActivities.sounds },
                ].map(({ time, activity: example }) => (
                  <View
                    key={time}
                    style={[homeActivityStyles.row, styles.sampleRow]}
                  >
                    <Text style={styles.sampleTime}>{time}</Text>
                    <View style={homeActivityStyles.copy}>
                      <Text
                        style={[homeActivityStyles.name, styles.sampleName]}
                      >
                        {example.title}
                      </Text>
                      <Text style={homeActivityStyles.meta}>
                        {example.durationMinutes}분 · {example.category}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
            <ActionButton
              variant="primary"
              label="일정 만들어보기"
              onPress={() => router.push(plannerEntry)}
            />
          </View>
          <View style={styles.daySection}>
            <Text accessibilityRole="header" style={styles.section}>
              오늘의 순간
            </Text>
            {preview && !preview.diary && (
              <Text style={styles.filterStatus}>일기 예시</Text>
            )}
            <View style={styles.moment}>
              <Image
                source={require('../../assets/images/diary-book.svg')}
                style={styles.momentIcon}
                contentFit="contain"
                accessible={false}
              />
              <Text style={[styles.body, styles.momentCopy]}>
                {preview?.diary ||
                  '그림책을 읽다가 고양이 소리를 따라 했다. 같이 웃으며 책장을 한 장 더 넘겼다.'}
              </Text>
            </View>
          </View>
          <View style={styles.daySection}>
            <Text accessibilityRole="header" style={styles.section}>
              하루 대화
            </Text>
            <Text style={styles.body}>
              “아이가 동물 소리를 따라 해요. 다음에는 어떤 놀이를 더 해볼까요?”
            </Text>
            <Link href="/login" push style={styles.link}>
              로그인하고 질문하기
            </Link>
          </View>
          <View style={styles.content}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIntro}>
                <Text accessibilityRole="header" style={styles.section}>
                  함께할 놀이
                </Text>
                <Text style={styles.filterStatus}>
                  {age
                    ? `선택한 연령 · ${ageLabel(age)}`
                    : '연령을 아직 선택하지 않았어요.'}
                </Text>
              </View>
              <GuestAgeButton />
            </View>
            <View style={[styles.featured, wide && styles.featuredWide]}>
              <View style={styles.featureBody}>
                <Text style={[styles.meta, !wide && styles.metaMobile]}>
                  {categories[activity.category]} · {activity.durationMinutes}분
                </Text>
                <Text
                  accessibilityRole="header"
                  style={[
                    styles.activityTitle,
                    wide && styles.activityTitleWide,
                  ]}
                >
                  {activity.title}
                </Text>
                <Text accessibilityLiveRegion="polite" style={styles.body}>
                  {activity.summary}
                </Text>
              </View>
              {fontScale <= 1.2 && (
                <View
                  style={[styles.graphic, wide && styles.graphicWide]}
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                >
                  <View style={styles.graphicPlate}>
                    <Image
                      source={
                        activity.id === 'picture-book'
                          ? require('../../assets/images/diary-book.svg')
                          : require('../../assets/images/brand/emblem.svg')
                      }
                      style={styles.book}
                      contentFit="contain"
                      accessible={false}
                    />
                  </View>
                </View>
              )}
            </View>
            <Text style={styles.note}>
              개발용 놀이 예시 · 연령 적합성 및 안전성 검토 전
            </Text>
          </View>
          <View style={styles.footer}>
            <Link href="/preview" push style={styles.link}>
              서비스 미리보기
            </Link>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  frame: { width: '100%', maxWidth: 560, gap: spacing.xl },
  intro: { gap: spacing.xs, paddingTop: spacing.sm },
  example: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  daySection: { gap: spacing.sm },
  schedule: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  sampleRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sampleTime: {
    ...typography.label,
    color: colors.primary,
    minWidth: 44,
    textAlign: 'center',
  },
  sampleName: { color: colors.heading },
  moment: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
  momentIcon: { width: 24, height: 24 },
  momentCopy: { flex: 1 },
  body: { ...typography.body, color: colors.text },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionIntro: { flexShrink: 1, gap: spacing.xs },
  filterStatus: { ...typography.caption, color: colors.muted },
  content: { gap: spacing.md },
  featured: {
    backgroundColor: colors.tint,
    borderRadius: radius.sheet,
    padding: spacing.xl,
    gap: spacing.lg,
    position: 'relative',
  },
  featuredWide: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.section * 1.5,
    gap: spacing.section * 2,
  },
  section: { ...typography.section, color: colors.heading },
  featureBody: { gap: spacing.sm, flex: 1, minWidth: 0 },
  graphic: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.xl,
    width: 42,
    height: 42,
  },
  graphicWide: {
    position: 'relative',
    top: 0,
    right: 0,
    width: '24%',
    maxWidth: 176,
    height: 'auto',
    aspectRatio: 1,
  },
  graphicPlate: {
    flex: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  book: { width: '56%', height: '56%' },
  meta: { ...typography.caption, color: colors.onTint, fontWeight: '700' },
  metaMobile: { minHeight: 30, paddingRight: 54 },
  activityTitle: {
    ...typography.section,
    color: colors.heading,
    fontSize: 24,
    lineHeight: 32,
  },
  activityTitleWide: { fontSize: 36, lineHeight: 45 },
  note: { ...typography.caption, color: colors.muted },
  footer: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg },
  link: {
    ...typography.label,
    fontWeight: '700',
    color: colors.primary,
    minHeight: 44,
    paddingVertical: spacing.sm,
  },
});
