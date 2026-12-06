import { StyleSheet, Text as RNText, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { brand, fonts, useTheme } from '@/theme';

/** Symbole « Point focal » : grille 3×3, un seul point ambre (géométrie de /logo/final/svg). */
export function LogoSymbol({ size = 22 }: { size?: number }) {
  const { scheme } = useTheme();
  const dot = scheme === 'dark' ? brand.dot : '#5C616B';
  const focus = scheme === 'dark' ? brand.amber : brand.amberDark;
  const pts = [282, 512, 742];
  return (
    <Svg width={size} height={size} viewBox="160 160 704 704" aria-hidden>
      {pts.flatMap((cy) =>
        pts.map((cx) => {
          const isFocus = cx === 742 && cy === 282;
          return <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={isFocus ? 108 : 56} fill={isFocus ? focus : dot} />;
        }),
      )}
    </Svg>
  );
}

/** Symbole + nom, pour la barre latérale. */
export function Logo() {
  const { colors } = useTheme();
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Fokaly">
      <LogoSymbol />
      <RNText style={[styles.word, { color: colors.text }]}>{brand.wordmark}</RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  word: { fontFamily: fonts.semibold, fontSize: 19, letterSpacing: -0.6 },
});
