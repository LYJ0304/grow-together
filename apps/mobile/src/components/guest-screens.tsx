import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from '@/components/safe-area-view';
import { ActionButton } from '@/components/action-button';
import { DateSelection } from '@/components/onboarding/date-field';
import { diaryDateKey, parseDiaryDate } from '@/lib/diary-date';
import { useGuestFlow, type GuestIntent } from '@/lib/guest-flow';
import { colors } from '@/theme/colors';
import { useAuth } from './auth-provider';
import { FLOATING_TAB_BAR_SPACE } from './floating-tab-bar';

function GuestPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { notice } = useAuth();
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {notice ? (
          <Text accessibilityRole="alert" style={styles.text}>
            {notice}
          </Text>
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function useLoginPrompt() {
  const [request, setRequest] = useState<{
    intent: GuestIntent;
    reason: string;
  }>();
  const prompt = request && (
    <View style={styles.card} testID="guest-login-prompt">
      <Text accessibilityRole="alert" style={styles.text}>
        {request.reason}
      </Text>
      <ActionButton
        label="로그인"
        variant="primary"
        onPress={() => {
          useGuestFlow.setState({ intent: request.intent });
          setRequest(undefined);
          router.push('/login');
        }}
      />
      <ActionButton
        label="계속 둘러보기"
        variant="tertiary"
        onPress={() => setRequest(undefined)}
      />
    </View>
  );
  return {
    requestLogin: (intent: GuestIntent, reason: string) =>
      setRequest({ intent, reason }),
    prompt,
  };
}

export function GuestHome() {
  return (
    <GuestPage title="같이 키우기">
      <Text style={styles.text}>
        일정과 일기를 먼저 둘러보세요. 내 기록은 로그인 후 확인하고 저장할 수
        있어요.
      </Text>
      <ActionButton
        label="캘린더 둘러보기"
        variant="primary"
        onPress={() => router.navigate('/calendar')}
      />
      <ActionButton
        label="일기 써보기"
        onPress={() =>
          router.push({ pathname: '/diary', params: { mode: 'create' } })
        }
      />
    </GuestPage>
  );
}

export function GuestCalendar() {
  const {
    date: param,
    add,
    recommend,
  } = useLocalSearchParams<{
    date?: string;
    add?: string;
    recommend?: string;
  }>();
  const [date, setDate] = useState(() =>
    diaryDateKey(parseDiaryDate(param) ?? new Date()),
  );
  const [selecting, setSelecting] = useState(false);
  const { requestLogin, prompt } = useLoginPrompt();
  const schedule = (action: 'add' | 'recommend') =>
    requestLogin(
      {
        pathname: '/calendar',
        params:
          action === 'add'
            ? { date, add: 'true' }
            : { date, recommend: 'true' },
      },
      action === 'add'
        ? '내 일정에 추가하려면 로그인해 주세요.'
        : '활동을 추천받으려면 로그인해 주세요.',
    );
  useEffect(() => {
    if (add === 'true' || recommend === 'true') {
      schedule(add === 'true' ? 'add' : 'recommend');
      router.setParams({ add: '', recommend: '' });
    }
  });
  return (
    <GuestPage title="캘린더">
      <ActionButton
        label={`날짜 선택 · ${date}`}
        onPress={() => setSelecting(true)}
      />
      {selecting && (
        <DateSelection
          label="날짜 선택"
          value={date}
          onCancel={() => setSelecting(false)}
          onDismiss={() => setSelecting(false)}
          onConfirm={(value) => {
            setDate(value);
            setSelecting(false);
          }}
        />
      )}
      <View style={styles.card}>
        <Text style={styles.text}>예시 일정 · 그림책 함께 읽기</Text>
        <Text style={styles.text}>
          예시 일기 · 그림책 속 동물 소리를 따라 했어요.
        </Text>
      </View>
      <ActionButton
        label="일기 써보기"
        variant="primary"
        onPress={() =>
          router.push({ pathname: '/diary', params: { date, mode: 'create' } })
        }
      />
      <ActionButton label="일정 추가" onPress={() => schedule('add')} />
      <ActionButton label="활동 추천" onPress={() => schedule('recommend')} />
      {prompt}
    </GuestPage>
  );
}

export function GuestDiary() {
  const { date: param } = useLocalSearchParams<{ date?: string }>();
  const draft = useGuestFlow((state) => state.draft);
  const date = diaryDateKey(
    parseDiaryDate(param) ?? parseDiaryDate(draft?.date) ?? new Date(),
  );
  const current = draft?.date === date ? draft : { date, note: '', body: '' };
  const { requestLogin, prompt } = useLoginPrompt();
  return (
    <GuestPage title="일기 써보기">
      <Text style={styles.text}>{date}</Text>
      <Text style={styles.text}>
        초안은 이 앱 세션에만 남아요. 앱을 종료하거나 웹을 새로고침하면
        사라져요.
      </Text>
      <Text style={styles.text}>메모</Text>
      <TextInput
        accessibilityLabel="메모"
        multiline
        maxLength={1000}
        style={styles.field}
        value={current.note}
        onChangeText={(note) =>
          useGuestFlow.setState({ draft: { ...current, note } })
        }
      />
      <Text style={styles.text}>본문</Text>
      <TextInput
        accessibilityLabel="본문"
        multiline
        maxLength={1000}
        style={[styles.field, styles.body]}
        value={current.body}
        onChangeText={(body) =>
          useGuestFlow.setState({ draft: { ...current, body } })
        }
      />
      <ActionButton
        label="로그인하고 저장 준비"
        variant="primary"
        onPress={() =>
          requestLogin(
            { pathname: '/diary', params: { date, mode: 'create' } },
            '내 일기로 저장하려면 로그인해 주세요. 로그인한 뒤 내용을 확인하고 저장할 수 있어요.',
          )
        }
      />
      {prompt}
      {current.note || current.body ? (
        <ActionButton
          label="체험 초안 비우기"
          variant="tertiary"
          onPress={() => useGuestFlow.setState({ draft: null })}
        />
      ) : null}
      <ActionButton
        label="캘린더로 돌아가기"
        variant="tertiary"
        onPress={() =>
          router.dismissTo({ pathname: '/calendar', params: { date } })
        }
      />
    </GuestPage>
  );
}

export function GuestChat() {
  const { requestLogin, prompt } = useLoginPrompt();
  return (
    <GuestPage title="상담">
      <Text style={styles.text}>육아 중 궁금한 점을 질문할 수 있어요.</Text>
      <ActionButton
        label="상담 시작"
        variant="primary"
        onPress={() =>
          requestLogin(
            { pathname: '/chat' },
            '상담을 시작하려면 로그인해 주세요.',
          )
        }
      />
      {prompt}
    </GuestPage>
  );
}

export function GuestMyPage() {
  const { client, status } = useAuth();
  const { requestLogin, prompt } = useLoginPrompt();
  const open = (path: '/login' | '/signup') => {
    useGuestFlow.setState({ intent: null });
    router.push(path);
  };
  return (
    <GuestPage title="마이">
      <Text style={styles.text}>
        로그인하면 내 일정과 일기를 확인할 수 있어요.
      </Text>
      {status === 'restoreError' && (
        <ActionButton
          label="세션 다시 확인"
          onPress={() => void client.restore()}
        />
      )}
      <ActionButton
        label="로그인"
        variant="primary"
        onPress={() => open('/login')}
      />
      <ActionButton label="회원가입" onPress={() => open('/signup')} />
      <ActionButton
        label="아이 정보 등록"
        onPress={() =>
          requestLogin(
            { pathname: '/children' },
            '아이 정보를 저장하려면 로그인해 주세요.',
          )
        }
      />
      {prompt}
    </GuestPage>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { gap: 16, padding: 24, paddingBottom: FLOATING_TAB_BAR_SPACE + 24 },
  title: { color: colors.heading, fontSize: 26, fontWeight: '700' },
  text: { color: colors.text, fontSize: 16, lineHeight: 24 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  field: {
    color: colors.text,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 64,
    padding: 12,
    textAlignVertical: 'top',
  },
  body: { minHeight: 160 },
});
