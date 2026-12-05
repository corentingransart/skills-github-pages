-- Phase 0 : schéma initial (source : CLAUDE.md, section 6)

-- Types
create type workspace as enum ('pro', 'perso', 'partage');
create type task_status as enum ('todo', 'done', 'archived');
create type task_priority as enum ('low', 'medium', 'high');
create type task_event_type as enum ('created', 'done', 'reopened', 'postponed', 'archived');
create type progress_mode as enum ('tasks', 'manual');

-- Profils
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  timezone text not null default 'Europe/Paris',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();

-- Objectifs
create table public.objectives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  workspace workspace not null default 'pro',
  progress_mode progress_mode not null default 'tasks',
  target_value numeric not null check (target_value > 0),
  current_value numeric not null default 0,      -- utilisé si progress_mode = 'manual'
  unit text not null default 'tâches',
  start_date date not null default current_date,
  deadline date,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- Captures brutes
create table public.raw_captures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  content_text text not null check (char_length(content_text) <= 4000),
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Tâches
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  objective_id uuid references public.objectives on delete set null,
  capture_id uuid references public.raw_captures on delete set null,
  title text not null,
  workspace workspace not null default 'perso',
  status task_status not null default 'todo',
  priority task_priority not null default 'medium',
  due_date timestamptz,
  postpone_count int not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_status_idx on public.tasks (user_id, status);
create index tasks_user_due_idx on public.tasks (user_id, due_date);

-- Événements (source de toutes les statistiques)
create table public.task_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  task_id uuid references public.tasks on delete set null,
  type task_event_type not null,
  workspace workspace not null,
  at timestamptz not null default now()
);

create index task_events_user_type_at_idx on public.task_events (user_id, type, at);

-- Triggers d'événements
create function public.tasks_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into task_events (user_id, task_id, type, workspace)
  values (new.user_id, new.id, 'created', new.workspace);
  return new;
end $$;

create trigger trg_tasks_after_insert
after insert on public.tasks for each row execute function public.tasks_after_insert();

create function public.tasks_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();

  if new.status = 'done' and old.status <> 'done' then
    new.completed_at := now();
    insert into task_events (user_id, task_id, type, workspace)
    values (new.user_id, new.id, 'done', new.workspace);
  elsif old.status = 'done' and new.status = 'todo' then
    new.completed_at := null;
    insert into task_events (user_id, task_id, type, workspace)
    values (new.user_id, new.id, 'reopened', new.workspace);
  elsif new.status = 'archived' and old.status <> 'archived' then
    insert into task_events (user_id, task_id, type, workspace)
    values (new.user_id, new.id, 'archived', new.workspace);
  end if;

  if new.status = 'todo'
     and old.due_date is not null and new.due_date is not null
     and new.due_date > old.due_date then
    new.postpone_count := old.postpone_count + 1;
    insert into task_events (user_id, task_id, type, workspace)
    values (new.user_id, new.id, 'postponed', new.workspace);
  end if;

  return new;
end $$;

create trigger trg_tasks_before_update
before update on public.tasks for each row execute function public.tasks_before_update();

-- Progression des objectifs
create view public.objectives_with_progress with (security_invoker = true) as
select o.*,
  case when o.progress_mode = 'tasks'
    then (select count(*) from public.tasks t where t.objective_id = o.id and t.status = 'done')
    else o.current_value
  end as progress
from public.objectives o;

-- RLS
alter table public.profiles enable row level security;
alter table public.objectives enable row level security;
alter table public.raw_captures enable row level security;
alter table public.tasks enable row level security;
alter table public.task_events enable row level security;

create policy "profil: lecture" on public.profiles for select using (id = auth.uid());
create policy "profil: maj" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (timezone) on public.profiles to authenticated;   -- plan modifiable uniquement côté serveur

create policy "objectifs: propriétaire" on public.objectives for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "captures: propriétaire" on public.raw_captures for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tâches: propriétaire" on public.tasks for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "événements: lecture" on public.task_events for select
  using (user_id = auth.uid());
-- pas d'insert direct sur task_events : uniquement via les triggers
