import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { prefersReducedMotion } from '@/lib/feedback';
import { useTheme } from '@/theme';

import { isFocused, isHovered, webTransition } from './hover';

export type CheckboxProps = {
  checked: boolean;
  onPress: () => void;
  /** Anneau ambre : la tâche en tête des priorités (le « point focal » de l'écran). */
  focus?: boolean;
  /** Tâche en retard : anneau rouge, plus épais. */
  danger?: boolean;
  /** Couleur de remplissage une fois cochée (celle de l'espace). */
  color?: string;
  label: string;
  size?: number;
};

/** Case ronde à cocher, à la manière de Rappels / Things. Se remplit avec un petit rebond. */
export function Checkbox({ checked, onPress, focus = false, danger = false, color, label, size = 22 }: CheckboxProps) {
  const { colors } = useTheme();
  const pop = useRef(new Animated.Value(1)).current;
  const fill = color ?? colors.text;
  const ring = focus ? colors.accent : danger ? colors.danger : colors.borderStrong;

  useEffect(() => {
    if (!checked || prefersReducedMotion()) return;
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 14 }).start();
  }, [checked, pop]);

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      // react-native-web ne traduit pas toujours accessibilityState en aria-checked (exigé pour role=checkbox).
      aria-checked={checked}
      accessibilityLabel={label}
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      {(state) => (
        <Animated.View
          style={[
            styles.box,
            webTransition,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: checked ? fill : focus || danger ? ring : isHovered(state) || isFocused(state) ? colors.textMuted : ring,
              backgroundColor: checked ? fill : 'transparent',
              borderWidth: (focus || danger) && !checked ? 2 : 1.5,
              transform: [{ scale: pop }],
            },
          ]}
        >
          {checked && <Ionicons name="checkmark" size={size * 0.68} color={colors.background} />}
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
