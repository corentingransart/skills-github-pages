import { StyleSheet, View } from 'react-native';

import { brand } from '@/theme';

/**
 * Symbole Fokaly « Point focal » : grille 3 × 3, huit points de vrac et un point ambre.
 * Proportions reprises du fichier d'icône (base 1024 : pas 230, rayon 56, focus 108, coin 230).
 */
export function FokalyMark({ size = 64 }: { size?: number }) {
  const u = size / 1024;
  const centers = [282, 512, 742];

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Fokaly"
      style={[styles.tile, { width: size, height: size, borderRadius: 230 * u, backgroundColor: brand.graphite }]}
    >
      {centers.map((cy, row) =>
        centers.map((cx, col) => {
          const focus = row === 0 && col === 2;
          const r = (focus ? 108 : 56) * u;
          return (
            <View
              key={`${row}-${col}`}
              style={{
                position: 'absolute',
                left: cx * u - r,
                top: cy * u - r,
                width: r * 2,
                height: r * 2,
                borderRadius: r,
                backgroundColor: focus ? brand.amber : brand.dot,
              }}
            />
          );
        }),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden' },
});
