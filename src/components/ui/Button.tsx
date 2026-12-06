import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { radius, space, type, useTheme } from '@/theme';

import { isFocused, isHovered, webTransition } from './hover';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled,
  icon,
  fullWidth = true,
  style,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const palette = {
    // Bouton principal neutre (texte inversé), à la Linear : l'ambre reste réservé au point focal de l'écran.
    primary: { bg: colors.text, pressed: colors.textMuted, fg: colors.background, border: 'transparent' },
    secondary: { bg: colors.surface, pressed: colors.surfaceRaised, fg: colors.text, border: colors.borderStrong },
    ghost: { bg: 'transparent', pressed: colors.neutralSoft, fg: colors.text, border: 'transparent' },
    danger: { bg: colors.dangerSoft, pressed: colors.dangerSoft, fg: colors.danger, border: 'transparent' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        styles[size],
        fullWidth && styles.full,
        webTransition,
        {
          backgroundColor: disabled ? colors.disabledFill : state.pressed || isHovered(state) ? palette.pressed : palette.bg,
          borderColor: isFocused(state) ? colors.focusRing : disabled ? colors.border : palette.border,
          transform: [{ scale: state.pressed ? 0.98 : 1 }],
        },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[size === 'lg' ? type.bodyStrong : size === 'md' ? type.calloutStrong : styles.smLabel, { color: disabled ? colors.disabledText : palette.fg }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lg: { minHeight: 52, paddingHorizontal: space.xl },
  md: { minHeight: 40, paddingHorizontal: space.lg },
  sm: { minHeight: 32, paddingHorizontal: space.md, borderRadius: radius.sm },
  smLabel: { ...type.caption, fontWeight: '600' },
  full: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
