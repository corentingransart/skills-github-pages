import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { prefersReducedMotion } from '@/lib/feedback';
import { useTheme } from '@/theme';

import { withAlpha } from './Ring';

export type MiniBarsProps = {
  values: number[];
  color: string;
  height?: number;
  /** Libellés sous l'axe (premier et dernier, par exemple). */
  labels?: [string, string];
};

/** Petit histogramme de carte (comme « Pas » dans Fitness) : la dernière barre en couleur pleine, les autres atténuées. */
export function MiniBars({ values, color, height = 56, labels }: MiniBarsProps) {
  const { colors } = useTheme();
  const grow = useRef(new Animated.Value(prefersReducedMotion() ? 1 : 0)).current;
  const max = Math.max(1, ...values);
  const last = values.length - 1;

  useEffect(() => {
    if (prefersReducedMotion()) return;
    grow.setValue(0);
    Animated.timing(grow, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [grow, values.join(',')]);

  return (
    <View>
      <View style={[styles.plot, { height, borderBottomColor: colors.border }]}>
        {values.map((v, i) => (
          <View key={i} style={styles.col}>
            <Animated.View
              style={[
                styles.bar,
                {
                  height: grow.interpolate({ inputRange: [0, 1], outputRange: [2, v === 0 ? 2 : Math.max(4, (v / max) * height)] }),
                  backgroundColor: v === 0 ? colors.border : i === last ? color : withAlpha(color, 0.38),
                },
              ]}
            />
          </View>
        ))}
      </View>
      {labels && (
        <View style={styles.axis}>
          <Text variant="micro" tone="subtle">
            {labels[0]}
          </Text>
          <Text variant="micro" tone="subtle">
            {labels[1]}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  col: { flex: 1, justifyContent: 'flex-end', height: '100%' },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
});
