import { supabase } from '@/lib/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/**
 * Envoie un code à 6 chiffres par email (crée le compte s'il n'existe pas).
 * Le modèle d'email « Magic Link » de Supabase doit contenir {{ .Token }}.
 */
export async function sendEmailCode(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, token: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Message lisible pour les erreurs Supabase les plus courantes. */
export function authErrorMessage(e: unknown): string {
  const message = e instanceof Error ? e.message : String(e);
  if (/rate limit|security purposes/i.test(message)) return 'Trop de tentatives. Réessaie dans une minute.';
  if (/expired|invalid/i.test(message)) return 'Code invalide ou expiré.';
  if (/network|fetch/i.test(message)) return 'Connexion impossible. Vérifie ton réseau.';
  return message;
}
