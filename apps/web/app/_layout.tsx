import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressProvider } from '../src/progress/ProgressProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <ProgressProvider>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#FFE8A3' },
            headerTitleStyle: { fontWeight: '800' },
            contentStyle: { backgroundColor: '#FFF9EC' },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Sign Language Games' }} />
          <Stack.Screen name="learn/[letter]" options={{ title: 'Sign Cards' }} />
          <Stack.Screen name="practice/[letter]" options={{ title: 'Hold It!' }} />
          <Stack.Screen name="story/index" options={{ title: 'Sign Quest' }} />
          <Stack.Screen name="contribute" options={{ title: 'Contribute signs' }} />
        </Stack>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
