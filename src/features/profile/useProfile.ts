import { useCallback, useEffect, useState } from 'react';

import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Profile = Database['public']['Tables']['profiles']['Row'];

/** Lit le profil créé par le trigger `on_auth_user_created` (critère de fin de Phase 0). */
export function useProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error: err } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    setProfile(data);
    setError(err ? err.message : data ? null : 'Profil introuvable : la migration 0001 est-elle appliquée ?');
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateTimezone = useCallback(
    async (timezone: string) => {
      if (!userId) return;
      const { error: err } = await supabase.from('profiles').update({ timezone }).eq('id', userId);
      if (err) setError(err.message);
      else await load();
    },
    [userId, load],
  );

  return { profile, error, loading, reload: load, updateTimezone };
}
