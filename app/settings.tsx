import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { authErrorMessage, signOut, useAuth } from '@/features/auth';
import { useProfile } from '@/features/profile/useProfile';
import { deviceTimeZone } from '@/lib/dates';
import { space, useTheme } from '@/theme';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { session, preview, exitPreview } = useAuth();
  const user = session?.user;
  const { profile, error, loading, updateTimezone } = useProfile(user?.id);
  const [busy, setBusy] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const deviceTz = deviceTimeZone();

  async function onSignOut() {
    if (preview) return exitPreview();
    setBusy(true);
    try {
      await signOut();
    } catch (e) {
      setSignOutError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const provider = user?.app_metadata.provider;

  return (
    <Screen edges={[]}>
      <Card title="Compte">
        <Row label="Connecté avec" value={preview ? 'Mode aperçu' : provider === 'apple' ? 'Apple' : 'Email'} />
        <Row label="Email" value={preview ? '—' : (user?.email ?? 'Masqué par Apple')} />
        <Row
          label="Profil en base"
          right={
            preview ? (
              <Badge label="Aperçu" />
            ) : loading ? (
              <Badge label="…" />
            ) : profile ? (
              <Badge label="Créé" tone="success" />
            ) : (
              <Badge label="Absent" tone="danger" />
            )
          }
        />
        {error && !preview && (
          <Text variant="caption" tone="danger">
            {error}
          </Text>
        )}
      </Card>

      <Card title="Fuseau horaire" subtitle="Sert aux échéances et aux périodes du Résumé.">
        <Row label="Profil" value={profile?.timezone ?? '—'} />
        <Row label="Appareil" value={deviceTz} />
        {profile && profile.timezone !== deviceTz && (
          <Button
            label="Utiliser le fuseau de l’appareil"
            variant="secondary"
            size="md"
            onPress={() => updateTimezone(deviceTz)}
          />
        )}
      </Card>

      <Card title="Apparence">
        <View style={styles.inline}>
          <Ionicons name="contrast-outline" size={18} color={colors.textMuted} />
          <Text tone="muted">Clair ou sombre selon le réglage du système.</Text>
        </View>
      </Card>

      <Button label="Se déconnecter" variant="danger" loading={busy} onPress={onSignOut} />
      {signOutError && (
        <Text variant="caption" tone="danger">
          {signOutError}
        </Text>
      )}
      <Text variant="caption" tone="subtle" style={styles.center}>
        Abonnement, confidentialité et suppression du compte arrivent en phase 4.
      </Text>
    </Screen>
  );
}

function Row({ label, value, right }: { label: string; value?: string; right?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text tone="muted">{label}</Text>
      {right ?? (
        <Text variant="callout" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  value: { flexShrink: 1, textAlign: 'right' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  center: { textAlign: 'center' },
});
