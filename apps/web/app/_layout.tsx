import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressProvider } from '../src/progress/ProgressProvider';
import { FeedbackWidget } from '../src/feedback/FeedbackWidget';
import { preloadHandTracker } from '../src/hand/useHandTracker';

/** Delay before the background model preload, so the home screen paints first. */
const PRELOAD_DELAY_MS = 300;

export default function RootLayout() {
  // Web only: start downloading the hand-tracking model right after the first
  // paint so it is usually warm before a game screen mounts a HandCamera.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const id = setTimeout(() => {
      preloadHandTracker();
    }, PRELOAD_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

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
          <Stack.Screen name="review" options={{ title: 'From Memory' }} />
          <Stack.Screen name="story/index" options={{ title: 'Sign Stories' }} />
          <Stack.Screen name="chatty" options={{ title: 'Chatty Stories' }} />
          <Stack.Screen name="contribute" options={{ title: 'Contribute signs' }} />
        </Stack>
        <FeedbackWidget />
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
