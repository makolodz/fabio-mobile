import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Redirect, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { Pop } from '@/constants/theme';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { SessionProvider, useSession } from '@/session/session-context';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const PopTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: Pop.violet, background: Pop.bg, card: Pop.white, text: Pop.ink, border: Pop.ink, notification: Pop.pink },
};

function RootStack() {
  const { member, isLoading } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading) SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  // Sans session, toute route autre que /login y renvoie (sinon la page reste vide).
  if (!member && pathname !== '/login') return <Redirect href="/login" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!member}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="machine/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!member}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <ThemeProvider value={PopTheme}>
          <AnimatedSplashOverlay />
          <RootStack />
        </ThemeProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}
