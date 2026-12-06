import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Button, Kbd, Separator, Text } from '@/components/ui';
import { isFocused, isHovered, webTransition } from '@/components/ui/hover';
import { radius, space, type, useTheme } from '@/theme';

import { useData } from '../data/DataProvider';
import { MAX_CAPTURE_LENGTH } from './limits';
import { ProposalRow } from './ProposalRow';
import { useCaptureFlow } from './useCaptureFlow';
import { useDictation } from './useDictation';

type KeyEvent = { nativeEvent: { key: string; shiftKey?: boolean }; preventDefault?: () => void };

/**
 * Capture rapide en tête d'Aujourd'hui : écrire (ou dicter), structurer avec l'IA, valider sans changer d'écran.
 * Même brouillon que l'onglet Capture.
 */
export function QuickCapture() {
  const { colors } = useTheme();
  const { timeZone, objectives } = useData();
  const flow = useCaptureFlow();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const dictation = useDictation((chunk) => flow.setText(flow.text ? `${flow.text.trimEnd()} ${chunk}` : chunk));
  const tooLong = flow.text.length > MAX_CAPTURE_LENGTH;
  const web = Platform.OS === 'web';
  // Clavier physique probable seulement sur grand écran.
  const { width } = useWindowDimensions();
  const desktop = web && width >= 768;
  const [focused, setFocused] = useState(false);

  // « / » n'importe où sur la page : aller à la capture (comme la recherche de Linear ou GitHub).
  useEffect(() => {
    if (!desktop || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [desktop]);

  function onKeyPress(e: KeyEvent) {
    // Sur ordinateur : Entrée structure, Maj + Entrée passe à la ligne.
    if (desktop && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
      e.preventDefault?.();
      void flow.analyse();
    }
  }

  function onMic() {
    if (dictation.supported) dictation.toggle();
    else input.current?.focus(); // iPhone : la dictée passe par le micro du clavier.
  }

  if (flow.mode.kind === 'review') {
    const { proposals } = flow.mode;
    const count = proposals.filter((p) => p.accepted && p.title.trim()).length;
    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.focusRing }]}>
        <View style={styles.reviewHead}>
          <Ionicons name="sparkles-outline" size={16} color={colors.textMuted} />
          <Text variant="calloutStrong" style={styles.flex}>
            {proposals.length === 0 ? 'Aucune action dans cette note' : `${proposals.length} tâche${proposals.length > 1 ? 's' : ''} proposée${proposals.length > 1 ? 's' : ''}`}
          </Text>
          <Text tone="subtle" style={type.rowMeta}>
            {proposals.length === 0 ? 'Idée ou info : elle reste dans tes notes récentes' : 'Corrige si besoin, rien n’est ajouté sans toi'}
          </Text>
        </View>
        {proposals.length > 0 && (
          <View style={[styles.list, { borderColor: colors.border, borderBottomWidth: 1 }]}>
            {proposals.map((p, i) => (
              <Fragment key={p.key}>
                {i > 0 && <Separator />}
                <ProposalRow
                  proposal={p}
                  timeZone={timeZone}
                  objectives={objectives}
                  onChange={(next) => flow.setProposals(proposals.map((x) => (x.key === p.key ? next : x)))}
                  onRemove={() => flow.setProposals(proposals.filter((x) => x.key !== p.key))}
                />
              </Fragment>
            ))}
          </View>
        )}
        {flow.error && (
          <Text variant="caption" tone="danger">
            {flow.error}
          </Text>
        )}
        <View style={styles.footer}>
          <Button label="Modifier la note" variant="ghost" size="sm" fullWidth={false} onPress={flow.backToEdit} />
          <Button
            label={count === 0 ? 'Garder la note' : `Ajouter ${count} tâche${count > 1 ? 's' : ''}`}
            size="sm"
            fullWidth={false}
            loading={flow.busy}
            onPress={() => void flow.addAccepted()}
          />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        webTransition,
        { backgroundColor: colors.surface, borderColor: focused ? colors.focusRing : colors.border },
      ]}
    >
      <TextInput
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        ref={input}
        value={flow.text}
        onChangeText={flow.setText}
        onKeyPress={onKeyPress}
        multiline
        editable={!flow.busy}
        placeholder="Note en vrac : appeler le comptable jeudi matin, finir la landing, acheter des croquettes ce soir…"
        placeholderTextColor={colors.textSubtle}
        selectionColor={colors.accent}
        textAlignVertical="top"
        accessibilityLabel="Capture rapide"
        style={[type.body, styles.input, { color: colors.text }, web && styles.noOutline]}
      />
      <View style={styles.footer}>
        <View style={styles.hint}>
          {tooLong || flow.error || flow.step || dictation.listening || !desktop ? (
            <Text variant="caption" tone={tooLong || flow.error ? 'danger' : 'subtle'} numberOfLines={2} style={styles.flex}>
              {tooLong
                ? `${flow.text.length} / ${MAX_CAPTURE_LENGTH} caractères`
                : flow.error
                  ? flow.error
                  : flow.step
                    ? flow.step
                    : dictation.listening
                      ? '● J’écoute…'
                      : ''}
            </Text>
          ) : (
            <>
              <Kbd>⏎</Kbd>
              <Text tone="subtle" style={type.rowMeta}>
                structurer
              </Text>
              <Kbd>⇧ ⏎</Kbd>
              <Text tone="subtle" style={type.rowMeta}>
                nouvelle ligne
              </Text>
              {!focused && (
                <>
                  <Kbd>/</Kbd>
                  <Text tone="subtle" style={type.rowMeta}>
                    écrire depuis n’importe où
                  </Text>
                </>
              )}
            </>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dictation.listening ? 'Arrêter la dictée' : 'Dicter'}
          onPress={onMic}
          style={(state) => [
            styles.mic,
            webTransition,
            {
              borderColor: dictation.listening || isFocused(state) ? colors.focusRing : colors.border,
              backgroundColor: dictation.listening || isHovered(state) ? colors.neutralSoft : 'transparent',
              opacity: state.pressed ? 0.6 : 1,
            },
          ]}
        >
          <Ionicons name={dictation.listening ? 'stop' : 'mic-outline'} size={16} color={colors.text} />
        </Pressable>
        {flow.canAddAsIs && !flow.busy && (
          <Button label="Créer telle quelle" variant="secondary" size="sm" fullWidth={false} onPress={() => void flow.addAsIs()} />
        )}
        <Button
          label={flow.busy ? 'Analyse…' : 'Structurer avec l’IA'}
          size="sm"
          fullWidth={false}
          icon={<Ionicons name="sparkles" size={14} color={!flow.text.trim() || tooLong ? colors.disabledText : colors.background} />}
          loading={flow.busy}
          disabled={!flow.text.trim() || tooLong}
          onPress={() => void flow.analyse()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, borderWidth: 1, padding: space.md, paddingLeft: space.lg, gap: space.sm },
  hint: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, overflow: 'hidden' },
  input: { minHeight: 52, maxHeight: 200, padding: 0, paddingTop: 4, fontSize: 16, lineHeight: 24 },
  noOutline: { outlineStyle: 'none' } as object,
  footer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, justifyContent: 'flex-end' },
  flex: { flex: 1 },
  mic: { width: 32, height: 32, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingTop: 2 },
  list: { borderTopWidth: 1, marginHorizontal: -space.md, marginLeft: -space.lg },
});
