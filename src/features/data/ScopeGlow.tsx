import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { scopeColor, useTheme } from '@/theme';

import { useData } from './DataProvider';

/**
 * Halo de la couleur de l'espace choisi en haut de l'écran (gris neutre pour « Tout ») :
 * passer de Pro à Perso change l'ambiance de toute l'app, pas seulement une liste.
 */
export function ScopeGlow({ height = 240 }: { height?: number }) {
  const { colors, scheme } = useTheme();
  const { filter } = useData();
  const id = `glow-${useId().replace(/:/g, '')}`;
  const color = scopeColor(colors, filter);
  return (
    <View pointerEvents="none" style={[styles.wrap, { height }]}>
      <Svg width="100%" height={height} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={scheme === 'dark' ? 0.22 : 0.14} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0 },
});
