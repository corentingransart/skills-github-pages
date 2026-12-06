import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/features/auth';
import { DataProvider } from '@/features/data/DataProvider';
import { fonts, useTheme } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <DataProvider>
          <ThemedNavigation />
        </DataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function ThemedNavigation() {
  const { colors, scheme } = useTheme();
  const { session, loading, preview } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold });

  const navTheme = useMemo<Theme>(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      fonts: {
        regular: { fontFamily: fonts.regular, fontWeight: '400' },
        medium: { fontFamily: fonts.medium, fontWeight: '500' },
        bold: { fontFamily: fonts.semibold, fontWeight: '600' },
        heavy: { fontFamily: fonts.semibold, fontWeight: '600' },
      },
      colors: {
        ...base.colors,
        primary: colors.text,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [colors, scheme]);

  // En cas d'échec de chargement des polices, on affiche quand même l'app (police système).
  if (loading || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.textSubtle} />
      </View>
    );
  }

  const signedIn = Boolean(session) || preview;
  const modal = {
    presentation: 'modal' as const,
    headerShown: true,
    headerStyle: { backgroundColor: colors.background },
    headerShadowVisible: false,
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" options={{ ...modal, title: 'Réglages' }} />
          <Stack.Screen name="task/[id]" options={{ ...modal, title: 'Tâche' }} />
          <Stack.Screen name="objective/new" options={{ ...modal, title: 'Nouvel objectif' }} />
          <Stack.Screen name="objective/[id]" options={{ ...modal, title: 'Objectif' }} />
          <Stack.Screen name="stats/[metric]" options={{ ...modal, title: 'Détail' }} />
          <Stack.Screen name="recap" options={{ ...modal, title: 'Récap de la semaine' }} />
          <Stack.Screen name="notes" options={{ ...modal, title: 'Notes' }} />
          <Stack.Screen name="note/[id]" options={{ ...modal, title: 'Note' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
