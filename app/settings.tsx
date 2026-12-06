import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { authErrorMessage, signOut, useAuth } from '@/features/auth';
import { useData } from '@/features/data/DataProvider';
import { notificationsSupported, useNotificationPrefs } from '@/features/notifications/notifications';
import { useProfile } from '@/features/profile/useProfile';
import { todayPriorities } from '@/features/tasks/sort';
import { appVersionLine } from '@/lib/appVersion';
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

      <NotificationsCard />

      <Card title="Apparence">
        <View style={styles.inline}>
          <Ionicons name="contrast-outline" size={18} color={colors.textMuted} />
          <Text tone="muted">Clair ou sombre selon le réglage du système.</Text>
        </View>
      </Card>

      <Button label="Se déconnecter" variant="danger" loading={busy} onPress={onSignOut} />
      <Text variant="caption" tone="subtle" style={styles.version}>
        {appVersionLine(deviceTz)}
      </Text>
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

function NotificationsCard() {
  const { colors } = useTheme();
  const { tasks, timeZone } = useData();
  const priorities = todayPriorities(tasks, timeZone);
  const { prefs, toggle, denied } = useNotificationPrefs({ timeZone, focusTitle: priorities[0]?.title ?? null, priorities: priorities.length });
  if (!notificationsSupported) {
    return (
      <Card title="Notifications" subtitle="Récap du dimanche soir et rappel du matin.">
        <Text tone="muted" variant="callout">
          Disponibles dans l’app iPhone (pas dans le navigateur).
        </Text>
      </Card>
    );
  }
  return (
    <Card title="Notifications" subtitle="Deux rendez-vous au maximum. Aucune relance si tu n’ouvres pas l’app.">
      <ToggleRow
        label="Récap de la semaine"
        hint="Dimanche 18:00. Pour finir la semaine la tête vide : ce qui est bouclé, ce que tu peux lâcher."
        value={prefs.weeklyRecap}
        onChange={() => void toggle('weeklyRecap')}
        tint={colors.accent}
      />
      <ToggleRow
        label="Rappel du matin"
        hint="8:30. La tâche par laquelle commencer : plus rien à choisir au réveil."
        value={prefs.morning}
        onChange={() => void toggle('morning')}
        tint={colors.accent}
      />
      {denied && (
        <View style={styles.denied}>
          <Text variant="caption" tone="danger">
            Ton iPhone bloque les notifications de Fokaly. Tu peux les réactiver dans Réglages › Fokaly › Notifications.
          </Text>
          <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} hitSlop={8}>
            <Text variant="calloutStrong">Ouvrir les Réglages</Text>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

function ToggleRow({ label, hint, value, onChange, tint }: { label: string; hint: string; value: boolean; onChange: () => void; tint: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Text>{label}</Text>
        <Text variant="caption" tone="subtle">
          {hint}
        </Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: tint }} accessibilityLabel={label} />
    </View>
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
  version: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  value: { flexShrink: 1, textAlign: 'right' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  center: { textAlign: 'center' },
  flex: { flex: 1 },
  denied: { gap: space.xs },
});
