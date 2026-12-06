import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space, type, useTheme } from '@/theme';

import { isHovered } from './hover';
import { Text } from './Text';

export type PanelProps = {
  title: string;
  /** Petit chiffre ou mention à côté du titre. */
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Contenu collé aux bords (listes) plutôt qu'avec marge intérieure. */
  flush?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Bloc de la grille du grand écran : en-tête discret, bordure fine. */
export function Panel({ title, meta, actionLabel, onAction, flush = false, style, children }: PanelProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      <View style={[styles.head, { borderBottomColor: flush ? colors.border : 'transparent' }]}>
        <Text style={[type.blockTitle, { color: colors.text }]}>{title}</Text>
        {meta ? (
          <Text tone="subtle" style={[type.rowMeta, styles.meta]}>
            {meta}
          </Text>
        ) : null}
        <View style={styles.spacer} />
        {actionLabel && onAction && (
          <Pressable
            accessibilityRole="button"
            onPress={onAction}
            hitSlop={8}
            style={(state) => [styles.action, isHovered(state) && { backgroundColor: colors.neutralSoft }, { opacity: state.pressed ? 0.6 : 1 }]}
          >
            <Text tone="muted" style={[type.rowMeta, styles.actionLabel]}>
              {actionLabel}
            </Text>
          </Pressable>
        )}
      </View>
      <View style={flush ? undefined : styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, height: 40, borderBottomWidth: 1 },
  meta: { fontVariant: ['tabular-nums'] },
  spacer: { flex: 1 },
  action: { paddingHorizontal: space.sm, paddingVertical: 4, borderRadius: radius.sm },
  actionLabel: { fontWeight: '600' },
  body: { paddingHorizontal: space.lg, paddingBottom: space.lg, paddingTop: space.xs },
});
