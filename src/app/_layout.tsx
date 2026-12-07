import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { isLightColor } from '@/constants/palette';
import { KitchenProvider } from '@/context/kitchen-context';
import { ProfileProvider } from '@/context/profile-context';
import { usePalette } from '@/hooks/use-palette';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <ProfileProvider>
      <KitchenProvider>
        <ThemedStatus />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="hub" options={{ animation: 'fade' }} />
        </Stack>
      </KitchenProvider>
    </ProfileProvider>
  );
}

function ThemedStatus() {
  const colors = usePalette();
  return <StatusBar style={isLightColor(colors.background) ? 'dark' : 'light'} />;
}
