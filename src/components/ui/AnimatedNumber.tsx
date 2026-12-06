import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, type StyleProp, type TextStyle } from 'react-native';

import { prefersReducedMotion } from '@/lib/feedback';

import { Text } from './Text';

/** Chiffre clé qui défile jusqu'à sa valeur (à l'ouverture et à chaque changement de période ou d'espace). */
export function AnimatedNumber({ value, style, format = (n) => String(Math.round(n)), duration = 650 }: { value: number; style?: StyleProp<TextStyle>; format?: (n: number) => string; duration?: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  const from = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      from.current = value;
      return;
    }
    anim.setValue(0);
    const start = from.current;
    const id = anim.addListener(({ value: t }) => setShown(start + (value - start) * t));
    Animated.timing(anim, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => {
      from.current = value;
      setShown(value);
    });
    return () => anim.removeListener(id);
  }, [value, anim, duration]);

  return (
    <Text style={style} accessibilityLabel={format(value)}>
      {format(shown)}
    </Text>
  );
}
