import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Button, PressableScale, Screen, Section, Separator, Text } from '@/components/ui';
import { MAX_CAPTURE_LENGTH } from '@/features/capture/limits';
import { NotesSection } from '@/features/capture/NotesSection';
import { ProposalRow } from '@/features/capture/ProposalRow';
import { useCaptureFlow } from '@/features/capture/useCaptureFlow';
import { useDictation } from '@/features/capture/useDictation';
import { ScopeGlow } from '@/features/data/ScopeGlow';
import { useData } from '@/features/data/DataProvider';
import { radius, space, type, useTheme } from '@/theme';

export default function CaptureScreen() {
  const { colors } = useTheme();
  const { timeZone, objectives, captures, repo } = useData();
  const { reuse } = useLocalSearchParams<{ reuse?: string }>();
  const { text, setText, mode, busy, error, step, canAddAsIs, analyse, addAccepted, addAsIs, setProposals, backToEdit } = useCaptureFlow();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [micHint, setMicHint] = useState(false);
  const dictation = useDictation((chunk) => setText(text ? `${text.trimEnd()} ${chunk}` : chunk));

  function onMic() {
    if (dictation.supported) return dictation.toggle();
    // iPhone : la dictée passe par le micro du clavier (gratuit, sans autorisation micro). On l'indique clairement.
    input.current?.focus();
    setMicHint(true);
  }

  // « Reprendre dans l'éditeur » depuis la lecture d'une note : on recharge son texte, une seule fois.
  useEffect(() => {
    if (!reuse) return;
    const found = captures.find((c) => c.id === reuse);
    void (found ? Promise.resolve(found) : repo.getCapture(reuse)).then((c) => c && setText(c.content_text));
    router.setParams({ reuse: undefined });
  }, [reuse, captures, repo, setText]);

  // Pas de clavier à l'ouverture (retour iPhone du 2026-12-06) : il cachait le micro et le bouton.
  // Il s'ouvre quand on touche la zone de texte.

  if (mode.kind === 'review') {
    const { proposals } = mode;
    const count = proposals.filter((p) => p.accepted && p.title.trim()).length;
    const update = setProposals;
    return (
      <Screen
        title={proposals.length === 0 ? 'Aucune tâche' : 'À valider'}
        subtitle="Rien n’est ajouté sans ton accord. L’IA a rangé chaque tâche en Pro, Perso ou Partagé d’après tes mots : touche la pastille de couleur pour changer."
      >
        <Quote text={text} />
        {proposals.length === 0 ? (
          <Text tone="muted">
            L’IA n’a trouvé aucune action dans cette note (une idée, une liste, une info…). Elle est gardée : tu la retrouves avec la recherche « Tes notes », en bas de Capture.
          </Text>
        ) : (
          <Section>
            {proposals.map((p, i) => (
              <Fragment key={p.key}>
                {i > 0 && <Separator />}
                <ProposalRow
                  proposal={p}
                  timeZone={timeZone}
                  objectives={objectives}
                  onChange={(next) => update(proposals.map((x) => (x.key === p.key ? next : x)))}
                  onRemove={() => update(proposals.filter((x) => x.key !== p.key))}
                />
              </Fragment>
            ))}
          </Section>
        )}
        {error && (
          <Text variant="callout" tone="danger">
            {error}
          </Text>
        )}
        <View style={styles.actions}>
          <Button
            label={count === 0 ? 'Terminer' : `Ajouter ${count} tâche${count > 1 ? 's' : ''}`}
            loading={busy}
            onPress={() => void addAccepted().then((n) => n && router.navigate('/'))}
          />
          <Button label="Revenir à la note" variant="ghost" size="md" onPress={backToEdit} />
        </View>
      </Screen>
    );
  }

  const tooLong = text.length > MAX_CAPTURE_LENGTH;

  return (
    <Screen title="Capture" subtitle="Écris ou dicte en vrac. L’IA en fait des tâches datées, tu valides." backdrop={<ScopeGlow />}>
      <View style={[styles.editor, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={setText}
          multiline
          editable={!busy}
          placeholder="Appeler le comptable jeudi matin, finir la landing, acheter des croquettes ce soir…"
          placeholderTextColor={colors.textSubtle}
          selectionColor={colors.accent}
          textAlignVertical="top"
          accessibilityLabel="Note en vrac"
          style={[type.body, styles.input, { color: colors.text }, Platform.OS === 'web' && styles.noOutline]}
        />
        <View style={styles.editorFooter}>
          <View style={styles.hint}>
            {dictation.listening ? (
              <Text variant="caption" style={{ color: colors.danger, fontFamily: 'Inter_600SemiBold' }}>
                ● J’écoute… touche le micro pour arrêter
              </Text>
            ) : micHint ? (
              <Text variant="caption" style={{ color: colors.text }}>
                Touche le micro 🎤 en bas à droite du clavier pour dicter.
              </Text>
            ) : (
              <Text variant="caption" tone="subtle">
                Exemple : « dentiste lundi 14 h, payer l’URSSAF avant le 15 »
              </Text>
            )}
          </View>
          {text.length > MAX_CAPTURE_LENGTH - 500 && (
            <Text variant="caption" tone={tooLong ? 'danger' : 'subtle'}>
              {text.length} / {MAX_CAPTURE_LENGTH}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <View style={styles.actionRow}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={dictation.listening ? 'Arrêter la dictée' : 'Dicter'}
            onPress={onMic}
            style={[
              styles.mic,
              { borderColor: dictation.listening ? colors.danger : colors.borderStrong, backgroundColor: dictation.listening ? colors.dangerSoft : colors.surface },
            ]}
          >
            <Ionicons name={dictation.listening ? 'stop' : 'mic'} size={24} color={dictation.listening ? colors.danger : colors.text} />
          </PressableScale>
          <View style={styles.flex}>
            <Button
              label={busy ? 'Analyse…' : 'Transformer en tâches'}
              icon={<Ionicons name="sparkles" size={16} color={!text.trim() || tooLong ? colors.disabledText : colors.background} />}
              loading={busy}
              disabled={!text.trim() || tooLong}
              onPress={() => void analyse()}
            />
          </View>
        </View>
        {step && (
          <Text variant="caption" tone="muted" accessibilityLiveRegion="polite">
            {step}
          </Text>
        )}
        {error && (
          <View style={styles.errorBox}>
            <Text variant="callout" tone="danger">
              {error}
            </Text>
            {canAddAsIs && !busy && (
              <Button
                label="Créer la tâche telle quelle"
                variant="secondary"
                size="md"
                icon={<Ionicons name="add" size={16} color={colors.text} />}
                onPress={() => void addAsIs().then((ok) => ok && router.navigate('/'))}
              />
            )}
          </View>
        )}
      </View>

      <NotesSection />
    </Screen>
  );
}

function Quote({ text }: { text: string }) {
  const { colors } = useTheme();
  if (!text.trim()) return null;
  return (
    <View style={[styles.quote, { borderLeftColor: colors.borderStrong }]}>
      <Text variant="callout" tone="muted" numberOfLines={4}>
        {text.trim()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.md },
  input: { minHeight: 168, padding: 0, fontSize: 17, lineHeight: 26 },
  noOutline: { outlineStyle: 'none' } as object,
  editorFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  actions: { gap: space.sm },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  mic: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  errorBox: { gap: space.sm },
  quote: { borderLeftWidth: 2, paddingLeft: space.md },
});
