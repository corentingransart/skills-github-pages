import { StyleSheet, View } from 'react-native';

import { radius, useTheme } from '@/theme';

/** Jauge d'objectif : progression réalisée, et trait vertical à la progression attendue aujourd'hui. */
export function PaceBar({ ratio, expected, height = 6 }: { ratio: number; expected: number | null; height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.track, { height, backgroundColor: colors.neutralSoft }]}>
      <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%`, backgroundColor: colors.text }]} />
      {expected !== null && expected > 0 && expected < 1 && (
        <View
          style={[styles.tick, { left: `${expected * 100}%`, height: height + 8, top: -4, backgroundColor: colors.textMuted, borderColor: colors.surface }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radius.pill, overflow: 'visible', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: radius.pill },
  tick: { position: 'absolute', width: 2, marginLeft: -1, borderRadius: 1 },
});
