import Ionicons from '@expo/vector-icons/Ionicons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Text, TextField } from '@/components/ui';
import {
  authErrorMessage,
  canUsePreview,
  isAppleSignInAvailable,
  isValidEmail,
  sendEmailCode,
  signInWithApple,
  useAuth,
  verifyEmailCode,
} from '@/features/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { radius, space, useTheme } from '@/theme';

type Step = 'email' | 'code';

export default function SignInScreen() {
  const { colors, scheme } = useTheme();
  const { enterPreview } = useAuth();

  const [appleAvailable, setAppleAvailable] = useState(false);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const onSendCode = () =>
    run(async () => {
      if (!isValidEmail(email)) throw new Error('Adresse email invalide.');
      await sendEmailCode(email);
      setStep('code');
    });

  const onVerify = () => run(() => verifyEmailCode(email, code));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']}>
        <View style={styles.hero}>
          <View style={[styles.logo, { backgroundColor: colors.accent }]}>
            <Ionicons name="pulse" size={28} color={colors.onAccent} />
          </View>
          <Text variant="display" style={styles.center}>
            [NOM_APP]
          </Text>
          <Text tone="muted" style={[styles.center, styles.promise]}>
            Tu notes en vrac, l’app te montre où tu en es, en chiffres.
          </Text>
        </View>

        {!isSupabaseConfigured && (
          <Card style={{ backgroundColor: colors.warningSoft, borderColor: 'transparent' }}>
            <Text variant="callout" style={{ color: colors.warning }}>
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
                onSubmitEditing={onSendCode}
              />
              <Button
                label="Recevoir un code"
                variant={appleAvailable ? 'secondary' : 'primary'}
                loading={busy}
                disabled={!isSupabaseConfigured || email.length === 0}
                onPress={onSendCode}
              />
            </>
          ) : (
            <>
              <Text tone="muted">
                Code envoyé à <Text variant="callout">{email.trim()}</Text>. Il expire dans une heure.
              </Text>
              <TextField
                label="Code à 6 chiffres"
                placeholder="123456"
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
                autoFocus
                onSubmitEditing={onVerify}
              />
              <Button label="Se connecter" loading={busy} disabled={code.length !== 6} onPress={onVerify} />
              <Button
                label="Changer d’adresse"
                variant="ghost"
                size="md"
                onPress={() => {
                  setStep('email');
                  setCode('');
                  setError(null);
                }}
              />
            </>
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
  logo: { width: 64, height: 64, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  promise: { maxWidth: 320 },
  center: { textAlign: 'center' },
  form: { gap: space.md, width: '100%', maxWidth: 420, alignSelf: 'center' },
  apple: { height: 52, width: '100%' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginVertical: space.xs },
  divider: { flex: 1, height: StyleSheet.hairlineWidth },
});
