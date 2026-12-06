import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

import { CaptureError, type CaptureErrorCode, type ParseResult, type Repo, type Summary, type Task } from './types';

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error('Réponse vide');
  return res.data;
}

const KNOWN_CODES: readonly CaptureErrorCode[] = ['llm_not_configured', 'rate_limited', 'invalid_text', 'llm_error'];

export const supabaseRepo: Repo = {
  kind: 'supabase',

  async timeZone() {
    const { data } = await supabase.from('profiles').select('timezone').maybeSingle();
    return data?.timezone ?? 'Europe/Paris';
  },

  async listOpenTasks() {
    return check(await supabase.from('tasks').select('*').eq('status', 'todo').order('due_date', { ascending: true, nullsFirst: false }));
  },

  async insertTasks(tasks, captureId) {
    if (tasks.length === 0) return [];
    const rows = tasks.map((t) => ({ ...t, capture_id: captureId }));
    return check(await supabase.from('tasks').insert(rows).select('*'));
  },

  async updateTask(id, patch) {
    return check(await supabase.from('tasks').update(patch).eq('id', id).select('*').single()) as Task;
  },

  async deleteTask(id) {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listObjectives() {
    return check(
      await supabase.from('objectives_with_progress').select('*').eq('archived', false).order('created_at', { ascending: true }),
    );
  },

  async createObjective(input) {
    const { error } = await supabase.from('objectives').insert(input);
    if (error) throw new Error(error.message);
  },

  async updateObjective(id, patch) {
    const { error } = await supabase.from('objectives').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listCaptures(limit) {
    return check(await supabase.from('raw_captures').select('*').order('created_at', { ascending: false }).limit(limit));
  },

  async parseCapture(text) {
    const { data, error } = await supabase.functions.invoke<ParseResult>('parse-capture', { body: { text } });
    if (!error && data) return data;
    if (error instanceof FunctionsFetchError) throw new CaptureError('network');
    if (error instanceof FunctionsHttpError) {
      const body = (await (error.context as Response).json().catch(() => null)) as { error?: string; capture_id?: string } | null;
      const code = KNOWN_CODES.find((c) => c === body?.error) ?? 'unknown';
      throw new CaptureError(code, body?.capture_id ?? null);
    }
    throw new CaptureError('unknown');
  },

  async getSummary(from, to, workspace) {
    const data = check(
      await supabase.rpc('get_summary', { p_from: from.toISOString(), p_to: to.toISOString(), p_workspace: workspace }),
    );
    return data as unknown as Summary;
  },
};
