// Edge Function parse-capture (CLAUDE.md, section 7).
// Enregistre la note brute, demande au modèle une proposition de tâches, la renvoie sans rien insérer dans `tasks` :
// l'utilisateur valide d'abord dans l'app.
//
// Secrets : ANTHROPIC_API_KEY (ou LLM_API_KEY), LLM_MODEL facultatif (défaut claude-haiku-5-5).
import Anthropic from 'npm:@anthropic-ai/sdk@1.17.0';
import { createClient } from 'jsr:@supabase/supabase-js@2';

import {
  buildSystemPrompt,
  DAILY_CAPTURE_LIMIT,
  DEFAULT_MODEL,
  messageParams,
  sanitizeTasks,
  validateText,
  type ObjectiveRef,
} from './core.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const apiKey = Deno.env.get('ANTHROPIC_API_KEY') ?? Deno.env.get('LLM_API_KEY') ?? '';
const model = Deno.env.get('LLM_MODEL') || DEFAULT_MODEL;
const anthropic = apiKey ? new Anthropic({ apiKey, maxRetries: 1, timeout: 20_000 }) : null;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'unauthorized' }, 401);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user } } = await supabase.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
  if (!user) return json({ error: 'unauthorized' }, 401);

  const body = await req.json().catch(() => null);
  const text = validateText(body?.text);
  if (!text) return json({ error: 'invalid_text' }, 400);

  // Garde-fou coût : 100 captures / 24 h / utilisateur.
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await supabase.from('raw_captures').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if ((count ?? 0) >= DAILY_CAPTURE_LIMIT) return json({ error: 'rate_limited' }, 429);

  const [{ data: profile }, { data: objectives }] = await Promise.all([
    supabase.from('profiles').select('timezone').eq('id', user.id).single(),
    supabase.from('objectives').select('id,title,workspace').eq('archived', false),
  ]);
  const timeZone: string = profile?.timezone ?? 'Europe/Paris';
  const objectiveRefs = (objectives ?? []) as ObjectiveRef[];

  // La note est gardée même si l'IA échoue : elle reste dans l'historique.
  const { data: capture, error } = await supabase.from('raw_captures').insert({ content_text: text }).select('id').single();
  if (error || !capture) return json({ error: 'db_error' }, 500);

  if (!anthropic) return json({ error: 'llm_not_configured', capture_id: capture.id }, 503);

  const system = buildSystemPrompt({ now: new Date(), timeZone, objectives: objectiveRefs });

  let raw: unknown;
  try {
    const response = await anthropic.messages.create(messageParams(system, text, model));
    if (response.stop_reason === 'refusal') return json({ error: 'llm_refused', capture_id: capture.id }, 422);
    const block = response.content.find((b) => b.type === 'text');
    raw = block && block.type === 'text' ? JSON.parse(block.text) : null;
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) {
      console.error('Clé Anthropic refusée');
      return json({ error: 'llm_not_configured', capture_id: capture.id }, 503);
    }
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'llm_busy', capture_id: capture.id }, 503);
    if (e instanceof Anthropic.APIError) console.error(`Anthropic ${e.status}: ${e.message}`);
    else console.error(e);
    return json({ error: 'llm_error', capture_id: capture.id }, 502);
  }

  const tasks = sanitizeTasks(raw, new Set(objectiveRefs.map((o) => o.id)));
  await supabase.from('raw_captures').update({ processed_at: new Date().toISOString() }).eq('id', capture.id);
  return json({ capture_id: capture.id, tasks });
});
