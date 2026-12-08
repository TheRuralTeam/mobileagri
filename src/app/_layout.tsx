import { Redirect, Stack, usePathname } from 'expo-router';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import '../../global.css';
import ProcessingScreen, { ProcessingScreenProvider } from '../components/ProcessingScreen';
import '../lib/freightLocationTask';
import GuestModeCard from '../components/GuestModeCard';
import { changeAppLanguage, isAppLanguage, i18nReady, LANGUAGE_STORAGE_KEY } from '../constants/i18n';
import { RoleProvider, useUserRole } from '../context/RoleContext';
import { tokens } from '../theme';

void SplashScreen.preventAutoHideAsync().catch((error) => {
  console.warn('[SplashScreen] Não foi possível manter o splash visível:', error);
});

class StartupErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[StartupErrorBoundary] Falha ao abrir a app:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.startupError}>
          <Text style={styles.fontErrorTitle}>A Agrilink encontrou um erro ao abrir.</Text>
          <Text selectable style={styles.startupErrorDetails}>
            {this.state.error.message}
            {'\n\n'}
            {this.state.error.stack}
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

function RootNavigator() {
  const pathname = usePathname();
  const { isGuest, guestReady } = useUserRole();
  const reducedMotion = useReducedMotion();
  const guestCanBrowse =
    pathname === '/home' ||
    pathname === '/mapa' ||
    pathname === '/search' ||
    pathname === '/green-points' ||
    /^\/product\/[^/]+$/.test(pathname);
  const guestCanAuthenticate = [
    '/login',
    '/register',
    '/verify-otp',
    '/forgot-password',
    '/reset-password',
    '/auth/callback',
  ].includes(pathname);

  if (!guestReady) return <ProcessingScreen />;
  if (isGuest && !guestCanBrowse && !guestCanAuthenticate) {
    return <Redirect href="/home" />;
  }

  return (
    <View style={styles.root}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reducedMotion ? 'none' : 'slide_from_right',
          animationDuration: tokens.motion.base,
          gestureEnabled: true,
          contentStyle: { backgroundColor: tokens.colors.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="verify-otp" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="reset-password" />
        <Stack.Screen name="profile/[id]" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="agrilink-ads" />
        <Stack.Screen name="rastreamento/[id]" />
        <Stack.Screen name="publicar-produto" />
        <Stack.Screen name="fichas-recebimento" />
        <Stack.Screen name="conversations" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="seguranca" />
      </Stack>
      {isGuest && guestCanBrowse ? <GuestModeCard /> : null}
    </View>
  );
}

export default function RootLayout() {
  const [languageReady, setLanguageReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    let mounted = true;
    Promise.all([i18nReady, AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)])
      .then(async ([, savedLanguage]) => {
        if (isAppLanguage(savedLanguage)) await changeAppLanguage(savedLanguage);
      })
      .catch((error) => {
        console.warn('[i18n] Não foi possível carregar o idioma guardado:', error);
      })
      .finally(() => {
        if (mounted) setLanguageReady(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    if (languageReady) {
      void SplashScreen.hideAsync().catch((error) => {
        console.warn('[SplashScreen] Não foi possível ocultar o splash:', error);
      });
    }
  }, [fontError, fontsLoaded, languageReady]);

  if (fontError) {
    return (
      <View style={styles.fontError}>
        <Text style={styles.fontErrorTitle}>Não foi possível carregar a tipografia.</Text>
        <Text style={styles.fontErrorMessage}>{fontError.message}</Text>
      </View>
    );
  }

  return (
    <StartupErrorBoundary>
      <RoleProvider>
        <ProcessingScreenProvider>
          {languageReady && fontsLoaded ? <RootNavigator /> : <ProcessingScreen />}
        </ProcessingScreenProvider>
      </RoleProvider>
    </StartupErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fontError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: tokens.colors.canvas,
  },
  fontErrorTitle: {
    color: tokens.colors.text,
    fontSize: tokens.typography.subtitle.fontSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  fontErrorMessage: {
    marginTop: 8,
    color: tokens.colors.textMuted,
    fontSize: tokens.typography.caption.fontSize,
    textAlign: 'center',
  },
  startupError: {
    flex: 1,
    padding: 24,
    backgroundColor: tokens.colors.canvas,
  },
  startupErrorDetails: {
    marginTop: 16,
    color: tokens.colors.textMuted,
    fontSize: tokens.typography.caption.fontSize,
  },
});