import { useEffect, useRef, useState, type JSX } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { colors, fontWeight } from '../ui/theme';

export type Burst = { id: number; letter: string; tier: 'exact' | 'close' };

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Celebrates an accepted letter: a circle grows out of the centre of the
 * screen and fades away. Pass a new `id` (even for the same letter) to replay.
 */
export function LetterBurst({ burst }: { burst: Burst | null }): JSX.Element | null {
  if (burst === null) return null;
  return <BurstCircle key={burst.id} burst={burst} />;
}

function BurstCircle({ burst }: { burst: Burst }): JSX.Element | null {
  const [finished, setFinished] = useState(false);
  // One timeline for the whole celebration, 0 to 1 over 700 ms.
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(t, {
      toValue: 1,
      duration: 700,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start(({ finished: didFinish }) => {
      if (didFinish) setFinished(true);
    });
    // The animation is stopped when the burst is replaced or unmounted.
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (finished) return null;

  const exact = burst.tier === 'exact';
  // Reduced motion: the circle stays at full size, only the fade plays.
  const scale = prefersReducedMotion()
    ? 1
    : t.interpolate({
        inputRange: [0, 0.3, 0.45, 1],
        outputRange: [0.2, 1.15, 1, 1.5],
      });
  const opacity = t.interpolate({
    inputRange: [0, 0.12, 0.55, 1],
    outputRange: [0, 0.95, 0.95, 0],
  });

  return (
    <View style={styles.overlay} pointerEvents="none" aria-hidden={true}>
      <Animated.View
        style={[
          styles.circle,
          { backgroundColor: exact ? colors.teal : colors.yellow },
          { opacity, transform: [{ scale }] },
        ]}
      >
        <Text style={styles.letter}>
          {burst.letter}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  circle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 140,
    lineHeight: 160,
    fontWeight: fontWeight.black,
    color: colors.ink,
  },
});

export default LetterBurst;
