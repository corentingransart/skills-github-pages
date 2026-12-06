import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { noteDate } from '@/features/capture/NotesSection';
import { useData } from '@/features/data/DataProvider';
import type { Capture } from '@/features/data/types';
import { radius, space, useTheme } from '@/theme';

/** Lire une note en entier. Copier passe par le menu Partager d'iOS ; reprendre dans l'éditeur reste secondaire. */
export default function NoteScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { captures, repo, timeZone } = useData();
  const cached = captures.find((c) => c.id === id) ?? null;
  const [note, setNote] = useState<Capture | null>(cached);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (cached || !id) return;
    repo
      .getCapture(id)
      .then((c) => (c ? setNote(c) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [cached, id, repo]);

  if (!note) {
    return (
      <Screen edges={[]}>
        {missing ? <Text tone="muted">Note introuvable (supprimée, ou pas de connexion).</Text> : <ActivityIndicator color={colors.textSubtle} />}
      </Screen>
    );
  }

  return (
    <Screen edges={[]} eyebrow={noteDate(note.created_at, timeZone)}>
      <View style={[styles.paper, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text selectable style={styles.body}>
          {note.content_text}
        </Text>
      </View>
      <Text variant="caption" tone="subtle">
        Appui long sur le texte pour en copier une partie.
      </Text>
      <View style={styles.actions}>
        <Button
          label="Copier ou partager"
          variant="secondary"
          icon={<Ionicons name="share-outline" size={16} color={colors.text} />}
          onPress={() => void Share.share({ message: note.content_text })}
        />
        <Button
          label="Reprendre dans l’éditeur"
          variant="ghost"
          size="md"
          onPress={() => {
            router.dismissAll();
            router.navigate({ pathname: '/capture', params: { reuse: note.id } });
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  paper: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.lg },
  body: { fontSize: 17, lineHeight: 26 },
  actions: { gap: space.sm },
});
