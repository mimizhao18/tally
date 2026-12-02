import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StoreProvider, useStore } from '../store/store';
import { colors } from '../theme';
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
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    ...Ionicons.font,
  });

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded]);

  if (!ready || !fontsLoaded) return null;

  return (
    <>
      <ToastProvider>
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
    </>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
