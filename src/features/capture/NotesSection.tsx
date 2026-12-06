import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Section, Separator, Text } from '@/components/ui';
import { radius, space, type, useTheme } from '@/theme';

import { useData } from '../data/DataProvider';
import type { Capture } from '../data/types';
import { matchingLines, MIN_SEARCH_LENGTH } from './search';

const RECENT = 8;

/**
 * Tes notes : chaque note capturée reste gardée, même sans tâche (une liste de codes, une référence…).
 * La recherche fouille toutes les notes, pas seulement les récentes, et montre directement la ligne trouvée.
 */
export function NotesSection({ onReuse }: { onReuse: (text: string) => void }) {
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
  const list = searching ? (results ?? []) : captures.slice(0, RECENT);

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text variant="label" tone="subtle">
          Tes notes
        </Text>
        <Text variant="caption" tone="subtle">
          Gardées même sans tâche
        </Text>
      </View>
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
            {list.map((c, i) => (
              <Fragment key={c.id}>
                {i > 0 && <Separator inset={space.lg} />}
                <NoteItem capture={c} timeZone={timeZone} query={searching ? query : ''} onReuse={() => onReuse(c.content_text)} />
              </Fragment>
            ))}
          </Section>
        )
      )}
    </View>
  );
}

function NoteItem({ capture, timeZone, query, onReuse }: { capture: Capture; timeZone: string; query: string; onReuse: () => void }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const hits = query ? matchingLines(capture.content_text, query) : [];
  const when = new Intl.DateTimeFormat('fr-FR', { timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
    new Date(capture.created_at),
  );
  return (
    <View style={styles.item}>
      {hits.length > 0 && !open && (
        <View style={styles.hits}>
          {hits.map((l, i) => (
            <Text key={i} variant="calloutStrong" style={{ color: colors.text }} selectable>
              {l}
            </Text>
          ))}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <Text variant="callout" tone={hits.length > 0 && !open ? 'subtle' : undefined} numberOfLines={open ? undefined : 2} selectable={open}>
          {capture.content_text}
        </Text>
      </Pressable>
      <View style={styles.meta}>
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
  wrap: { gap: space.md },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, paddingHorizontal: space.md, height: 44 },
  searchInput: { flex: 1, padding: 0 },
  noOutline: { outlineStyle: 'none' } as object,
  item: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs },
  hits: { gap: 2 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
});
