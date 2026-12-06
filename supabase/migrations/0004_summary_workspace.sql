-- Résumé filtrable par espace (switch Pro / Perso / Partagé) et comparaison avec la période précédente.
-- Nouvelle surcharge get_summary(p_from, p_to, p_workspace) : même JSON, plus `done_prev_count`.
-- `weekly` et `heatmap` couvrent les 8 / 4 semaines qui précèdent maintenant (et non la fin d'un mois à venir).
-- p_workspace = null : tous les espaces. Pas de valeur par défaut, pour qu'un appel à 2 arguments
-- reste sans ambiguïté ; l'ancienne version à 2 arguments délègue à la nouvelle (fin du fichier).

create or replace function public.get_summary(p_from timestamptz, p_to timestamptz, p_workspace workspace)
returns jsonb language sql stable security invoker set search_path = public as $$
with
  tz as (select coalesce((select timezone from profiles where id = auth.uid()), 'Europe/Paris') as z),
  done_ev as (
    select at, workspace from task_events
    where user_id = auth.uid() and type = 'done'
      and (p_workspace is null or workspace = p_workspace)
  ),
  done_period as (select * from done_ev where at >= p_from and at < p_to)
select jsonb_build_object(
  'done_count', (select count(*) from done_period),

  -- Même durée, juste avant la période demandée.
  'done_prev_count', (
    select count(*) from done_ev where at >= p_from - (p_to - p_from) and at < p_from
  ),

  'split', (
    select coalesce(jsonb_object_agg(workspace, n), '{}'::jsonb)
    from (select workspace, count(*) n from done_period group by workspace) s
  ),

  'deadlines', (
    select jsonb_build_object(
      'kept', count(*) filter (where status = 'done' and completed_at <= due_date),
      'total', count(*)
    )
    from tasks
    where user_id = auth.uid()
      and (p_workspace is null or workspace = p_workspace)
      and due_date >= p_from and due_date < least(p_to, now())
      and status <> 'archived'
  ),

  'weekly', (
    select coalesce(jsonb_agg(jsonb_build_object('week', w, 'count', n) order by w), '[]'::jsonb)
    from (
      select date_trunc('week', at at time zone (select z from tz))::date w, count(*) n
      from done_ev
      where at >= least(p_to, now()) - interval '8 weeks' and at < p_to
      group by 1
    ) x
  ),

  'heatmap', (
    select coalesce(jsonb_agg(jsonb_build_object('dow', d, 'slot', s, 'count', n)), '[]'::jsonb)
    from (
      select extract(isodow from at at time zone (select z from tz))::int d,
             (extract(hour from at at time zone (select z from tz))::int / 3) s,
             count(*) n
      from done_ev
      where at >= least(p_to, now()) - interval '4 weeks' and at < p_to
      group by 1, 2
    ) h
  ),

  'top_postponed', (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.postpone_count desc), '[]'::jsonb)
    from (
      select id, title, workspace, postpone_count from tasks
      where user_id = auth.uid() and status = 'todo' and postpone_count >= 2
        and (p_workspace is null or workspace = p_workspace)
      order by postpone_count desc limit 5
    ) t
  )
);
$$;

revoke execute on function public.get_summary(timestamptz, timestamptz, workspace) from public, anon;
grant execute on function public.get_summary(timestamptz, timestamptz, workspace) to authenticated;

create or replace function public.get_summary(p_from timestamptz, p_to timestamptz)
returns jsonb language sql stable security invoker set search_path = public as $$
  select public.get_summary(p_from, p_to, null::workspace);
$$;
