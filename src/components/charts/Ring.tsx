import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { prefersReducedMotion } from '@/lib/feedback';
import { useTheme } from '@/theme';


export type RingSegment = { value: number; color: string };

export type RingProps = {
  /** Remplissage total, de 0 à 1 (au-delà de 1, l'anneau est plein). */
  progress: number;
  /** Une couleur, ou plusieurs segments proportionnels (ex. Pro / Perso / Partagé). */
  color?: string;
  segments?: RingSegment[];
  size?: number;
  stroke?: number;
  /** Fond de la piste : la couleur principale très atténuée, comme les anneaux d'Activité. */
  trackColor?: string;
  children?: ReactNode;
  accessibilityLabel?: string;
};

/** Anneau animé à la manière des anneaux d'Activité : il se remplit à l'ouverture. */
export function Ring({ progress, color, segments, size = 120, stroke = 14, trackColor, children, accessibilityLabel }: RingProps) {
  const { colors } = useTheme();
  // Valeur animée lue image par image (Animated + composants SVG animés posent problème sur le web).
  const anim = useRef(new Animated.Value(prefersReducedMotion() ? 1 : 0)).current;
  const [t, setT] = useState(prefersReducedMotion() ? 1 : 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const fill = Math.max(0, Math.min(1, progress));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    anim.setValue(0);
    const id = anim.addListener(({ value }) => setT(value));
    Animated.timing(anim, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => setT(1));
    return () => anim.removeListener(id);
  }, [anim, progress, segments?.map((s) => s.value).join(',')]);

  const parts: RingSegment[] = segments && segments.some((s) => s.value > 0) ? segments.filter((s) => s.value > 0) : [{ value: 1, color: color ?? colors.accent }];
  const total = parts.reduce((n, s) => n + s.value, 0);
  const main = color ?? parts[0]?.color ?? colors.accent;
  // Petit espace entre les segments, sauf s'il n'y en a qu'un.
  const gap = parts.length > 1 && fill > 0.05 ? stroke * 0.5 : 0;

  let offset = 0;
  return (
    <View style={{ width: size, height: size }} accessible={Boolean(accessibilityLabel)} accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor ?? withAlpha(main, 0.18)} strokeWidth={stroke} fill="none" />
        {fill > 0 &&
          parts.map((s, i) => {
            const len = (s.value / total) * fill * c;
            const start = offset;
            offset += len;
            const visible = Math.max(0.001, len - gap);
            return (
              <Circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={s.color}
                strokeWidth={stroke}
                fill="none"
                strokeLinecap={parts.length > 1 ? 'butt' : 'round'}
                strokeDasharray={`${visible * t} ${c}`}
                strokeDashoffset={-start * t}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
      </Svg>
      {children && <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>}
    </View>
  );
}

/** #RRGGBB + opacité → rgba(). */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
