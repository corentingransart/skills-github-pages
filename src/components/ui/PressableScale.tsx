import { useRef, type ReactNode } from 'react';
import { Animated, Pressable, type PressableProps, type PressableStateCallbackType, type StyleProp, type ViewStyle } from 'react-native';

import { prefersReducedMotion, tapFeedback } from '@/lib/feedback';

export type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  children: ReactNode | ((state: PressableStateCallbackType) => ReactNode);
  /** Échelle au toucher (0,97 par défaut, comme les cartes d'Apple Fitness). */
  scale?: number;
  haptic?: boolean;
};

/** Pressable qui s'enfonce légèrement au toucher puis revient avec un ressort : la carte « répond ». */
export function PressableScale({ style, children, scale = 0.97, haptic = true, onPressIn, onPressOut, onPress, ...rest }: PressableScaleProps) {
  const value = useRef(new Animated.Value(1)).current;
  const to = (v: number) => {
    if (prefersReducedMotion()) return;
    Animated.spring(value, { toValue: v, useNativeDriver: true, speed: 40, bounciness: v === 1 ? 6 : 0 }).start();
  };
  return (
    <Animated.View style={{ transform: [{ scale: value }] }}>
      <Pressable
        {...rest}
        onPressIn={(e) => {
          to(scale);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          to(1);
          onPressOut?.(e);
        }}
        onPress={(e) => {
          if (haptic) tapFeedback();
          onPress?.(e);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
