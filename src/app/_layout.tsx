import { Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StoreProvider, useStore } from '../store/store';
import { ThemeCtx } from '../store/themeCtx';
import { ThemeName, applyTheme, colors } from '../theme';
import { ConfettiProvider } from '../ui/Confetti';
import { Onboarding } from '../ui/Onboarding';
import { ToastProvider, useToast } from '../ui/Toast';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** If a screen ever crashes, show a friendly way back instead of a blank page. */
export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>Something tipped over</Text>
      <Text style={{ fontSize: 15, color: colors.ink2, textAlign: 'center' }}>Your streaks and pledges are safe. Give it another go.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{ backgroundColor: colors.ink, paddingHorizontal: 24, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ color: colors.white, fontWeight: '800', fontSize: 16 }}>Try again</Text>
      </Pressable>
    </View>
  );
}

const THEME_KEY = 'tally:theme';

/** Shows backend errors as toasts. */
function ErrorBridge() {
  const { error, clearError } = useStore();
  const toast = useToast();
  useEffect(() => {
    if (!error) return;
    toast(error);
    clearError();
  }, [error, clearError, toast]);
  return null;
}

function Shell() {
  const { ready, phase } = useStore();
  const [fontsLoaded] = useFonts({
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    ...Ionicons.font,
  });
  const [theme, setThemeState] = useState<ThemeName | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((v) => {
        const t: ThemeName = v === 'cozy' || v === 'mellow' ? v : 'pop';
        applyTheme(t);
        setThemeState(t);
      })
      .catch(() => {
        applyTheme('pop');
        setThemeState('pop');
      });
  }, []);

  const setTheme = useCallback((t: ThemeName) => {
    applyTheme(t);
    setThemeState(t);
    AsyncStorage.setItem(THEME_KEY, t).catch(() => {});
  }, []);

  const ctx = useMemo(() => ({ name: theme ?? 'pop', setTheme }), [theme, setTheme]);

  useEffect(() => {
    if (ready && fontsLoaded && theme) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded, theme]);

  if (!ready || !fontsLoaded || !theme) return null;

  return (
    <ThemeCtx.Provider value={ctx}>
      {/* Changing the key remounts the tree so every screen re-reads the mutable theme tokens. */}
      <ToastProvider key={theme}>
        <ConfettiProvider>
        <StatusBar style="dark" />
        <ErrorBridge />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="check-in" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-bet" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-drop" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-goal" options={{ presentation: 'modal' }} />
          <Stack.Screen name="drop/[id]" options={{ animation: 'slide_from_right' }} />
        </Stack>
        {phase !== 'ready' ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
            <Onboarding />
          </View>
        ) : null}
        </ConfettiProvider>
      </ToastProvider>
    </ThemeCtx.Provider>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
