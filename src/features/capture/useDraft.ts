import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

const KEY = 'fokaly.captureDraft';

/**
 * Brouillon de la note, enregistré sur l'appareil à chaque frappe (comme Notes).
 * Une note non envoyée (pas de réseau, IA indisponible) n'est jamais perdue.
 */
export function useDraft() {
  const [text, setTextState] = useState('');
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v && setTextState(v))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  const setText = useCallback((v: string) => {
    setTextState(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      (v ? AsyncStorage.setItem(KEY, v) : AsyncStorage.removeItem(KEY)).catch(() => undefined);
    }, 300);
  }, []);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setTextState('');
    AsyncStorage.removeItem(KEY).catch(() => undefined);
  }, []);

  return { text, setText, clear, loaded };
}
