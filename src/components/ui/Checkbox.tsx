import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "@/theme";

import { isFocused, isHovered, webTransition } from "./hover";

export type CheckboxProps = {
  checked: boolean;
  onPress: () => void;
  /** Anneau ambre : la tâche en tête des priorités (le « point focal » de l'écran). */
  focus?: boolean;
  label: string;
  size?: number;
};

/** Case ronde à cocher, à la manière de Rappels / Things. */
export function Checkbox({
  checked,
  onPress,
  focus = false,
  label,
  size = 22,
}: CheckboxProps) {
  const { colors } = useTheme();
  const ring = focus ? colors.accent : colors.borderStrong;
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
        <View
          style={[
            styles.box,
            webTransition,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: checked
                ? colors.text
                : focus
                  ? ring
                  : isHovered(state) || isFocused(state)
                    ? colors.textMuted
                    : ring,
              backgroundColor: checked ? colors.text : "transparent",
              borderWidth: focus && !checked ? 2 : 1.5,
            },
          ]}
        >
          {checked && (
            <Ionicons
              name="checkmark"
              size={size * 0.68}
              color={colors.background}
            />
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
});
