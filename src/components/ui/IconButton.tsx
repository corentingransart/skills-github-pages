import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme';

import { isFocused, isHovered } from './hover';

export type IconButtonProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  size?: number;
  tone?: 'muted' | 'default' | 'danger';
  bordered?: boolean;
  /** Masqué mais gardant sa place (actions de ligne visibles au survol). Reste atteignable au clavier. */
  hidden?: boolean;
};

export function IconButton({ icon, label, onPress, size = 20, tone = 'muted', bordered = false, hidden = false }: IconButtonProps) {
  const { colors } = useTheme();
  const color = tone === 'danger' ? colors.danger : tone === 'default' ? colors.text : colors.textSubtle;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={(state) => [
        styles.btn,
        bordered && { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, backgroundColor: colors.surface },
        isHovered(state) && { backgroundColor: colors.neutralSoft },
        isFocused(state) && { borderWidth: 1, borderColor: colors.focusRing },
        // Au focus clavier, l'action réapparaît même si la ligne n'est pas survolée.
        { opacity: hidden && !isFocused(state) ? 0 : state.pressed ? 0.5 : 1 },
      ]}
    >
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
