import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { contentMaxWidth, space, useTheme } from '@/theme';

import { Text } from './Text';

export type ScreenProps = {
  title?: string;
  /** Petite ligne au-dessus du titre (ex. la date du jour). */
  eyebrow?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  /** Élément posé par-dessus le contenu (bandeau d'annulation…). */
  overlay?: ReactNode;
  children: ReactNode;
};

/** Conteneur d'écran : fond, zones sûres, largeur max centrée sur grand écran. */
export function Screen({ title, eyebrow, subtitle, headerRight, scroll = true, edges = ['top'], overlay, children }: ScreenProps) {
  const { colors } = useTheme();

  const body = (
    <View style={styles.column}>
      {title && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            {eyebrow && (
              <Text variant="calloutStrong" tone="subtle">
                {eyebrow}
              </Text>
            )}
            <Text variant="display" accessibilityRole="header">
              {title}
            </Text>
            {subtitle && <Text tone="muted">{subtitle}</Text>}
          </View>
          {headerRight}
        </View>
      )}
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: colors.background }]}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, styles.fill]}>{body}</View>
      )}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  scroll: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: 96 },
  column: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', gap: space.xl, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md },
  headerText: { flex: 1, gap: 2 },
});
