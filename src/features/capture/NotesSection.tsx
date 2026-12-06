import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { PressableScale, Section, Separator, Text } from '@/components/ui';
import { radius, space, type, useTheme } from '@/theme';

import { useData } from '../data/DataProvider';
import type { Capture } from '../data/types';
import { dedupeNotes, matchingLines, MIN_SEARCH_LENGTH } from './search';

const RECENT = 8;

/**
 * Tes notes : chaque note capturée reste gardée, même sans tâche (une liste de codes, une référence…).
 * La recherche fouille toutes les notes, pas seulement les récentes, et montre directement la ligne trouvée.
 */
export function NotesSection({ limit = RECENT, title = true }: { limit?: number; title?: boolean }) {
  const { colors } = useTheme();
  const { captures, repo, timeZone } = useData();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Capture[] | null>(null);
  const [failed, setFailed] = useState(false);
  const searching = query.trim().length >= MIN_SEARCH_LENGTH;

  useEffect(() => {
    if (!searching) {
      setResults(null);
      return;
    }
    let live = true;
    const t = setTimeout(() => {
      repo
        .searchCaptures(query)
        .then((r) => live && (setResults(r), setFailed(false)))
        .catch(() => live && setFailed(true));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query, searching, repo]);

  if (captures.length === 0) return null;
  const all = dedupeNotes(searching ? (results ?? []) : captures);
  const list = searching ? all : all.slice(0, limit);
  const more = !searching && all.length > limit;

  return (
    <View style={styles.wrap}>
      {title && (
        <View style={styles.head}>
          <Text variant="label" tone="subtle">
            Tes notes
          </Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/notes')} hitSlop={8}>
            <Text variant="calloutStrong" tone="muted">
              {more ? `Tout voir (${all.length})` : 'Ouvrir'}
            </Text>
          </Pressable>
        </View>
      )}
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" size={16} color={colors.textSubtle} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Chercher un code, un nom, un mot…"
          placeholderTextColor={colors.textSubtle}
          selectionColor={colors.accent}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Chercher dans tes notes"
          style={[type.callout, styles.searchInput, { color: colors.text }, Platform.OS === 'web' && styles.noOutline]}
        />
        {query.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Effacer la recherche" hitSlop={10} onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={16} color={colors.textSubtle} />
          </Pressable>
        )}
      </View>
      {searching && failed ? (
        <Text variant="callout" tone="danger">
          Recherche impossible pour l’instant (connexion ?). Réessaie dans un moment.
        </Text>
      ) : searching && results && results.length === 0 ? (
        <Text variant="callout" tone="subtle">
          Aucune note ne contient « {query.trim()} ».
        </Text>
      ) : (
        list.length > 0 && (
          <Section>
            {list.map((e, i) => (
              <Fragment key={e.capture.id}>
                {i > 0 && <Separator inset={space.lg} />}
                <NoteItem capture={e.capture} count={e.count} timeZone={timeZone} query={searching ? query : ''} />
              </Fragment>
            ))}
          </Section>
        )
      )}
    </View>
  );
}

/** Une note : texte en aperçu (la ligne trouvée en tête pendant une recherche). Toucher l'ouvre en lecture. */
function NoteItem({ capture, count, timeZone, query }: { capture: Capture; count: number; timeZone: string; query: string }) {
  const { colors } = useTheme();
  const hits = query ? matchingLines(capture.content_text, query) : [];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Lire la note : ${capture.content_text.slice(0, 80)}`}
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: capture.id } })}
      scale={0.99}
      style={styles.item}
    >
      <View style={styles.flex}>
        {hits.length > 0 && (
          <View style={styles.hits}>
            {hits.map((l, i) => (
              <Text key={i} variant="calloutStrong" style={{ color: colors.text }}>
                {l}
              </Text>
            ))}
          </View>
        )}
        <Text variant="callout" tone={hits.length > 0 ? 'subtle' : undefined} numberOfLines={hits.length > 0 ? 2 : 4}>
          {capture.content_text}
        </Text>
        <Text variant="caption" tone="subtle">
          {noteDate(capture.created_at, timeZone)}
          {count > 1 ? ` · notée ${count} fois` : ''}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
    </PressableScale>
  );
}

export function noteDate(iso: string, timeZone: string): string {
  const s = new Intl.DateTimeFormat('fr-FR', { timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, paddingHorizontal: space.md, height: 44 },
  searchInput: { flex: 1, padding: 0 },
  noOutline: { outlineStyle: 'none' } as object,
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  flex: { flex: 1, gap: space.xs },
  hits: { gap: 2 },
});
