import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { PressableScale } from './PressableScale';
import { Text } from './Text';

/**
 * Bouton « OK » posé juste au-dessus du clavier (iPhone, Android) : sur un champ multiligne,
 * la touche Retour ajoute une ligne et rien ne ferme le clavier. À placer dans une vue qui touche le bas de l'écran.
 */
export function KeyboardDoneButton() {
  const { colors } = useTheme();
  const height = useKeyboardHeight();
  if (Platform.OS === 'web' || height === 0) return null;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Fermer le clavier"
      onPress={() => Keyboard.dismiss()}
      hitSlop={8}
      style={[styles.button, { bottom: height + space.sm, backgroundColor: colors.surfaceRaised, borderColor: colors.borderStrong }]}
    >
      <Ionicons name="chevron-down" size={16} color={colors.text} />
      <Text variant="calloutStrong">OK</Text>
    </PressableScale>
  );
}

function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
});
