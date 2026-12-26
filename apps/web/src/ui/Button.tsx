import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Tappable, type TappableProps } from './Tappable';
import { colors, fontSize, fontWeight, layout, radius, space } from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'dark';

export type ButtonProps = Omit<TappableProps, 'children' | 'style'> & {
  label: string;
  /**
   * primary: the one main action of a screen (teal).
   * secondary: any other action (white with a yellow border).
   * accent: a helper that is part of the game, like Peek (yellow).
   * dark: a control that sits on a yellow or busy background.
   */
  variant?: ButtonVariant;
  /** lg is the main button height; md is the smallest comfortable tap size. */
  size?: 'lg' | 'md';
  /** Share the row with the buttons beside it. */
  grow?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** The app's one button. Works as the child of `<Link asChild>` too. */
export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  grow = false,
  disabled,
  style,
  accessibilityRole = 'button',
  ...rest
}: ButtonProps) {
  const off = Boolean(disabled);
  return (
    <Tappable
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: off }}
      disabled={disabled}
      {...rest}
      style={[
        styles.base,
        size === 'md' && styles.md,
        FILL[variant],
        grow && styles.grow,
        off && styles.disabled,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          size === 'md' && styles.labelMd,
          variant === 'dark' && styles.labelOnDark,
          off && styles.labelDisabled,
        ]}
      >
        {label}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.button,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
  },
  md: { minHeight: layout.hit, paddingHorizontal: space.lg, paddingVertical: space.xs, borderRadius: radius.lg },
  grow: { flex: 1 },
  primary: { backgroundColor: colors.teal, borderColor: colors.teal },
  secondary: { backgroundColor: colors.card, borderColor: colors.yellow },
  accent: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  dark: { backgroundColor: colors.ink, borderColor: colors.ink },
  disabled: { backgroundColor: colors.disabled, borderColor: colors.disabled },
  label: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.black,
    color: colors.ink,
    textAlign: 'center',
  },
  labelMd: { fontSize: fontSize.md },
  labelOnDark: { color: colors.onDark },
  labelDisabled: { color: colors.inkSoft },
});

const FILL: Record<ButtonVariant, ViewStyle> = {
  primary: styles.primary,
  secondary: styles.secondary,
  accent: styles.accent,
  dark: styles.dark,
};

export default Button;
