import { Redirect } from 'expo-router';

// Preserve existing bookmarks without showing another entry screen.
export default function LegacyEntry() {
  return <Redirect href="/login" />;
}
