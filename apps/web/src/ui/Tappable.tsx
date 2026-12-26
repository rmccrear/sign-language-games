import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

export type TappableProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Added while the pointer is over it (web). Defaults to a slight dim. */
  hoverStyle?: StyleProp<ViewStyle>;
  /** Added while it is pressed. Defaults to a dim and a 1px nudge down. */
  pressedStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

type WebState = { pressed: boolean; hovered?: boolean };

/**
 * A Pressable with the app's hover and pressed feedback built in. The keyboard
 * focus ring comes from GlobalStyles. It can be the child of `<Link asChild>`
 * (the link's props pass straight through), but the link refuses an array in
 * `style` there: pass one style, or `StyleSheet.flatten([...])`.
 */
export function Tappable({ style, hoverStyle, pressedStyle, disabled, children, ...rest }: TappableProps) {
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      style={(state) => {
        const { pressed, hovered } = state as WebState;
        return StyleSheet.flatten([
          style,
          hovered && !disabled ? (hoverStyle ?? styles.hovered) : null,
          pressed && !disabled ? (pressedStyle ?? styles.pressed) : null,
        ]);
      }}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hovered: { opacity: 0.88 },
  pressed: { opacity: 0.72, transform: [{ translateY: 1 }] },
});

export default Tappable;
