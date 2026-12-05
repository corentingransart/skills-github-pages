import { Text as RNText, type TextProps } from 'react-native';

import { type, useTheme, type TypeVariant } from '@/theme';

type Tone = 'default' | 'muted' | 'subtle' | 'accent' | 'danger' | 'success';

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  tone?: Tone;
};

export function Text({ variant = 'body', tone = 'default', style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const color = {
    default: colors.text,
    muted: colors.textMuted,
    subtle: colors.textSubtle,
    accent: colors.accentText,
    danger: colors.danger,
    success: colors.success,
  }[tone];
  return <RNText style={[type[variant], { color }, style]} {...rest} />;
}
