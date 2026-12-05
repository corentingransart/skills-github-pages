import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { contentMaxWidth, space, useTheme } from '@/theme';

import { Text } from './Text';

export type ScreenProps = {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  children: ReactNode;
};

/** Conteneur d'écran : fond, zones sûres, largeur max centrée sur grand écran. */
export function Screen({ title, subtitle, headerRight, scroll = true, edges = ['top'], children }: ScreenProps) {
  const { colors } = useTheme();

  const body = (
    <View style={styles.column}>
      {title && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text variant="display">{title}</Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  scroll: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xxxl },
  column: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', gap: space.lg, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md },
  headerText: { flex: 1, gap: space.xs },
});
