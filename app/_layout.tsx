import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import 'react-native-reanimated';

import { supabase } from '@/lib/supabase';
import { LanguageProvider, useLanguage } from '@/lib/language';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    'IBM Plex Sans Thai Regular': require('../assets/fonts/ibm-plex-sans-thai/IBMPlexSansThai-Regular.ttf'),
    'IBM Plex Sans Thai Medium': require('../assets/fonts/ibm-plex-sans-thai/IBMPlexSansThai-Medium.ttf'),
    'IBM Plex Sans Thai SemiBold': require('../assets/fonts/ibm-plex-sans-thai/IBMPlexSansThai-SemiBold.ttf'),
    'IBM Plex Sans Thai Bold': require('../assets/fonts/ibm-plex-sans-thai/IBMPlexSansThai-Bold.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  return <LanguageProvider><RootLayoutNav fontsLoaded={loaded} /></LanguageProvider>;
}

function RootLayoutNav({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { ready: languageReady } = useLanguage();

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const updateRefresh = (state: string) => {
      if (state === 'active') void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    };
    updateRefresh(AppState.currentState);
    const subscription = AppState.addEventListener('change', updateRefresh);
    return () => { subscription.remove(); void supabase.auth.stopAutoRefresh(); };
  }, []);

  useEffect(() => {
    if (fontsLoaded && languageReady) void SplashScreen.hideAsync();
  }, [fontsLoaded, languageReady]);

  if (!fontsLoaded || !languageReady) return null;

  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
