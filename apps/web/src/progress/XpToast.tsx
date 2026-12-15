import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

type XpToastProps = {
  amount: number;
  visible: boolean;
};

/** Small animated "+N XP" toast. Fades/slides in when visible, out when not. */
export default function XpToast({ amount, visible }: XpToastProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      opacity.setValue(0);
      translateY.setValue(16);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    } else if (mounted) {
      Animated.timing(opacity, { toValue: 0, duration: 400, useNativeDriver: true }).start(
        (result) => {
          if (result.finished) setMounted(false);
        },
      );
    }
  }, [visible, mounted, opacity, translateY]);

  if (!mounted) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toast, { opacity, transform: [{ translateY }] }]}
    >
      <Text style={styles.text}>+{amount} XP</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 18,
    alignSelf: 'center',
    backgroundColor: '#2EC4B6',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    zIndex: 10,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
});
