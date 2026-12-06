import { Pressable, StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type ToastProps = { message: string; actionLabel?: string; onAction?: () => void; bottom?: number };

/** Bandeau bref en bas d'écran, avec une action (« Annuler »). */
export function Toast({ message, actionLabel, onAction, bottom = space.lg }: ToastProps) {
  const { colors, scheme } = useTheme();
  const bg = scheme === 'dark' ? colors.surfaceRaised : colors.text;
  const fg = scheme === 'dark' ? colors.text : colors.background;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View accessibilityLiveRegion="polite" style={[styles.toast, { backgroundColor: bg, borderColor: colors.borderStrong }]}>
        <Text variant="callout" style={{ color: fg, flexShrink: 1 }}>
          {message}
        </Text>
        {actionLabel && onAction && (
          <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
            {({ pressed }) => (
              <Text variant="calloutStrong" style={{ color: fg, opacity: pressed ? 0.6 : 1, textDecorationLine: 'underline' }}>
                {actionLabel}
              </Text>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 480,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
