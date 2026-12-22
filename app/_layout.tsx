import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { Button } from '@/components/ui';

function RootNavigator() {
  const hydrate = useAppStore((state) => state.hydrate);
  const theme = useAppStore((state) => state.preferences.theme);
  const ready = useAppStore((state) => state.ready);
  const error = useAppStore((state) => state.error);
  const colors = useColors();

  useEffect(() => { void hydrate(); }, [hydrate]);

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>Não foi possível abrir os dados locais.</Text>
        <Text style={{ color: colors.muted, textAlign: 'center' }}>{error}</Text>
        <Button title="Tentar novamente" onPress={() => { void hydrate(); }} />
      </View>
    );
  }
  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.muted }}>Carregando…</Text></View>;
  }

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workout-form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="exercise-form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="exercise-picker" options={{ presentation: 'modal' }} />
        <Stack.Screen name="measurement-form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="session/[id]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="session-summary/[id]" />
        <Stack.Screen name="session-edit/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="retroactive-session" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return <SafeAreaProvider><RootNavigator /></SafeAreaProvider>;
}
