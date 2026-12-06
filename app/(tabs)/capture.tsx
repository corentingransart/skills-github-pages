import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { Fragment, useCallback, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, Section, Separator, Text } from '@/components/ui';
import { MAX_CAPTURE_LENGTH } from '@/features/capture/limits';
import { captureErrorMessages } from '@/features/capture/messages';
import { ProposalRow, type Proposal } from '@/features/capture/ProposalRow';
import { useDraft } from '@/features/capture/useDraft';
import { useData } from '@/features/data/DataProvider';
import { CaptureError, type Capture } from '@/features/data/types';
import { radius, space, type, useTheme } from '@/theme';

type Mode = { kind: 'edit' } | { kind: 'review'; captureId: string; proposals: Proposal[] };

export default function CaptureScreen() {
  const { colors } = useTheme();
  const { repo, timeZone, objectives, captures, addTasks, reloadCaptures, showToast } = useData();
  const { text, setText, clear } = useDraft();
  const [mode, setMode] = useState<Mode>({ kind: 'edit' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  // Champ prêt à écrire dès l'ouverture de l'onglet (CLAUDE.md, section 10).
  useFocusEffect(
    useCallback(() => {
      if (mode.kind !== 'edit') return;
      const t = setTimeout(() => input.current?.focus(), 250);
      return () => clearTimeout(t);
    }, [mode.kind]),
  );

  async function analyse() {
    const note = text.trim();
    if (!note) return;
    setBusy(true);
    setError(null);
    try {
      const res = await repo.parseCapture(note);
      setMode({
        kind: 'review',
        captureId: res.capture_id,
        proposals: res.tasks.map((t, i) => ({ ...t, key: `${res.capture_id}-${i}`, accepted: true })),
      });
    } catch (e) {
      const code = e instanceof CaptureError ? e.code : 'unknown';
      setError(captureErrorMessages[code]);
      // Enregistrée côté serveur : la note est dans l'historique, le brouillon peut partir.
      if (e instanceof CaptureError && e.captureId) clear();
    } finally {
      setBusy(false);
      void reloadCaptures().catch(() => undefined);
    }
  }

  async function addAccepted(proposals: Proposal[], captureId: string) {
    const accepted = proposals.filter((p) => p.accepted && p.title.trim());
    setBusy(true);
    try {
      await addTasks(
        accepted.map(({ key: _key, accepted: _accepted, ...t }) => ({ ...t, title: t.title.trim() })),
        captureId,
      );
      clear();
      setMode({ kind: 'edit' });
      const n = accepted.length;
      showToast(n === 0 ? 'Note gardée, aucune tâche ajoutée' : `${n} tâche${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}`);
      if (n > 0) router.navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (mode.kind === 'review') {
    const { proposals, captureId } = mode;
    const count = proposals.filter((p) => p.accepted && p.title.trim()).length;
    const update = (next: Proposal[]) => setMode({ ...mode, proposals: next });
    return (
      <Screen
        title={proposals.length === 0 ? 'Aucune tâche' : 'À valider'}
        subtitle="Rien n’est ajouté sans ton accord. Touche un élément pour le corriger."
      >
        <Quote text={text} />
        {proposals.length === 0 ? (
          <Text tone="muted">
            L’IA n’a trouvé aucune action dans cette note (une idée, une info…). Elle reste dans tes notes récentes.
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
            onPress={() => void addAccepted(proposals, captureId)}
          />
          <Button label="Revenir à la note" variant="ghost" size="md" onPress={() => setMode({ kind: 'edit' })} />
        </View>
      </Screen>
    );
  }

  const tooLong = text.length > MAX_CAPTURE_LENGTH;

  return (
    <Screen title="Capture" subtitle="Écris ou dicte en vrac. L’IA en fait des tâches datées, tu valides.">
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
            <Ionicons name="mic-outline" size={14} color={colors.textSubtle} />
            <Text variant="caption" tone="subtle">
              {Platform.OS === 'web' ? 'Sur iPhone, dicte avec le micro du clavier' : 'Dicte avec le micro du clavier'}
            </Text>
          </View>
          {text.length > MAX_CAPTURE_LENGTH - 500 && (
            <Text variant="caption" tone={tooLong ? 'danger' : 'subtle'}>
              {text.length} / {MAX_CAPTURE_LENGTH}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          label={busy ? 'Analyse…' : 'Transformer en tâches'}
          icon={<Ionicons name="sparkles" size={16} color={colors.onAccent} />}
          loading={busy}
          disabled={!text.trim() || tooLong}
          onPress={() => void analyse()}
        />
        {error && (
          <Text variant="callout" tone="danger">
            {error}
          </Text>
        )}
      </View>

      {captures.length > 0 && (
        <Section title="Notes récentes">
          {captures.slice(0, 8).map((c, i) => (
            <Fragment key={c.id}>
              {i > 0 && <Separator inset={space.lg} />}
              <CaptureItem capture={c} timeZone={timeZone} onReuse={() => setText(c.content_text)} />
            </Fragment>
          ))}
        </Section>
      )}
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

function CaptureItem({ capture, timeZone, onReuse }: { capture: Capture; timeZone: string; onReuse: () => void }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const when = new Intl.DateTimeFormat('fr-FR', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(capture.created_at));
  return (
    <View style={styles.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <Text variant="callout" numberOfLines={open ? undefined : 2}>
          {capture.content_text}
        </Text>
      </Pressable>
      <View style={styles.itemMeta}>
        <Text variant="caption" tone="subtle">
          {when.charAt(0).toUpperCase() + when.slice(1)}
          {capture.processed_at ? '' : ' · pas encore analysée'}
        </Text>
        {open && (
          <Pressable accessibilityRole="button" onPress={onReuse} hitSlop={8}>
            <Text variant="caption" style={{ color: colors.text, fontWeight: '600' }}>
              Reprendre dans l’éditeur
            </Text>
          </Pressable>
        )}
      </View>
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
  quote: { borderLeftWidth: 2, paddingLeft: space.md },
  item: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs },
  itemMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
});
