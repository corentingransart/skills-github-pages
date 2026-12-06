import type { PressableStateCallbackType } from 'react-native';

/** react-native-web ajoute `hovered` à l'état d'un Pressable (absent des types natifs). */
export type PressState = PressableStateCallbackType & { hovered?: boolean };

export function isHovered(state: PressableStateCallbackType): boolean {
  return Boolean((state as PressState).hovered);
}

// Anneau de focus seulement à la navigation clavier (équivalent de :focus-visible), pas après un clic.
let keyboardMode = false;
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab') keyboardMode = true; }, true);
  document.addEventListener('pointerdown', () => { keyboardMode = false; }, true);
}

/** États interactifs web : focus clavier visible (react-native-web). */
export function isFocused(state: PressableStateCallbackType): boolean {
  return keyboardMode && Boolean((state as PressableStateCallbackType & { focused?: boolean }).focused);
}

/** Transition douce des fonds et bordures sur le web (ignorée en natif). */
export const webTransition = {
  transitionProperty: 'background-color, border-color, opacity, color',
  transitionDuration: '120ms',
  transitionTimingFunction: 'ease-out',
} as object;
