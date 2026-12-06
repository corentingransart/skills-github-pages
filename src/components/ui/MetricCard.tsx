import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, space, type, useTheme } from '@/theme';

import { isFocused, isHovered, webTransition } from './hover';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type MetricCardProps = {
  title: string;
  /** Petite ligne au-dessus du chiffre (« Cette semaine »). */
  caption?: string;
  /** Chiffre clé, déjà mis en forme (ou un nœud animé). */
  value?: ReactNode;
  unit?: string;
  /** Couleur du chiffre clé : celle de l'espace ou du statut. */
  color?: string;
  /** Mini-graphique ou contenu libre sous le chiffre. */
  children?: ReactNode;
  /** Pied de carte discret (« samedi », « sur 13 »). */
  footer?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Pleine largeur (carte héro). */
  wide?: boolean;
};

/**
 * Carte du Résumé à la manière d'Apple Fitness : un titre, un chevron vers le détail,
 * UN chiffre clé en couleur, un mini-graphique. Rien d'autre.
 */
export function MetricCard({ title, caption, value, unit, color, children, footer, onPress, accessibilityLabel, wide = false }: MetricCardProps) {
  const { colors } = useTheme();
  const tint = color ?? colors.text;
  return (
    <View style={[styles.cell, wide && styles.wide]}>
      <PressableScale
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={onPress ? 'Ouvre le détail' : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={(state) => [
          styles.card,
          webTransition,
          {
            backgroundColor: isHovered(state) ? colors.surfaceRaised : colors.surface,
            borderColor: isFocused(state) ? colors.focusRing : colors.border,
          },
        ]}
      >
        <View style={styles.head}>
          <Text style={[type.headline, styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          {onPress && (
            <View style={[styles.chevron, { backgroundColor: colors.neutralSoft }]}>
              <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
            </View>
          )}
        </View>
        {caption && (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {caption}
          </Text>
        )}
        {value !== undefined && (
          <View style={styles.valueRow}>
            {typeof value === 'string' || typeof value === 'number' ? <Text style={[type.stat, styles.value, { color: tint }]}>{value}</Text> : value}
            {unit && (
              <Text style={[styles.unit, { color: tint }]} numberOfLines={1}>
                {unit}
              </Text>
            )}
          </View>
        )}
        {children && <View style={styles.body}>{children}</View>}
        {footer && (
          <Text variant="caption" tone="subtle" numberOfLines={2}>
            {footer}
          </Text>
        )}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flexGrow: 1, flexBasis: '46%', minWidth: 150 },
  wide: { flexBasis: '100%' },
  card: { borderRadius: radius.xl - 4, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: 4, minHeight: 168 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  chevron: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  value: { fontSize: 32, lineHeight: 38, letterSpacing: -1.2 },
  unit: { fontFamily: 'Inter_600SemiBold', fontSize: 15, textTransform: 'uppercase', letterSpacing: 0.2 },
  body: { marginTop: space.sm, flexGrow: 1, justifyContent: 'flex-end' },
});
