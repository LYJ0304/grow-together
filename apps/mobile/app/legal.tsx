import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { AppHeader } from '@/components/app-header';
import { SafeAreaView } from '@/components/safe-area-view';
import { signupDocuments } from '@/lib/features/auth/signup-consent';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function LegalDraft() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  if (kind !== 'terms' && kind !== 'policy') return <Redirect href="/login" />;
  const document = signupDocuments[kind];
  return (
    <SafeAreaView style={styles.screen}>
      <AppHeader
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/login')
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {document.title}
        </Text>
        <Text style={styles.caption}>
          검토용 초안 · {document.version} · 시행일 미정
        </Text>
        <Text style={styles.body}>{document.content}</Text>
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
    gap: spacing.md,
  },
  title: { ...typography.section, color: colors.heading },
  caption: { ...typography.caption, color: colors.muted },
  body: { ...typography.body, color: colors.text },
});
