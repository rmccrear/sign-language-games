import '../src/lib/installStorage';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressProvider } from '../src/progress/ProgressProvider';
import { FeedbackProvider } from '../src/feedback/FeedbackWidget';
import { HeaderActions } from '../src/nav/HeaderActions';
import { preloadHandTracker } from '../src/hand/useHandTracker';
import { GlobalStyles } from '../src/ui/GlobalStyles';
import { colors, fontSize, fontWeight } from '../src/ui/theme';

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
      <GlobalStyles />
      <ProgressProvider>
        <FeedbackProvider>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.header },
              headerTintColor: colors.ink,
              headerTitleStyle: { fontWeight: fontWeight.black, fontSize: fontSize.lg, color: colors.ink },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: colors.bg },
              headerRight: () => <HeaderActions home />,
            }}
          >
            <Stack.Screen
              name="index"
              options={{ title: 'Sign Language Games', headerRight: () => <HeaderActions home={false} /> }}
            />
            <Stack.Screen name="learn/[letter]" options={{ title: 'Sign Cards' }} />
            <Stack.Screen name="practice/[letter]" options={{ title: 'Hold It!' }} />
            <Stack.Screen name="review" options={{ title: 'From Memory' }} />
            <Stack.Screen name="story/index" options={{ title: 'Sign Stories' }} />
            <Stack.Screen name="contribute" options={{ title: 'Contribute signs' }} />
            <Stack.Screen name="camera-test" options={{ title: 'Camera test' }} />
            <Stack.Screen name="+not-found" options={{ title: 'Page not found' }} />
          </Stack>
        </FeedbackProvider>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
