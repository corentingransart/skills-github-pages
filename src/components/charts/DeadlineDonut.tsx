import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

/** Part des échéances tenues (anneau). */
export function DeadlineDonut({ kept, total, size = 76, color }: { kept: number; total: number; size?: number; color?: string }) {
  const { colors } = useTheme();
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? kept / total : 0;
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityLabel={total > 0 ? `${kept} échéances tenues sur ${total}` : 'Aucune échéance passée'}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.neutralSoft} strokeWidth={stroke} fill="none" />
        {total > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? colors.text}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c * ratio} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text variant="calloutStrong">{total > 0 ? `${Math.round(ratio * 100)} %` : '—'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
