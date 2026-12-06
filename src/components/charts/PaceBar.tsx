import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/ui';
import { radius, useTheme } from '@/theme';

/**
 * Jauge d'objectif : progression réalisée (dégradé ambre sombre → ambre, seul dégradé de l'app)
 * et trait vertical à la progression attendue aujourd'hui.
 */
export function PaceBar({ ratio, expected, height = 6, showLegend = false }: { ratio: number; expected: number | null; height?: number; showLegend?: boolean }) {
  const { colors } = useTheme();
  const id = `gauge-${useId().replace(/:/g, '')}`;
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  const bar = (
    <View style={[styles.track, { height, backgroundColor: colors.neutralSoft }]}>
      {pct > 0 && (
        <View style={[styles.fill, { width: `${pct}%`, borderRadius: height / 2 }]}>
          <Svg width="100%" height={height} preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors.gaugeFrom} />
                <Stop offset="1" stopColor={colors.gaugeTo} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height={height} rx={height / 2} fill={`url(#${id})`} />
          </Svg>
        </View>
      )}
      {expected !== null && expected > 0 && expected < 1 && (
        <View style={[styles.tick, { left: `${expected * 100}%`, height: height + 6, top: -3, backgroundColor: colors.textMuted }]} />
      )}
    </View>
  );
  if (!showLegend || expected === null || expected <= 0 || expected >= 1) return bar;
  // Le repère vertical s'explique tout seul : « où tu devrais en être aujourd'hui ».
  return (
    <View style={styles.legendWrap}>
      {bar}
      <View style={[styles.legend, expected > 0.6 ? { right: `${(1 - expected) * 100}%`, marginRight: -5 } : { left: `${expected * 100}%`, marginLeft: -5 }]}>
        <Text variant="micro" tone="subtle" numberOfLines={1}>
          {expected > 0.6 ? 'attendu aujourd’hui ▲' : '▲ attendu aujourd’hui'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radius.pill, overflow: 'visible', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  tick: { position: 'absolute', width: 2, marginLeft: -1, borderRadius: 1 },
  legendWrap: { paddingBottom: 16 },
  legend: { position: 'absolute', top: 10 },
});
