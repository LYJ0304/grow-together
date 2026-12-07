import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { router, usePathname } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from './auth-provider';
import { createChildApi } from '../lib/features/child/childApi';
import { ChildRegistrationModal } from './child-registration-modal';
const RegistrationContext = createContext<
  ((onReady: () => void, recommendDate: string) => Promise<void>) | null
>(null);
export function ChildRegistrationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { client, status, accountKey, epoch } = useAuth();
  const pathname = usePathname();
  const profile = useQuery({
    queryKey: ['childProfile', accountKey, epoch],
    queryFn: () => createChildApi(client).getProfile(),
    enabled: status === 'authenticated',
    retry: false,
  });
  const [dialog, setDialog] = useState<'missing' | 'error' | 'signup' | null>(
    null,
  );
  const [checking, setChecking] = useState(false);
  const pending = useRef(false),
    alive = useRef(true),
    attempt = useRef(0);
  const action = useRef<{ onReady: () => void; recommendDate: string } | null>(
    null,
  );
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (profile.isSuccess && profile.data) setDialog(null);
  }, [profile.isSuccess, profile.data]);
  useEffect(() => {
    if (
      status !== 'authenticated' ||
      pathname !== '/main' ||
      profile.isFetching ||
      (!profile.isSuccess && !profile.isError)
    )
      return;
    if (
      client.consumeSignupPrompt(epoch) &&
      profile.isSuccess &&
      profile.data === null
    ) {
      setDialog((current) => current ?? 'signup');
    }
  }, [
    client,
    epoch,
    pathname,
    profile.data,
    profile.isError,
    profile.isFetching,
    profile.isSuccess,
    status,
  ]);
  useEffect(() => {
    if (pathname !== '/main') {
      setDialog((current) => (current === 'signup' ? null : current));
    }
  }, [pathname]);

  const close = () => {
    attempt.current++;
    action.current = null;
    setDialog(null);
  };
  const requestChild = async (onReady: () => void, recommendDate: string) => {
    if (status !== 'authenticated' || pending.current) return;
    const ticket = ++attempt.current;
    const current = () =>
      alive.current &&
      ticket === attempt.current &&
      client.getSnapshot().epoch === epoch &&
      client.getSnapshot().accountKey === accountKey;
    action.current = { onReady, recommendDate };
    let result = profile;
    if (!profile.isSuccess || profile.isFetching) {
      pending.current = true;
      setChecking(true);
      const refreshed = await profile.refetch({ cancelRefetch: false });
      pending.current = false;
      if (alive.current) setChecking(false);
      if (!current()) return;
      result = refreshed;
    }
    if (!current()) return;
    if (result.isSuccess && result.data) {
      setDialog(null);
      action.current = null;
      onReady();
    } else if (result.isSuccess && result.data === null) {
      setDialog('missing');
    } else {
      setDialog('error');
    }
  };
  const visible =
    status === 'authenticated' &&
    (dialog === 'error' ||
      ((dialog === 'missing' ||
        (dialog === 'signup' && pathname === '/main')) &&
        profile.isSuccess &&
        profile.data === null));
  return (
    <RegistrationContext.Provider value={requestChild}>
      <View
        style={{ flex: 1 }}
        pointerEvents={visible ? 'none' : 'auto'}
        aria-hidden={visible}
        accessibilityElementsHidden={visible}
        importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {visible ? (
        <ChildRegistrationModal
          error={dialog === 'error'}
          afterSignup={dialog === 'signup'}
          checking={checking}
          onClose={close}
          onRetry={() => {
            if (action.current)
              void requestChild(
                action.current.onReady,
                action.current.recommendDate,
              );
          }}
          onRegister={() => {
            const recommendDate = action.current?.recommendDate;
            close();
            if (recommendDate) {
              router.push({
                pathname: '/onboarding',
                params: { recommendDate },
              });
            } else {
              router.push('/onboarding');
            }
          }}
        />
      ) : null}
    </RegistrationContext.Provider>
  );
}
export function useChildRegistration() {
  const requestChild = useContext(RegistrationContext);
  if (!requestChild) throw new Error('ChildRegistrationProvider is required');
  return requestChild;
}
