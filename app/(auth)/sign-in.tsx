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
import { brand, radius, space, useTheme, workspaceColor } from '@/theme';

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
      <Screen edges={['top', 'bottom']} keyboardDone={false}>
        <View style={styles.hero}>
          <FokalyMark size={56} />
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

        {step === 'email' && <CaptureExample />}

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
                appareil{Platform.OS === 'web' ? ', dans ce navigateur' : ''} : la connexion se fait toute seule.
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

          {step === 'email' && (
            <Text variant="caption" tone="subtle" style={styles.center}>
              Pas de mot de passe à retenir. Tes tâches sont stockées en Europe (Paris).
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

/** Ce que tu obtiens, avant de créer un compte : une vraie note en vrac et ce que Fokaly en fait. */
const EXAMPLE = {
  note: 'dentiste lundi 14h, payer l’urssaf avant le 15, relancer Paul pour le devis',
  tasks: [
    { title: 'Aller chez le dentiste', when: 'Lun. 14:00', ws: 'perso' },
    { title: 'Payer l’URSSAF', when: 'Avant le 15', ws: 'pro' },
    { title: 'Relancer Paul pour le devis', when: 'Sans date', ws: 'pro' },
  ],
} as const;

function CaptureExample() {
  const { colors } = useTheme();
  return (
    <View style={[styles.example, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel="Exemple de capture">
      <Text variant="caption" tone="subtle">
        Tu écris (ou dictes) :
      </Text>
      <Text variant="callout" style={styles.exampleNote}>
        « {EXAMPLE.note} »
      </Text>
      <View style={styles.exampleArrow}>
        <Ionicons name="sparkles" size={13} color={colors.textMuted} />
        <Text variant="caption" tone="subtle">
          Fokaly en fait, en quelques secondes :
        </Text>
      </View>
      {EXAMPLE.tasks.map((t) => (
        <View key={t.title} style={styles.exampleRow}>
          <View style={[styles.exampleDot, { backgroundColor: workspaceColor(colors, t.ws) }]} />
          <Text variant="callout" style={styles.flex} numberOfLines={1}>
            {t.title}
          </Text>
          <Text variant="caption" tone="muted">
            {t.when}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  example: { gap: space.xs + 2, width: '100%', maxWidth: 420, alignSelf: 'center', borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.md, marginBottom: space.lg },
  exampleNote: { fontStyle: 'italic' },
  exampleArrow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  exampleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  exampleDot: { width: 8, height: 8, borderRadius: 4 },
  hero: { alignItems: 'center', gap: space.sm, paddingTop: space.xl, paddingBottom: space.lg },
  promise: { maxWidth: 320 },
  center: { textAlign: 'center' },
  form: { gap: space.md, width: '100%', maxWidth: 420, alignSelf: 'center' },
  apple: { height: 52, width: '100%' },
  sent: { alignItems: 'center', gap: space.md },
  mailIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginVertical: space.xs },
  divider: { flex: 1, height: StyleSheet.hairlineWidth },
});
