import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/**
 * Adresse de retour du lien magique : fokaly://auth/callback sur iPhone, <site>/auth/callback sur le web.
 * Écrite en dur sur iPhone : Linking.createURL('/auth/callback') donne fokaly:///auth/callback (3 barres),
 * que Supabase refuse dans sa liste d'adresses autorisées (il retombait alors sur la Site URL).
 */
export function magicLinkRedirectUrl(): string {
  return Platform.OS === 'web' ? Linking.createURL('/auth/callback') : 'fokaly://auth/callback';
}

/**
 * Envoie un lien de connexion par email (crée le compte s'il n'existe pas).
 * Le lien doit être ouvert sur le même appareil (flux PKCE : le vérificateur est stocké localement).
 */
export async function sendMagicLink(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true, emailRedirectTo: magicLinkRedirectUrl() },
  });
  if (error) throw error;
}

/** Échange le code reçu dans l'URL de retour contre une session. */
export async function completeMagicLink(code: string): Promise<void> {
  const { error } = await supabase.auth.exchangeCodeForSession(code);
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
  if (/code verifier|both auth code and code verifier/i.test(message))
    return 'Ouvre le lien sur l’appareil où tu l’as demandé.';
  if (/expired|invalid/i.test(message)) return 'Lien invalide ou expiré. Demande-en un nouveau.';
  if (/network|fetch/i.test(message)) return 'Connexion impossible. Vérifie ton réseau.';
  return message;
}
