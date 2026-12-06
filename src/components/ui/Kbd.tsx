import { StyleSheet, View } from 'react-native';

import { radius, type, useTheme } from '@/theme';

import { Text } from './Text';

/** Touche de clavier affichée dans un raccourci (« ⏎ », « / »). */
export function Kbd({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.key, { borderColor: colors.borderStrong, backgroundColor: colors.surfaceRaised }]}>
      <Text style={[type.rowMeta, styles.label, { color: colors.textMuted }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  key: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: radius.xs - 2, borderWidth: 1, borderBottomWidth: 2, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, lineHeight: 14 },
});
