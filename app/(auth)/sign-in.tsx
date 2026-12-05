import * as AppleAuthentication from 'expo-apple-authentication';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { FokalyMark } from '@/components/brand/FokalyMark';
import { Button, Card, Screen, Text, TextField } from '@/components/ui';
import {
  authErrorMessage,
  canUsePreview,
  isAppleSignInAvailable,
  isValidEmail,
  sendMagicLink,
  signInWithApple,
  useAuth,
} from '@/features/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { brand, radius, space, useTheme } from '@/theme';

type Step = 'email' | 'sent';

const RESEND_DELAY_S = 60;

export default function SignInScreen() {
  const { colors, scheme } = useTheme();
  const { enterPreview } = useAuth();

  const [appleAvailable, setAppleAvailable] = useState(false);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    isAppleSignInAvailable().then(setAppleAvailable).catch(() => setAppleAvailable(false));
  }, []);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const onApple = () => run(signInWithApple);

  const onSendLink = () =>
    run(async () => {
      if (!isValidEmail(email)) throw new Error('Adresse email invalide.');
      await sendMagicLink(email);
      setStep('sent');
      setCooldown(RESEND_DELAY_S);
    });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']}>
        <View style={styles.hero}>
          <FokalyMark size={72} />
          <Text variant="display" style={styles.center} accessibilityLabel="Fokaly">
            {brand.wordmark}
            <Text variant="display" style={{ color: colors.accent }}>
              .
            </Text>
          </Text>
          <Text tone="muted" style={[styles.center, styles.promise]}>
            Tu notes en vrac, l’app te montre où tu en es, en chiffres.
          </Text>
        </View>

        {!isSupabaseConfigured && (
          <Card style={{ backgroundColor: colors.neutralSoft, borderColor: 'transparent' }}>
            <Text variant="bodyStrong">
              Supabase n’est pas configuré
            </Text>
            <Text variant="caption" tone="muted">
              Copie .env.example en .env, renseigne l’URL et la clé anon du projet, puis relance « npx expo start ».
            </Text>
          </Card>
        )}

        <View style={styles.form}>
          {appleAvailable && step === 'email' && (
            <>
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={
                  scheme === 'dark'
                    ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                    : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                }
                cornerRadius={radius.md}
                style={styles.apple}
                onPress={onApple}
              />
              <View style={styles.dividerRow}>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <Text variant="caption" tone="subtle">
                  ou
                </Text>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              </View>
            </>
          )}

          {step === 'email' ? (
            <>
              <TextField
                label="Email"
                placeholder="toi@exemple.fr"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={onSendLink}
              />
              <Button
                label="Recevoir un lien de connexion"
                variant={appleAvailable ? 'secondary' : 'primary'}
                loading={busy}
                disabled={!isSupabaseConfigured || email.length === 0}
                onPress={onSendLink}
              />
            </>
          ) : (
            <View style={styles.sent}>
              <View style={[styles.mailIcon, { backgroundColor: colors.neutralSoft }]}>
                <Ionicons name="mail-outline" size={24} color={colors.text} />
              </View>
              <Text variant="headline" style={styles.center}>
                Vérifie ta boîte mail
              </Text>
              <Text tone="muted" style={styles.center}>
                Un lien de connexion est parti à <Text variant="bodyStrong">{email.trim()}</Text>. Ouvre-le sur cet
                appareil{Platform.OS === 'web' ? ', dans ce navigateur' : ''} : tu seras connecté automatiquement.
              </Text>
              <Text variant="caption" tone="subtle" style={styles.center}>
                Rien reçu ? Regarde dans les spams.
              </Text>
              <Button
                label={cooldown > 0 ? `Renvoyer le lien (${cooldown} s)` : 'Renvoyer le lien'}
                variant="secondary"
                size="md"
                loading={busy}
                disabled={cooldown > 0}
                onPress={onSendLink}
              />
              <Button
                label="Changer d’adresse"
                variant="ghost"
                size="md"
                onPress={() => {
                  setStep('email');
                  setError(null);
                }}
              />
            </View>
          )}

          {error && (
            <Text variant="caption" tone="danger" style={styles.center}>
              {error}
            </Text>
          )}

          {canUsePreview && (
            <Button label="Explorer sans compte (aperçu dev)" variant="ghost" size="md" onPress={enterPreview} />
          )}
        </View>

      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: space.md, paddingTop: space.xxxl, paddingBottom: space.xl },
  promise: { maxWidth: 320 },
  center: { textAlign: 'center' },
  form: { gap: space.md, width: '100%', maxWidth: 420, alignSelf: 'center' },
  apple: { height: 52, width: '100%' },
  sent: { alignItems: 'center', gap: space.md },
  mailIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginVertical: space.xs },
  divider: { flex: 1, height: StyleSheet.hairlineWidth },
});
