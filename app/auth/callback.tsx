import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { authErrorMessage, completeMagicLink } from '@/features/auth';
import { space, useTheme } from '@/theme';

/**
 * Retour du lien magique : fokaly://auth/callback?code=… (iPhone) ou <site>/auth/callback?code=… (web).
 * Échange le code contre une session puis renvoie vers le Cockpit.
 */
export default function AuthCallbackScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (params.error_description) {
      setError(authErrorMessage(new Error(params.error_description)));
      return;
    }
    if (!params.code) {
      setError('Lien incomplet. Demande un nouveau lien.');
      return;
    }
    completeMagicLink(params.code)
      .then(() => router.replace('/'))
      .catch((e: unknown) => setError(authErrorMessage(e)));
  }, [params.code, params.error_description]);

  return (
    <Screen edges={['top', 'bottom']} scroll={false}>
      <View style={styles.center}>
        {error ? (
          <>
            <Text variant="headline" style={styles.text}>
              Connexion impossible
            </Text>
            <Text tone="muted" style={styles.text}>
              {error}
            </Text>
            <Button label="Revenir à la connexion" variant="secondary" onPress={() => router.replace('/sign-in')} />
          </>
        ) : (
          <>
            <ActivityIndicator color={colors.textSubtle} />
            <Text tone="muted">Connexion en cours…</Text>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, maxWidth: 420, alignSelf: 'center' },
  text: { textAlign: 'center' },
});
