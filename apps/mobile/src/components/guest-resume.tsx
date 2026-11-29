import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useGuestFlow } from '@/lib/guest-flow';
import { useAuth } from './auth-provider';

export function GuestResume() {
  const { client, epoch } = useAuth();
  const pathname = usePathname();
  const { date, mode, id, add, recommend } = useGlobalSearchParams<{
    date?: string;
    mode?: string;
    id?: string;
    add?: string;
    recommend?: string;
  }>();
  const resume = useGuestFlow((state) => state.resume);
  useEffect(() => {
    if (!resume || pathname === '/login' || pathname === '/signup') return;
    const session = client.getSnapshot();
    if (
      session.status !== 'authenticated' ||
      session.epoch !== epoch ||
      resume.epoch !== epoch
    )
      return;
    useGuestFlow.setState({ resume: null });
    const target = resume.intent;
    if (pathname === target.pathname) {
      if (target.pathname === '/diary') {
        if (date === target.params.date && mode === 'create' && !id) return;
      } else if (target.pathname === '/calendar') {
        if (
          date === target.params.date &&
          add === target.params.add &&
          recommend === target.params.recommend
        )
          return;
      } else return;
    }
    router.replace(target);
  }, [add, client, date, epoch, id, mode, pathname, recommend, resume]);
  return null;
}
