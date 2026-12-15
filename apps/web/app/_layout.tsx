import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#FFE8A3' },
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: '#FFF9EC' },
        }}
      />
    </SafeAreaProvider>
  );
}
