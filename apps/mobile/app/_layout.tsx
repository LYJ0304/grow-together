import { ChildRegistrationProvider } from '../src/components/child-registration';
import { useState } from 'react';
import { GuestResume } from '@/components/guest-resume';
import { colors } from '../src/theme/colors';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReduceMotion } from '../src/theme/motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AuthProvider, useAuth } from '../src/components/auth-provider';
import { LaunchTransitionProvider } from '../src/components/launch-transition';
const queryClient = new QueryClient();
function AuthenticatedStack() {
  const { client, status, notice, epoch } = useAuth();
  const reduced = useReduceMotion();
  const [browseOffline, setBrowseOffline] = useState(false);
  if (
    status === 'restoring' ||
    (status === 'restoreError' && !browseOffline) ||
    status === 'storageError'
  ) {
    return (
      <View style={styles.loading}>
        {status === 'restoring' ? (
          <>
            <ActivityIndicator />
            <Text>로그인을 확인하고 있어요.</Text>
          </>
        ) : (
          <>
            <Text accessibilityRole="alert">{notice}</Text>
            {status === 'restoreError' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setBrowseOffline(false);
                  void client.restore();
                }}
                style={styles.button}
              >
                <Text>다시 시도</Text>
              </Pressable>
            ) : null}
            {status === 'restoreError' && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setBrowseOffline(true)}
                style={styles.button}
              >
                <Text>계속 둘러보기</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => void client.logout()}
              style={styles.button}
            >
              <Text>로그아웃</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }
  const hasAccess = status === 'authenticated';
  return (
    <ChildRegistrationProvider key={hasAccess ? epoch : 'signed-out'}>
      <View style={styles.root}>
        <Stack
          key={hasAccess ? epoch : 'signed-out'}
          screenOptions={{
            headerShown: false,
            animation: reduced ? 'none' : 'default',
            gestureEnabled: true,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={!hasAccess} redirectTo="/main">
            <Stack.Screen name="login" />
            <Stack.Screen name="signup" />
            <Stack.Screen name="index" />
            <Stack.Screen name="app-name" />
            <Stack.Screen name="welcome" />
          </Stack.Protected>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="todo" />
          <Stack.Protected guard={hasAccess} redirectTo="/mypage">
            <Stack.Screen name="report" />
            <Stack.Screen name="children" />
            <Stack.Screen name="spouse" />
            <Stack.Screen name="persona" />
            <Stack.Screen name="help" />
            <Stack.Screen name="contact" />
            <Stack.Screen name="notification-settings" />
          </Stack.Protected>
          <Stack.Protected
            guard={status === 'authenticated'}
            redirectTo={hasAccess ? '/main' : '/mypage'}
          >
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="withdrawal" />
          </Stack.Protected>
        </Stack>
        {hasAccess ? <GuestResume /> : null}
      </View>
    </ChildRegistrationProvider>
  );
}
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Jua: require('../assets/fonts/Jua-Regular.ttf'),
  });
  if (!fontsLoaded && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LaunchTransitionProvider>
            <AuthenticatedStack />
          </LaunchTransitionProvider>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: colors.background,
  },
  button: { minHeight: 44, padding: 12, justifyContent: 'center' },
});
