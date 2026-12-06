import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { prefersReducedMotion } from '@/lib/feedback';

/**
 * Rejoue une courte entrée (fondu + léger glissement) quand `swapKey` change :
 * changer d'espace ou de période se voit, même quand les chiffres bougent peu.
 */
export function FadeSwap({ swapKey, children, style }: { swapKey: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const progress = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (prefersReducedMotion()) return;
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 260, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [swapKey, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }),
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
