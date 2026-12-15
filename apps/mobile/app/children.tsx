import { ReservedMessage } from '@/components/reserved-message';
import { ChildGenderField } from '../src/components/child-gender-field';
import { AppHeader } from '../src/components/app-header';
import {
  DateField,
  type DateFieldHandle,
} from '../src/components/onboarding/date-field';
import { localDate } from '../src/lib/onboarding';
import { ActionButton } from '../src/components/action-button';
import { editorial } from '../src/theme/editorial';
import { colors } from '../src/theme/colors';
import { typography } from '../src/components/typography';
import { router, usePreventRemove } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area-view';
import { useAuth } from '../src/components/auth-provider';
import {
  childGenderLabels,
  childWarnings,
  type ChildGender,
  validateChildProfile,
  type ChildProfileErrors,
} from '../src/lib/child-profile';
import { ApiError } from '../src/lib/api/errors';
import { createChildApi } from '../src/lib/features/child/childApi';
import { useChildProfile } from '../src/lib/use-child-profile';
export default function ChildrenScreen() {
  const { accountKey, epoch } = useAuth();
  return <ChildrenEditor key={`${epoch}:${accountKey}`} />;
}
function ChildrenEditor() {
  const profile = useChildProfile();
  const { client, epoch } = useAuth();
  const api = createChildApi(client);
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState<ChildGender>();
  const [errors, setErrors] = useState<ChildProfileErrors>({});
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [leaveAction, setLeaveAction] = useState<(() => void) | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const pending = useRef(false);
  const nameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const birthdayInput = useRef<DateFieldHandle>(null);
  const dirty =
    editing &&
    (name !== (profile.data?.name ?? '') ||
      birthday !== (profile.data?.birthday ?? '') ||
      gender !== profile.data?.gender);
  const current = () =>
    client.getSnapshot().epoch === epoch &&
    client.getSnapshot().accountKey === profile.accountKey;
  usePreventRemove(dirty || saving, ({ repeat }) => {
    if (!pending.current) setLeaveAction(() => repeat);
  });
  useEffect(() => {
    if (discarding && !dirty && !saving) leaveAction?.();
  }, [discarding, dirty, saving, leaveAction]);
  useEffect(() => {
    if (Platform.OS !== 'web' || (!dirty && !saving)) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saving]);
  const edit = () => {
    setCreating(!profile.data);
    setConflict(false);
    setName(profile.data?.name ?? '');
    setBirthday(profile.data?.birthday ?? '');
    setGender(profile.data?.gender);
    setErrors({});
    setNotice('');
    setEditing(true);
  };
  const cancel = () => {
    setConflict(false);
    setEditing(false);
    setErrors({});
    setNotice('');
  };
  const save = async () => {
    if (
      pending.current ||
      conflict ||
      !profile.accountKey ||
      !profile.isSuccess
    )
      return;
    const nextErrors = validateChildProfile({ name, birthday });
    setErrors(nextErrors.name ? { name: nextErrors.name } : nextErrors);
    if (nextErrors.name) {
      nameInput.current?.focus();
      return;
    }
    if (nextErrors.birthday) {
      birthdayInput.current?.focus();
      return;
    }
    pending.current = true;
    setSaving(true);
    setNotice('');
    try {
      const input = { name: name.trim(), birthday: birthday.trim(), gender };
      const value = creating
        ? await api.createProfile(input)
        : await api.saveProfile(input);
      if (!current()) return;
      if (gender && value.gender !== gender) {
        throw new Error('성별 저장을 확인하지 못했어요. 다시 시도해주세요.');
      }
      // Prevent an older in-flight GET from replacing the saved response.
      await queryClient.cancelQueries({
        queryKey: profile.queryKey,
        exact: true,
      });
      if (!current()) return;
      queryClient.setQueryData(profile.queryKey, value);
      setEditing(false);
      setNotice('아이 정보를 저장했어요.');
      Keyboard.dismiss();
    } catch (error) {
      if (!current()) return;
      if (creating && error instanceof ApiError && error.status === 409) {
        setConflict(true);
        setNotice(
          '이미 등록된 아이 정보가 있어요. 등록 정보를 다시 확인해주세요.',
        );
      } else
        setNotice(
          error instanceof Error
            ? error.message
            : '저장하지 못했어요. 다시 시도해주세요.',
        );
    } finally {
      pending.current = false;
      if (current()) setSaving(false);
    }
  };
  const recheckRegistration = async () => {
    const result = await profile.refetch();
    if (!current() || !result.isSuccess) return;
    setCreating(!result.data);
    setConflict(false);
    setNotice(
      result.data
        ? '등록 정보를 확인했어요. 저장하면 작성 중인 내용으로 수정돼요.'
        : '등록된 아이가 없어요. 작성 중인 내용을 저장할 수 있어요.',
    );
  };
  const error = !profile.accountKey
    ? '계정을 확인하지 못했어요. 다시 로그인해 주세요.'
    : profile.error?.message;
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : Platform.OS === 'android'
              ? 'height'
              : undefined
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <AppHeader
            title={
              editing
                ? creating
                  ? '아이 추가'
                  : '아이 정보 수정'
                : '아이 프로필'
            }
            disabled={saving}
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace('/mypage')
            }
            style={styles.navigation}
          />
          <Text style={styles.subtitle}>
            이름과 생일로 아이의 이야기를 시작해요.
          </Text>
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              {'로그인한 계정에 저장되는 아이 정보예요.'}
            </Text>
          </View>
          {error ? (
            <View style={styles.card}>
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
              {profile.accountKey && (
                <View style={styles.actions}>
                  <ActionButton
                    label="다시 시도"
                    variant="secondary"
                    onPress={() => void profile.refetch()}
                  />
                </View>
              )}
            </View>
          ) : profile.isPending ? (
            <Text accessibilityRole="alert">
              아이 정보를 불러오는 중이에요.
            </Text>
          ) : (
            <View style={styles.card}>
              {!editing ? (
                <>
                  {profile.data ? (
                    <>
                      <Text style={styles.label}>아이 이름</Text>
                      <Text style={styles.value}>{profile.data.name}</Text>
                      <Text style={styles.label}>생년월일</Text>
                      <Text style={styles.value}>{profile.data.birthday}</Text>
                      <Text style={styles.label}>성별</Text>
                      <Text style={styles.value}>
                        {profile.data.gender
                          ? childGenderLabels[profile.data.gender]
                          : '미입력'}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.value}>등록된 아이가 없어요.</Text>
                  )}
                  <View style={styles.actions}>
                    <ActionButton
                      label={profile.data ? '수정' : '아이 추가'}
                      variant="secondary"
                      onPress={edit}
                    />
                  </View>
                </>
              ) : (
                <View pointerEvents={saving ? 'none' : 'auto'}>
                  <Text style={styles.label}>아이 이름 (필수)</Text>
                  <TextInput
                    selectionColor={colors.primary}
                    ref={nameInput}
                    onBlur={errors.name ? () => setErrors({}) : undefined}
                    editable={!saving}
                    accessibilityLabel="아이 이름"
                    accessibilityHint={errors.name}
                    aria-describedby={
                      errors.name ? 'child-name-error' : undefined
                    }
                    aria-invalid={Boolean(errors.name)}
                    placeholder="예: 하늘"
                    placeholderTextColor={colors.muted}
                    value={name}
                    onChangeText={(value) => {
                      setName(value);
                      setErrors((current) => ({ ...current, name: undefined }));
                    }}
                    maxLength={50}
                    returnKeyType="next"
                    onSubmitEditing={() => birthdayInput.current?.focus()}
                    style={[styles.input, errors.name && styles.invalid]}
                  />
                  <ReservedMessage
                    alert
                    nativeID="child-name-error"
                    style={{ marginTop: 8 }}
                    message={errors.name}
                    samples={[
                      childWarnings.missingName,
                      childWarnings.longName,
                    ]}
                    textStyle={styles.error}
                  />
                  <View style={{ marginTop: 16 }}>
                    <DateField
                      ref={birthdayInput}
                      onBlur={errors.birthday ? () => setErrors({}) : undefined}
                      label="생년월일"
                      required
                      value={birthday}
                      maximum={localDate(new Date())}
                      disabled={saving}
                      error={errors.birthday}
                      onChange={(value) => {
                        setBirthday(value);
                        setErrors((current) => ({
                          ...current,
                          birthday: undefined,
                        }));
                      }}
                    />
                  </View>
                  <Text style={styles.hint}>
                    연도, 월, 일을 선택해주세요. 오늘까지 선택할 수 있어요.
                  </Text>
                  <ReservedMessage
                    alert
                    nativeID="child-birthday-error"
                    style={{ marginTop: 8 }}
                    message={errors.birthday}
                    samples={[
                      childWarnings.invalidBirthday,
                      childWarnings.futureBirthday,
                    ]}
                    textStyle={styles.error}
                  />
                  <View style={styles.actions}>
                    <ChildGenderField
                      value={gender}
                      disabled={saving}
                      onChange={setGender}
                    />
                  </View>
                  <View style={styles.actions}>
                    <ActionButton
                      label={saving ? '저장 중...' : '저장'}
                      variant="secondary"
                      disabled={saving || conflict}
                      onPress={() => void save()}
                    />
                    <ActionButton
                      label="취소"
                      variant="tertiary"
                      disabled={saving}
                      onPress={cancel}
                    />
                  </View>
                </View>
              )}
            </View>
          )}
          {conflict ? (
            <View style={styles.actions}>
              <ActionButton
                label={
                  profile.isFetching ? '확인 중...' : '등록 정보 다시 확인'
                }
                variant="secondary"
                disabled={profile.isFetching}
                onPress={() => void recheckRegistration()}
              />
            </View>
          ) : null}
          {notice ? (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.noticeText}
            >
              {notice}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        transparent
        visible={leaveAction !== null && !discarding}
        onRequestClose={() => setLeaveAction(null)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: 24,
            backgroundColor: colors.childOverlay,
          }}
        >
          <View accessibilityRole="alert" style={styles.card}>
            <Text style={styles.value}>저장하지 않은 변경사항이 있어요.</Text>
            <View style={styles.actions}>
              <ActionButton
                label="계속 작성"
                variant="secondary"
                onPress={() => setLeaveAction(null)}
              />
              <ActionButton
                label="변경사항 버리고 나가기"
                variant="tertiary"
                onPress={() => {
                  setEditing(false);
                  setDiscarding(true);
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  keyboard: { flex: 1 },
  content: {
    flexGrow: 1,
    padding: 20,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  navigation: { paddingHorizontal: 0 },
  subtitle: {
    marginTop: 8,
    ...typography.label,
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
  notice: {
    marginVertical: 24,
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.tint,
  },
  noticeText: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 20,
    color: colors.onTint,
  },
  card: { ...editorial.card },
  label: {
    marginTop: 12,
    marginBottom: 8,
    ...typography.button,
    fontSize: 16,
    color: colors.text,
  },
  input: {
    outlineColor: colors.primary,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: 12,
    padding: 14,
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.background,
  },
  invalid: { borderColor: colors.danger },
  hint: {
    marginTop: 8,
    ...typography.caption,
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  error: {
    marginTop: 8,
    ...typography.caption,
    fontSize: 13,
    lineHeight: 20,
    color: colors.danger,
  },
  value: {
    marginBottom: 16,
    ...typography.section,
    fontSize: 20,
    lineHeight: 28,
    color: colors.text,
  },
  actions: { marginTop: 24, gap: 12 },
});
