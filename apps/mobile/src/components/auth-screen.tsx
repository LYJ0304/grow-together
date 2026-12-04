import { Image } from 'expo-image';
import { SignupConsentFields } from './signup-consent-fields';
import { signupDocuments } from '../lib/features/auth/signup-consent';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/safe-area-view';
import { useAuth } from './auth-provider';
import { AppHeader } from './app-header';
import { ActionButton } from './action-button';
import { typography } from '../theme/typography';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { radius } from '../theme/radius';
import { motion, useMotionPreference } from '../theme/motion';
import { useGuestSave } from '../lib/guest/save';
import { useScheduleTrial } from '../lib/schedule-trial';
import { ApiError } from '../lib/api/errors';
import {
  authFieldOrder,
  validateAuthForm,
  type AuthFieldName,
  type AuthFormValues,
  type AuthFormErrors,
} from '../lib/features/auth/form-validation';

type AuthMode = 'login' | 'signup';

export function AuthScreen({ mode: initialMode }: { mode: AuthMode }) {
  const [mode, setMode] = useState(initialMode);
  const isSignup = mode === 'signup';
  const { client, notice: sessionNotice } = useAuth();
  const { registered, trial, guestSave } = useLocalSearchParams<{
    registered?: string;
    trial?: string;
    guestSave?: string;
  }>();
  const saveDraft = useGuestSave((state) =>
    guestSave === 'true' ? state.draft : null,
  );
  const { ready, reduced } = useMotionPreference();
  const [registeredHere, setRegisteredHere] = useState(false);
  const [tabWidth, setTabWidth] = useState(0);
  const selection = useRef(
    new Animated.Value(initialMode === 'signup' ? 1 : 0),
  ).current;
  const formMotion = useRef(new Animated.Value(1)).current;
  const [direction, setDirection] = useState(1);
  const [webEntry] = useState(Platform.OS === 'web' && !!saveDraft);
  const entry = useRef(new Animated.Value(1)).current;
  const leaving = useRef(false);
  const pending = useRef(false);
  const consentPosition = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Partial<Record<AuthFieldName, number>>>({});
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmationRef = useRef<ComponentRef<typeof TextInput>>(null);
  const refs = {
    name: nameRef,
    email: emailRef,
    password: passwordRef,
    passwordConfirmation: confirmationRef,
  };
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<AuthFormValues>({
    termsAccepted: false,
    privacyAccepted: false,
    name: '',
    email: '',
    password: '',
    passwordConfirmation: '',
  });
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!ready || !webEntry || leaving.current) return;
    if (reduced) {
      entry.setValue(1);
      return;
    }
    entry.setValue(0);
    const animation = Animated.timing(entry, {
      toValue: 1,
      duration: motion.entrance,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [entry, ready, reduced, webEntry]);

  useEffect(() => {
    if (!reduced) return;
    selection.setValue(isSignup ? 1 : 0);
    formMotion.setValue(1);
  }, [formMotion, isSignup, reduced, selection]);

  function changeMode(next: AuthMode) {
    if (next === mode) return;
    Keyboard.dismiss();
    setMode(next);
    setDirection(next === 'signup' ? 1 : -1);
    setValues((current) => ({
      email: current.email,
      name: '',
      password: '',
      passwordConfirmation: '',
      termsAccepted: false,
      privacyAccepted: false,
    }));
    setErrors({});
    setNotice('');
    setRegisteredHere(false);
    setShowPassword(false);
    setShowConfirmation(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
    const target = next === 'signup' ? 1 : 0;
    if (reduced) {
      selection.setValue(target);
      formMotion.setValue(1);
      return;
    }
    formMotion.setValue(0);
    const config = {
      duration: motion.standard,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    };
    Animated.parallel([
      Animated.timing(selection, { ...config, toValue: target }),
      Animated.timing(formMotion, { ...config, toValue: 1 }),
    ]).start();
  }

  function goBack() {
    if (leaving.current || pending.current) return;
    Keyboard.dismiss();
    const exit = () => {
      if (guestSave === 'true') router.dismissTo('/guest-guide');
      else if (trial === 'true') router.dismissTo('/schedule-trial');
      else if (router.canGoBack()) router.back();
      else router.replace('/welcome');
    };
    if (!webEntry || reduced) {
      exit();
      return;
    }
    leaving.current = true;
    Animated.timing(entry, {
      toValue: 0,
      duration: motion.entrance,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) exit();
      else leaving.current = false;
    });
  }

  const focusField = (field: AuthFieldName) => {
    requestAnimationFrame(() => {
      scroll.current?.scrollTo({
        y: Math.max(0, (positions.current[field] ?? 0) - spacing.lg),
        animated: false,
      });
      refs[field].current?.focus();
    });
  };
  const change = (field: AuthFieldName, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    setNotice('');
    const validation = validateAuthForm(mode, next);
    setErrors((current) => {
      const updated = { ...current };
      for (const key of authFieldOrder)
        if (current[key]) updated[key] = validation[key];
      return updated;
    });
  };
  const blur = (field: AuthFieldName) => {
    const error = validateAuthForm(mode, values)[field];
    // Keep server field errors until editing; clearing on blur moves actions
    // between pointer-down and pointer-up and can cancel navigation presses.
    if (values[field] && error)
      setErrors((current) => ({ ...current, [field]: error }));
  };
  const submit = async () => {
    if (pending.current || leaving.current) return;
    const validation = validateAuthForm(mode, values);
    setErrors(validation);
    const first = authFieldOrder.find((field) => validation[field]);
    if (first) {
      focusField(first);
      return;
    }
    if (validation.termsAccepted || validation.privacyAccepted) {
      scroll.current?.scrollTo({ y: consentPosition.current, animated: false });
      return;
    }
    pending.current = true;
    setBusy(true);
    setNotice('');
    try {
      if (isSignup) {
        await client.signup({
          termsAccepted: values.termsAccepted === true,
          privacyAccepted: values.privacyAccepted === true,
          termsVersion: signupDocuments.terms.version,
          privacyVersion: signupDocuments.privacy.version,
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
        });
        changeMode('login');
        setRegisteredHere(true);
      } else {
        const draft =
          trial === 'true' ? useScheduleTrial.getState().draft : null;
        const guestDraft =
          guestSave === 'true' ? useGuestSave.getState().draft : null;
        const expectedEpoch = client.getSnapshot().epoch + 1;
        await client.login({
          email: values.email.trim(),
          password: values.password,
        });
        const session = client.getSnapshot();
        if (
          session.status === 'authenticated' &&
          session.epoch === expectedEpoch
        ) {
          if (guestDraft && useGuestSave.getState().draft === guestDraft) {
            useGuestSave.setState({
              draft: null,
              continuation: {
                draft: guestDraft,
                epoch: session.epoch,
                routed: false,
                running: false,
                todo: 'pending',
                diary: 'pending',
              },
            });
          } else {
            useGuestSave.setState({ draft: null });
          }
          useScheduleTrial.setState({
            draft: null,
            continuation: draft?.time
              ? {
                  draft: { ...draft, time: draft.time },
                  epoch: session.epoch,
                  routed: false,
                }
              : null,
          });
        }
      }
    } catch (error) {
      if (
        isSignup &&
        error instanceof ApiError &&
        error.code === 'EMAIL_ALREADY_EXISTS'
      ) {
        setErrors({ email: error.message });
        focusField('email');
      } else
        setNotice(
          error instanceof Error ? error.message : '다시 시도해 주세요.',
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const field = (
    key: AuthFieldName,
    label: string,
    placeholder: string,
    extra: Partial<
      Omit<React.ComponentProps<typeof TextInput>, 'onLayout'>
    > = {},
    accessory?: React.ReactNode,
  ) => (
    <AuthField
      key={key}
      inputRef={refs[key]}
      label={label}
      fieldId={key}
      placeholder={placeholder}
      value={values[key]}
      onChangeText={(value) => change(key, value)}
      error={errors[key]}
      editable={!busy}
      onBlur={() => blur(key)}
      onLayout={(y) => {
        positions.current[key] = y;
      }}
      accessory={accessory}
      {...extra}
    />
  );
  const toggle = (confirmation: boolean) => {
    const visible = confirmation ? showConfirmation : showPassword;
    const label = confirmation ? '비밀번호 확인' : '비밀번호';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${visible ? '숨기기' : '보기'}`}
        disabled={busy}
        onPress={() => {
          if (confirmation) setShowConfirmation(!visible);
          else setShowPassword(!visible);
          requestAnimationFrame(() =>
            (confirmation ? confirmationRef : passwordRef).current?.focus(),
          );
        }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <Text style={styles.toggleLabel}>{visible ? '숨기기' : '보기'}</Text>
      </Pressable>
    );
  };
  const information =
    sessionNotice ||
    (!isSignup && (registered === 'true' || registeredHere)
      ? '가입이 완료되었어요. 로그인해 주세요.'
      : '');
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <Animated.View
        testID="auth-entry"
        style={[
          styles.flex,
          webEntry && {
            opacity: entry.interpolate({
              inputRange: [0, 1],
              outputRange: [0.65, 1],
            }),
            transform: [
              {
                translateX: entry.interpolate({
                  inputRange: [0, 1],
                  outputRange: [28, 0],
                }),
              },
            ],
          },
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <AppHeader disabled={busy} onBack={goBack} style={styles.header} />
          <View style={styles.chrome}>
            <Image
              source={require('../../assets/images/grow-together-logo.png')}
              testID="auth-emblem"
              style={styles.logo}
              contentFit="contain"
              accessible={false}
            />
            <View
              accessibilityRole="tablist"
              accessibilityLabel="계정"
              style={styles.tabs}
            >
              <View
                style={styles.tabTrack}
                onLayout={({ nativeEvent }) =>
                  setTabWidth(nativeEvent.layout.width / 2)
                }
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.indicator,
                    {
                      width: tabWidth,
                      transform: [
                        {
                          translateX: selection.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, tabWidth],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                {(['login', 'signup'] as const).map((tab) => (
                  <Pressable
                    key={tab}
                    accessibilityRole="tab"
                    aria-selected={tab === mode}
                    accessibilityState={{
                      selected: tab === mode,
                      disabled: busy,
                    }}
                    disabled={busy}
                    onPress={() => {
                      if (!leaving.current) changeMode(tab);
                    }}
                    style={styles.tab}
                  >
                    <Text
                      style={[
                        styles.tabLabel,
                        tab === mode && styles.activeTabLabel,
                      ]}
                    >
                      {tab === 'login' ? '로그인' : '회원가입'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
          {/* Web on-drag also dismisses on programmatic scroll, clearing error focus. */}
          <ScrollView
            ref={scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
          >
            <Animated.View
              testID="auth-form"
              style={{
                opacity: formMotion.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.55, 1],
                }),
                transform: [
                  {
                    translateX: formMotion.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10 * direction, 0],
                    }),
                  },
                ],
              }}
            >
              <Text accessibilityRole="header" style={styles.title}>
                {saveDraft
                  ? isSignup
                    ? '가입하고 기록을 저장해요'
                    : '오늘 만든 기록을 저장해요'
                  : isSignup
                    ? '함께 시작해요'
                    : '다시 만나 반가워요'}
              </Text>
              <Text style={styles.subtitle}>
                {saveDraft
                  ? isSignup
                    ? '가입한 뒤 로그인하면 체험 기록이 저장돼요.'
                    : '로그인하면 체험 기록이 저장돼요.'
                  : isSignup
                    ? '우리 가족의 새로운 일상'
                    : '우리의 일상을 이어가요.'}
              </Text>
              {isSignup
                ? field(
                    'name',
                    '이름',
                    '서비스에서 사용할 이름을 입력해 주세요',
                    {
                      autoComplete: 'name',
                      returnKeyType: 'next',
                      onSubmitEditing: () => emailRef.current?.focus(),
                      submitBehavior: 'submit',
                    },
                  )
                : null}
              {field('email', '이메일', 'example@email.com', {
                keyboardType: 'email-address',
                autoCapitalize: 'none',
                autoComplete: 'email',
                returnKeyType: 'next',
                onSubmitEditing: () => passwordRef.current?.focus(),
                submitBehavior: 'submit',
              })}
              {field(
                'password',
                '비밀번호',
                '8~72자로 입력해 주세요',
                {
                  autoCapitalize: 'none',
                  secureTextEntry: !showPassword,
                  autoComplete: isSignup ? 'new-password' : 'current-password',
                  returnKeyType: isSignup ? 'next' : 'done',
                  submitBehavior: isSignup ? 'submit' : 'blurAndSubmit',
                  onSubmitEditing: () =>
                    isSignup ? confirmationRef.current?.focus() : void submit(),
                },
                toggle(false),
              )}
              {isSignup
                ? field(
                    'passwordConfirmation',
                    '비밀번호 확인',
                    '비밀번호를 다시 입력해 주세요',
                    {
                      autoCapitalize: 'none',
                      secureTextEntry: !showConfirmation,
                      autoComplete: 'new-password',
                      returnKeyType: 'done',
                      onSubmitEditing: () => void submit(),
                    },
                    toggle(true),
                  )
                : null}
              {isSignup ? (
                <View
                  onLayout={(event) => {
                    consentPosition.current = event.nativeEvent.layout.y;
                  }}
                >
                  <SignupConsentFields
                    value={{
                      termsAccepted: values.termsAccepted === true,
                      privacyAccepted: values.privacyAccepted === true,
                    }}
                    errors={errors}
                    disabled={busy}
                    onChange={(key, accepted) => {
                      setValues((current) => ({ ...current, [key]: accepted }));
                      setErrors((current) => ({
                        ...current,
                        [key]: accepted ? undefined : current[key],
                      }));
                      setNotice('');
                    }}
                  />
                </View>
              ) : null}
              {notice ? (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.errorNotice}
                >
                  {notice}
                </Text>
              ) : information ? (
                <Text
                  accessibilityLiveRegion="polite"
                  style={styles.information}
                >
                  {information}
                </Text>
              ) : null}
              <View style={styles.submit} accessibilityState={{ busy }}>
                <ActionButton
                  variant="primary"
                  disabled={busy}
                  label={
                    busy
                      ? '처리 중…'
                      : isSignup
                        ? '가입하기'
                        : saveDraft
                          ? '로그인하고 저장하기'
                          : '로그인'
                  }
                  onPress={() => void submit()}
                />
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </SafeAreaView>
  );
}

type AuthFieldProps = Omit<
  React.ComponentProps<typeof TextInput>,
  'onLayout'
> & {
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
  label: string;
  fieldId: AuthFieldName;
  error?: string;
  accessory?: React.ReactNode;
  onLayout: (y: number) => void;
};
function AuthField({
  inputRef,
  label,
  fieldId,
  error,
  accessory,
  onLayout,
  ...inputProps
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={styles.field}
      onLayout={(event) => onLayout(event.nativeEvent.layout.y)}
    >
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          focused && styles.focused,
          error && styles.invalid,
        ]}
      >
        <TextInput
          {...inputProps}
          ref={inputRef}
          autoCorrect={false}
          selectionColor={colors.primary}
          accessibilityLabel={label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          placeholderTextColor={colors.muted}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
          style={styles.input}
        />
        {accessory}
      </View>
      {error ? (
        <Text
          nativeID={`${fieldId}-error`}
          accessibilityLiveRegion="polite"
          style={styles.fieldError}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  flex: { flex: 1 },
  // Center the chevron's visible stroke with the form's leading edge while
  // retaining the shared 44px touch target. Only auth uses this compact row.
  header: {
    maxWidth: 420,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: 0,
  },
  chrome: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg + spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg + spacing.sm,
    paddingBottom: spacing.section,
  },
  tabs: {
    padding: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
  },
  tabTrack: { flexDirection: 'row' },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  tabLabel: { ...typography.label, color: colors.muted },
  activeTabLabel: { color: colors.primary, fontWeight: '700' },
  logo: { width: 48, height: 48, marginBottom: spacing.xs },
  title: {
    ...typography.section,
    fontSize: 26,
    lineHeight: 34,
    color: colors.heading,
  },
  subtitle: {
    ...typography.label,
    color: colors.muted,
    marginTop: spacing.sm,
    marginBottom: spacing.section,
  },
  field: { marginBottom: spacing.lg },
  fieldLabel: { ...typography.caption, color: colors.text, marginBottom: 6 },
  inputRow: {
    minHeight: 54,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  focused: { borderColor: colors.primary },
  invalid: { borderColor: colors.danger },
  input: {
    ...typography.body,
    lineHeight: 24,
    flex: 1,
    minWidth: 0,
    paddingVertical: spacing.md,
    paddingRight: spacing.sm,
    color: colors.heading,
    outlineColor: colors.primary,
  },
  toggle: {
    minWidth: 48,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  toggleLabel: { ...typography.caption, color: colors.primary },
  pressed: { backgroundColor: colors.tint },
  fieldError: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  errorNotice: {
    ...typography.caption,
    color: colors.danger,
    marginBottom: spacing.md,
  },
  information: {
    ...typography.caption,
    color: colors.onTint,
    backgroundColor: colors.tint,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginBottom: spacing.md,
  },
  submit: { marginTop: spacing.sm },
});
