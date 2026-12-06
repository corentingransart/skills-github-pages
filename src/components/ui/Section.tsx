import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type SectionProps = {
  title?: string;
  /** Texte d'action à droite du titre (ex. « + Objectif »). */
  actionLabel?: string;
  onAction?: () => void;
  /** Contenu dans un bloc à fond surface (liste groupée). */
  grouped?: boolean;
  children: ReactNode;
};

/** Section d'écran : petit titre discret + contenu, éventuellement groupé dans un bloc. */
export function Section({ title, actionLabel, onAction, grouped = true, children }: SectionProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {(title || actionLabel) && (
        <View style={styles.header}>
          {title ? (
            <Text variant="label" tone="subtle">
              {title}
            </Text>
          ) : (
            <View />
          )}
          {actionLabel && (
            <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
              {({ pressed }) => (
                <Text variant="calloutStrong" tone="muted" style={{ opacity: pressed ? 0.6 : 1 }}>
                  {actionLabel}
                </Text>
              )}
            </Pressable>
          )}
        </View>
      )}
      {grouped ? (
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
      ) : (
        children
      )}
    </View>
  );
}

/** Séparateur fin entre deux lignes d'une liste groupée, aligné sur le texte. */
export function Separator({ inset = 48 }: { inset?: number }) {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: inset }} />;
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xs,
  },
  group: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
});
