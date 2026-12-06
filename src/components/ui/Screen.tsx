import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { contentMaxWidth, space, useTheme } from '@/theme';

import { KeyboardDoneButton } from './KeyboardDoneButton';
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
  /** Décor derrière le contenu (halo de la couleur de l'espace). */
  backdrop?: ReactNode;
  /** Bouton « OK » au-dessus du clavier (à couper si l'écran est déjà dans un KeyboardAvoidingView). */
  keyboardDone?: boolean;
  children: ReactNode;
};

/** Conteneur d'écran : fond, zones sûres, largeur max centrée sur grand écran. */
export function Screen({ title, eyebrow, subtitle, headerRight, scroll = true, edges = ['top'], overlay, backdrop, keyboardDone = true, children }: ScreenProps) {
  const { colors } = useTheme();
  // Grand écran : colonne plus large et marges d'application de bureau (la barre latérale occupe la gauche).
  const wide = useWindowDimensions().width >= 1024;

  const body = (
    <View style={[styles.column, wide && styles.columnWide]}>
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
      {backdrop}
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.scroll, wide && styles.scrollWide]} keyboardShouldPersistTaps="handled"
          // Faire glisser l'écran ferme le clavier (iPhone : il suit le doigt).
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, styles.fill]}>{body}</View>
      )}
      {overlay}
      {keyboardDone && <KeyboardDoneButton />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  // Bas de page : place pour la barre d'onglets flottante.
  scroll: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: 120 },
  scrollWide: { paddingHorizontal: space.xxl + 8, paddingTop: space.xxl },
  columnWide: { maxWidth: 880 },
  column: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', gap: space.xl, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md },
  headerText: { flex: 1, gap: 2 },
});
