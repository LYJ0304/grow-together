import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/app-header';
import { SafeAreaView } from '@/components/safe-area-view';
import {
  activityAgeLabel,
  activityCatalog,
  categories,
  generalActivity,
} from '@/lib/guest/catalog';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export function generateStaticParams(): { id: string }[] {
  return [...activityCatalog.map(({ id }) => ({ id })), { id: 'unavailable' }];
}

export default function ActivityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const activity = activityCatalog.find((item) => item.id === id);
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/activities');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <AppHeader title="놀이 탐색" onBack={back} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.frame}>
          {activity ? (
            <>
              <View style={styles.intro}>
                {activity.id === generalActivity.id && (
                  <View style={styles.graphic}>
                    <Image
                      source={require('../../../assets/images/diary-book.svg')}
                      contentFit="contain"
                      style={styles.icon}
                      accessible={false}
                    />
                  </View>
                )}
                <Text style={styles.meta}>
                  {categories[activity.category]} · {activityAgeLabel(activity)}{' '}
                  · {activity.durationMinutes}분
                </Text>
                <Text accessibilityRole="header" style={styles.heading}>
                  {activity.title}
                </Text>
                <Text style={styles.body}>{activity.summary}</Text>
                {!activity.reviewedAt && (
                  <Text style={styles.caption}>
                    개발용 놀이 예시 · 연령 적합성 및 안전성 검토 전
                  </Text>
                )}
              </View>
              <View style={styles.section}>
                <Text accessibilityRole="header" style={styles.title}>
                  준비물
                </Text>
                {activity.materials.length === 0 ? (
                  <Text style={styles.body}>
                    별도의 준비물 없이 할 수 있어요.
                  </Text>
                ) : (
                  activity.materials.map((material) => (
                    <Text key={material} style={styles.body}>
                      {material}
                    </Text>
                  ))
                )}
              </View>
              <View style={styles.section}>
                <Text accessibilityRole="header" style={styles.title}>
                  이렇게 놀아보세요
                </Text>
                {activity.steps.map((step, index) => (
                  <View key={step} style={styles.step} testID="activity-step">
                    <Text style={styles.number}>{index + 1}.</Text>
                    <Text style={[styles.body, styles.stepCopy]}>{step}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.section}>
                <Text accessibilityRole="header" style={styles.title}>
                  이 놀이를 함께하는 이유
                </Text>
                <Text style={styles.body}>{activity.purpose}</Text>
              </View>
              <View style={styles.section}>
                <Text accessibilityRole="header" style={styles.title}>
                  주의사항
                </Text>
                {activity.safetyNotes.map((note) => (
                  <Text key={note} style={styles.body}>
                    {note}
                  </Text>
                ))}
              </View>
              {activity.reviewedAt && activity.sourceReferences.length > 0 && (
                <View style={styles.section}>
                  <Text accessibilityRole="header" style={styles.title}>
                    참고 자료
                  </Text>
                  {activity.sourceReferences.map((reference) => (
                    <Link
                      key={reference}
                      href={reference as `https://${string}`}
                      style={styles.link}
                    >
                      {reference}
                    </Link>
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={styles.intro}>
              <Text accessibilityRole="header" style={styles.heading}>
                놀이를 찾을 수 없어요
              </Text>
              <Text style={styles.body}>
                주소를 확인하거나 놀이 탐색에서 다른 활동을 찾아보세요.
              </Text>
              <Link href="/activities" replace style={styles.link}>
                놀이 탐색으로 돌아가기
              </Link>
            </View>
          )}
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
    paddingBottom: spacing.section * 2,
  },
  frame: {
    width: '100%',
    maxWidth: 640,
    gap: spacing.section,
    paddingTop: spacing.lg,
  },
  intro: { gap: spacing.sm },
  heading: {
    ...typography.section,
    color: colors.heading,
    fontSize: 32,
    lineHeight: 42,
    letterSpacing: -1,
  },
  body: { ...typography.body, color: colors.text },
  caption: { ...typography.caption, color: colors.muted },
  meta: { ...typography.label, color: colors.primary, fontWeight: '700' },
  title: { ...typography.section, color: colors.heading },
  section: {
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'baseline' },
  stepCopy: { flex: 1 },
  number: { ...typography.label, color: colors.primary, fontWeight: '700' },
  graphic: {
    width: 64,
    height: 64,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { width: 32, height: 32 },
  link: {
    ...typography.label,
    fontWeight: '700',
    color: colors.primary,
    paddingVertical: spacing.md,
  },
});
