import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { PressableScale } from '@/components/ui';
import { useTheme } from '@/theme';

/** Fermer un écran ouvert depuis Aujourd'hui ou Résumé (sur téléphone, il n'a pas d'onglet à lui). */
export function CloseButton() {
  const { colors } = useTheme();
  const wide = useWindowDimensions().width >= 1024;
  if (wide) return null;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Fermer"
      hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
      style={[styles.btn, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Ionicons name="close" size={20} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
