import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PhaseNote } from '@/components/layout/PhaseNote';
import { Badge, Button, Card, Screen, Text, TextField } from '@/components/ui';
import { space } from '@/theme';

const MAX_LENGTH = 4000;

export default function CaptureScreen() {
  const [text, setText] = useState('');

  return (
    <Screen title="Capture" subtitle="Écris ou dicte en vrac, une ou plusieurs choses à faire.">
      <Card padded>
        <TextField
          placeholder="Appeler le comptable jeudi matin, finir la landing et acheter des croquettes ce soir…"
          value={text}
          onChangeText={setText}
          multiline
          maxLength={MAX_LENGTH}
          textAlignVertical="top"
          style={styles.input}
        />
        <View style={styles.footer}>
          <Text variant="caption" tone="subtle">
            {text.length} / {MAX_LENGTH}
          </Text>
          <Button label="Envoyer" size="md" fullWidth={false} disabled />
        </View>
      </Card>

      <Card title="Exemple de proposition IA" subtitle="Tu valides chaque tâche avant qu’elle soit ajoutée.">
        <View style={styles.example}>
          <Text variant="callout">Appeler le comptable</Text>
          <View style={styles.badges}>
            <Badge workspace="pro" />
            <Badge label="Jeu. 09:00" />
          </View>
        </View>
        <View style={styles.example}>
          <Text variant="callout">Acheter des croquettes</Text>
          <View style={styles.badges}>
            <Badge workspace="perso" />
            <Badge label="Auj. 19:00" />
          </View>
        </View>
      </Card>

      <PhaseNote phase={1} text="Analyse IA de la note et aperçu des tâches." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 160, borderWidth: 0, paddingHorizontal: 0 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  example: { gap: space.xs },
  badges: { flexDirection: 'row', gap: space.sm },
});
