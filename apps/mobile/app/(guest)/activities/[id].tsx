import { Redirect } from 'expo-router';

// Keep the existing Vercel fallback for bookmarks to retired activity details.
export function generateStaticParams() {
  return [{ id: 'unavailable' }];
}

export default function RetiredGuestRoute() {
  return <Redirect href="/welcome" />;
}
