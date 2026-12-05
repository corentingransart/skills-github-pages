import { StyleSheet, View } from 'react-native';

import { Badge, Text } from '@/components/ui';
import { space } from '@/theme';

/** Indique dans quelle phase du plan un écran sera construit. */
export function PhaseNote({ phase, text }: { phase: 1 | 2 | 3 | 4; text: string }) {
  return (
    <View style={styles.row}>
      <Badge label={`Phase ${phase}`} tone="accent" />
      <Text variant="caption" tone="subtle" style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { flex: 1 },
});
