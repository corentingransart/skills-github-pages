# Fichier de construction — App iOS « Fokaly »

> À déposer dans le projet Claude (connaissances) et à la racine du dépôt sous le nom `CLAUDE.md` pour Claude Code.
> Nom retenu le 2026-12-05 : **Fokaly** (`fokaly`, bundle id `fr.cococom.fokaly`).

---

## 1. Produit

**Promesse** : « Tu notes en vrac, l'app te montre où tu en es, en chiffres. »

**Différenciateur** : un écran **Résumé** façon Google Forms (graphiques automatiques), alimenté par une capture en vrac que l'IA transforme en tâches datées, classées Pro / Perso / Partagé et rattachées aux objectifs.

**Cible V1** : alternants et étudiants-entrepreneurs (école + entreprise + projets + perso).

**Hors périmètre V1** : collaboration temps réel, app Android, widget, extension de partage, transcription Whisper, intégration calendrier, export PDF.

---

## 2. Stack

| Brique | Choix | Raison |
|---|---|---|
| App | Expo (dernier SDK stable) + React Native + TypeScript strict + Expo Router | Pas de Mac requis, build et envoi App Store dans le cloud |
| Backend | Supabase : Postgres, Auth, Edge Functions (Deno), RLS | Auth Apple native, sécurité par ligne |
| IA | LLM rapide appelé **uniquement** depuis une Edge Function, sortie JSON stricte | Clé API jamais dans l'app |
| Voix V1 | Dictée du clavier iOS | Zéro code, zéro coût, pas de permission micro |
| Graphiques | `react-native-gifted-charts` (+ `react-native-svg`, `expo-linear-gradient`) | Barres, camembert, lignes prêts à l'emploi |
| Paiement | Apple In-App Purchase via RevenueCat (`react-native-purchases`) | Obligatoire en pratique pour un abonnement dans l'app ; pas de Stripe dans l'app |
| Analytics | PostHog | Mesurer rétention et ouverture du Résumé |
| Build / publication | EAS Build + EAS Submit | Fonctionne depuis Windows |

Contrainte Apple : depuis avril 2026, les apps doivent être compilées avec Xcode 26 / SDK iOS 26. Les images EAS par défaut des SDK Expo récents le font déjà : rester sur le dernier SDK.

---

## 3. Comptes à créer (avant de coder)

1. **Apple Developer Program** (99 USD/an) — en micro-entreprise, inscription en individuel. Validation possible sur plusieurs jours : à lancer en premier.
2. **Expo** (expo.dev) — plan gratuit suffisant au début.
3. **Supabase** — projet en région UE (Francfort ou Paris).
4. **RevenueCat** — projet + app iOS liée à App Store Connect.
5. **Fournisseur LLM** — clé API stockée en secret Supabase.
6. **PostHog** — projet UE.
7. **Nom** : vérifier INPI, EUIPO, recherche App Store, domaine disponible.

---

## 4. Initialisation du projet

```bash
npx create-expo-app@latest fokaly
cd fokaly

npx expo install expo-router expo-apple-authentication expo-secure-store \
  @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill \
  react-native-svg expo-linear-gradient react-native-gifted-charts \
  react-native-purchases posthog-react-native date-fns

npm i -g eas-cli
eas login
eas build:configure
```

> `react-native-purchases` et Sign in with Apple ne marchent pas dans Expo Go : utiliser un **development build** (`eas build --profile development --platform ios`).

### `app.json` (extrait)

```json
{
  "expo": {
    "name": "Fokaly",
    "slug": "fokaly",
    "scheme": "fokaly",
    "ios": {
      "bundleIdentifier": "fr.cococom.fokaly",
      "supportsTablet": false,
      "usesAppleSignIn": true,
      "infoPlist": { "ITSAppUsesNonExemptEncryption": false }
    },
    "plugins": ["expo-router", "expo-apple-authentication", "expo-secure-store"]
  }
}
```

### Variables d'environnement (app)

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_REVENUECAT_IOS_KEY=
EXPO_PUBLIC_POSTHOG_KEY=
```

### Secrets Supabase (Edge Functions)

```
LLM_API_KEY=
LLM_MODEL=            # modèle rapide et peu cher avec sortie structurée
REVENUECAT_WEBHOOK_SECRET=
```

---

## 5. Arborescence

```
app/
  _layout.tsx                 # providers : session Supabase, RevenueCat, PostHog
  (auth)/sign-in.tsx          # Sign in with Apple + email
  (tabs)/_layout.tsx          # 4 onglets
  (tabs)/capture.tsx
  (tabs)/index.tsx            # Cockpit
  (tabs)/resume.tsx
  (tabs)/revue.tsx
  objective/[id].tsx          # détail / édition d'un objectif
  objective/new.tsx
  settings.tsx                # fuseau, abonnement, suppression du compte, confidentialité
  paywall.tsx
src/
  lib/supabase.ts
  lib/purchases.ts
  lib/analytics.ts
  lib/dates.ts                # helpers fuseau / semaines
  features/capture/           # appel parse-capture, écran d'aperçu
  features/tasks/             # hooks CRUD tâches
  features/objectives/        # hooks + calcul de rythme
  features/summary/           # appel get_summary + mise en forme
  components/charts/          # WeeklyBars, SplitBar, Heatmap, ObjectivePace, DeadlineDonut
  components/ui/              # Button, Card, Badge, Pill
  theme/                      # couleurs sombre / clair, typo
supabase/
  migrations/0001_init.sql
  functions/parse-capture/index.ts
  functions/delete-account/index.ts
  functions/revenuecat-webhook/index.ts
```

---

## 6. Base de données — `supabase/migrations/0001_init.sql`

```sql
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
```

### Fonction Résumé — `get_summary`

Un seul appel RPC renvoie toutes les données de l'écran Résumé.

```sql
create or replace function public.get_summary(p_from timestamptz, p_to timestamptz)
returns jsonb language sql stable security invoker set search_path = public as $$
with
  tz as (select coalesce((select timezone from profiles where id = auth.uid()), 'Europe/Paris') as z),
  done_ev as (
    select at, workspace from task_events
    where user_id = auth.uid() and type = 'done'
  ),
  done_period as (select * from done_ev where at >= p_from and at < p_to)
select jsonb_build_object(
  'done_count', (select count(*) from done_period),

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
      and due_date >= p_from and due_date < least(p_to, now())
      and status <> 'archived'
  ),

  'weekly', (
    select coalesce(jsonb_agg(jsonb_build_object('week', w, 'count', n) order by w), '[]'::jsonb)
    from (
      select date_trunc('week', at at time zone (select z from tz))::date w, count(*) n
      from done_ev
      where at >= p_to - interval '8 weeks' and at < p_to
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
      where at >= p_to - interval '4 weeks' and at < p_to
      group by 1, 2
    ) h
  ),

  'top_postponed', (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.postpone_count desc), '[]'::jsonb)
    from (
      select id, title, workspace, postpone_count from tasks
      where user_id = auth.uid() and status = 'todo' and postpone_count >= 2
      order by postpone_count desc limit 5
    ) t
  )
);
$$;
```

Notes :
- `weekly` : le client complète les semaines à 0 manquantes.
- `heatmap` : `slot` = tranche de 3 h (0 = 0h–3h … 7 = 21h–24h). Afficher les slots 2 à 7 (6h–24h).
- Le **bilan IA** est généré à part (phase 2+), à partir de ce JSON, par une Edge Function `weekly-insight` mise en cache une fois par semaine.

---

## 7. Edge Function `parse-capture`

**Rôle** : recevoir le texte brut, enregistrer la capture, renvoyer une **proposition** de tâches. Rien n'est inséré dans `tasks` ici : l'utilisateur valide d'abord dans l'app.

**Entrée** : `POST { "text": string }` avec le JWT de l'utilisateur.
**Sortie** : `{ "capture_id": string, "tasks": ProposedTask[] }`.

### Schéma JSON imposé au LLM

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["tasks"],
  "properties": {
    "tasks": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["title", "workspace", "due_date", "priority", "objective_id"],
        "properties": {
          "title": { "type": "string" },
          "workspace": { "type": "string", "enum": ["pro", "perso", "partage"] },
          "due_date": { "type": ["string", "null"] },
          "priority": { "type": "string", "enum": ["low", "medium", "high"] },
          "objective_id": { "type": ["string", "null"] }
        }
      }
    }
  }
}
```

### Prompt système

```
Tu transformes une note en vrac en tâches.
Date et heure actuelles de l'utilisateur : {NOW_LOCAL} (fuseau {TZ}, décalage {OFFSET}).
Objectifs actifs (id — titre — espace) :
{OBJECTIVES}

Règles :
1. Une tâche par action distincte. Titre court, à l'infinitif, sans date dedans.
2. due_date : ISO 8601 avec décalage horaire (ex. 2026-12-10T09:00:00+01:00), ou null si aucune date n'est mentionnée. N'invente jamais de date.
   Heures par défaut : "matin" 09:00, "midi" 12:00, "après-midi" 14:00, "soir" / "ce soir" 19:00, "avant <jour>" ou jour seul 18:00.
   Un jour de semaine désigne la prochaine occurrence à venir.
3. workspace : pro (travail, école, clients, entreprise, administratif pro), perso (maison, santé, sport, achats, famille), partage (tâche explicitement faite avec ou pour quelqu'un d'autre). En cas de doute : perso.
4. priority : high si deadline sous 48 h ou mot d'urgence, low si "un jour", "quand j'ai le temps", sinon medium.
5. objective_id : uniquement si la tâche fait clairement avancer un objectif de la liste, sinon null.
6. Si la note ne contient aucune action, renvoie tasks: [].
```

### Code — `supabase/functions/parse-capture/index.ts`

```ts
import { createClient } from "jsr:@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const SCHEMA = { /* schéma JSON ci-dessus */ };
const SYSTEM_PROMPT = `/* prompt ci-dessus avec les {PLACEHOLDERS} */`;

function offsetFor(tz: string, date = new Date()): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" })
    .formatToParts(date).find((p) => p.type === "timeZoneName")?.value ?? "GMT+00:00";
  return part === "GMT" ? "+00:00" : part.replace("GMT", "");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "unauthorized" }, 401);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "unauthorized" }, 401);

  const { text } = await req.json().catch(() => ({ text: null }));
  if (typeof text !== "string" || !text.trim() || text.length > 4000) {
    return json({ error: "invalid_text" }, 400);
  }

  // Garde-fou coût : 100 captures / 24 h / utilisateur
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await supabase.from("raw_captures")
    .select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= 100) return json({ error: "rate_limited" }, 429);

  const [{ data: profile }, { data: objectives }] = await Promise.all([
    supabase.from("profiles").select("timezone").single(),
    supabase.from("objectives").select("id,title,workspace").eq("archived", false),
  ]);
  const tz = profile?.timezone ?? "Europe/Paris";

  const { data: capture, error } = await supabase.from("raw_captures")
    .insert({ content_text: text }).select("id").single();
  if (error || !capture) return json({ error: "db_error" }, 500);

  const nowLocal = new Intl.DateTimeFormat("fr-FR", {
    timeZone: tz, weekday: "long", year: "numeric", month: "long", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date());

  const system = SYSTEM_PROMPT
    .replace("{NOW_LOCAL}", nowLocal)
    .replace("{TZ}", tz)
    .replace("{OFFSET}", offsetFor(tz))
    .replace("{OBJECTIVES}", (objectives ?? []).map((o) => `${o.id} — ${o.title} — ${o.workspace}`).join("\n") || "(aucun)");

  const llm = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${Deno.env.get("LLM_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("LLM_MODEL"),
      temperature: 0,
      messages: [{ role: "system", content: system }, { role: "user", content: text }],
      response_format: { type: "json_schema", json_schema: { name: "tasks", strict: true, schema: SCHEMA } },
    }),
  });
  if (!llm.ok) return json({ error: "llm_error", capture_id: capture.id }, 502);

  const body = await llm.json();
  const parsed = JSON.parse(body.choices[0].message.content) as { tasks: any[] };

  const validIds = new Set((objectives ?? []).map((o) => o.id));
  const tasks = parsed.tasks.map((t) => ({
    ...t,
    objective_id: t.objective_id && validIds.has(t.objective_id) ? t.objective_id : null,
    due_date: t.due_date && !Number.isNaN(Date.parse(t.due_date)) ? t.due_date : null,
  }));

  await supabase.from("raw_captures").update({ processed_at: new Date().toISOString() }).eq("id", capture.id);
  return json({ capture_id: capture.id, tasks });
});
```

> Si le fournisseur LLM change (Gemini, Mistral…), seul le bloc `fetch` change. Garder la sortie structurée stricte.

### Jeu de test (à automatiser)

| Entrée | Attendu |
|---|---|
| « Appeler le comptable jeudi matin, finir la landing pour l'objectif Lancement et acheter des croquettes ce soir » | 3 tâches ; jeudi 09:00 pro ; landing rattachée à l'objectif ; croquettes aujourd'hui 19:00 perso |
| « idée : app de recettes » | `tasks: []` |
| « réviser le BTS un jour » | 1 tâche, due_date null, priority low |
| « rdv dentiste lundi 14h et payer URSSAF avant le 15 » | 2 tâches datées, URSSAF pro |

Critère : ≥ 80 % des tâches acceptées sans correction sur 30 notes réelles.

---

## 8. Edge Functions annexes

### `delete-account` (obligatoire App Store)

- Vérifie le JWT, puis avec la clé `service_role` : `supabase.auth.admin.deleteUser(user.id)`.
- Les `on delete cascade` suppriment toutes les données.
- Côté app : `Settings > Supprimer mon compte`, confirmation en 2 étapes, puis déconnexion.

### `revenuecat-webhook`

- Vérifie l'en-tête `Authorization` = `REVENUECAT_WEBHOOK_SECRET`.
- `app_user_id` = id Supabase (l'app appelle `Purchases.logIn(user.id)` après connexion).
- Événements `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION` → `profiles.plan = 'pro'` ; `EXPIRATION` → `'free'`.
- L'app lit l'entitlement `pro` via RevenueCat pour l'affichage immédiat ; `profiles.plan` sert aux contrôles serveur.

---

## 9. Code client clé

### `src/lib/supabase.ts`

```ts
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } },
);
```

### Sign in with Apple

```ts
import * as AppleAuthentication from "expo-apple-authentication";
import { supabase } from "@/lib/supabase";

export async function signInWithApple() {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });
  if (!credential.identityToken) throw new Error("Pas de jeton Apple");
  const { error } = await supabase.auth.signInWithIdToken({ provider: "apple", token: credential.identityToken });
  if (error) throw error;
}
```

Config Supabase : Authentication > Providers > Apple → ajouter le bundle id `fr.cococom.fokaly` dans les Client IDs.

### Appel de la capture

```ts
const { data, error } = await supabase.functions.invoke("parse-capture", { body: { text } });
// data.tasks → écran d'aperçu ; à la validation :
await supabase.from("tasks").insert(accepted.map((t) => ({ ...t, capture_id: data.capture_id })));
```

### Rythme d'un objectif (client)

```
joursTotal    = deadline - start_date
joursÉcoulés  = aujourd'hui - start_date
attendu%      = joursÉcoulés / joursTotal          → position du trait vertical
restant       = target_value - progress
semainesRest  = max((deadline - aujourd'hui) / 7, 1/7)
besoinParSem  = restant / semainesRest
rythmeActuel  = progress / max(joursÉcoulés / 7, 1)
statut        = progress% ≥ attendu%        → "En avance" si écart > 5 pts, sinon "Dans les temps"
                progress% < attendu% - 5 pts → "En retard"
```

---

## 10. Écrans et critères d'acceptation

### Capture
- Champ texte focus automatique à l'ouverture de l'onglet ; bouton « Envoyer ».
- Après envoi : loader < 3 s puis écran d'aperçu : chaque tâche avec titre éditable, badge espace, date, objectif ; actions accepter / modifier / retirer ; bouton « Tout ajouter ».
- Historique des captures brutes accessible.
- Hors ligne : la note est gardée localement et envoyée au retour du réseau.

### Cockpit
- Haut : objectifs actifs (jauge, progression, statut de rythme).
- Bas : 3 à 5 priorités du jour = tâches `todo` triées par (en retard) > (échéance aujourd'hui) > priority > due_date.
- Filtres Tout / Pro / Perso / Partagé.
- Cocher une tâche = `status = 'done'` (le trigger crée l'événement). Annulation possible 5 s.
- Repousser une tâche = changer `due_date` (le trigger compte le report).

### Résumé
- Sélecteur Semaine / Mois / Trimestre → `get_summary(p_from, p_to)` calculés dans le fuseau de l'utilisateur.
- Blocs : tâches terminées (+ écart vs période précédente), deadlines tenues (donut), bilan IA, barres 8 semaines, répartition Pro/Perso/Partagé, objectifs vs rythme, heatmap jour × créneau, top repoussées.
- État vide (< 5 tâches terminées) : message + lien vers Capture, pas de graphiques vides.
- Thème sombre et clair (suivre le réglage système).

### Revue hebdo
- Liste des tâches `postpone_count ≥ 3` : Replanifier (sélecteur de date) / Archiver / Supprimer.
- Notification locale le dimanche 18:00 (phase 3).

### Réglages
- Fuseau horaire, abonnement (gérer / restaurer les achats), politique de confidentialité, **supprimer mon compte**, déconnexion.

---

## 11. Offre gratuite / Pro

| | Gratuit | Pro |
|---|---|---|
| Capture IA | Illimitée (garde-fou 100/jour) | Illimitée |
| Objectifs actifs | 2 | Illimités |
| Résumé | Semaine en cours | Semaine / Mois / Trimestre + bilan IA |
| Revue hebdo | Oui | Oui |
| Exports CSV | Non | Oui (phase 4+) |

Prix de départ à tester : mensuel + annuel avec réduction. Paywall affiché quand l'utilisateur crée un 3e objectif ou change de période dans le Résumé.

---

## 12. Checklist App Store

- [ ] Apple Developer validé, app créée dans App Store Connect avec le bundle id
- [ ] Sign in with Apple actif (capability + Supabase)
- [ ] Suppression du compte dans l'app
- [ ] Politique de confidentialité publiée (URL) + lien dans Réglages
- [ ] Fiche de confidentialité App Store remplie (email, contenu utilisateur, données d'usage PostHog)
- [ ] Mention du traitement IA dans la politique de confidentialité (texte envoyé à un fournisseur LLM)
- [ ] Abonnements créés dans App Store Connect, liés à RevenueCat, bouton « Restaurer les achats »
- [ ] Liens CGU (EULA) et confidentialité visibles sur le paywall
- [ ] Questionnaire de classification d'âge rempli
- [ ] Captures d'écran iPhone (Résumé, Cockpit, Capture + aperçu)
- [ ] Compte de démo fourni aux reviewers dans les notes de review
- [ ] `eas build --platform ios --profile production --auto-submit`

---

## 13. Plan de construction

### Phase 0 — Mise en place (semaine 0)
- Comptes (section 3), dépôt GitHub, init Expo, projet Supabase, migration 0001.
- **Fini quand** : dev build installé sur l'iPhone, connexion Apple fonctionnelle, profil créé en base.

### Phase 1 — Capture + IA (semaines 1–2)
- `parse-capture` + jeu de test, écran Capture + aperçu, liste de tâches simple, cocher / repousser.
- TestFlight interne.
- **Fini quand** : utilisée ≥ 10 jours sur 14 par toi ; < 20 % de corrections IA.

### Phase 2 — Cockpit + Résumé (semaines 3–4)
- Objectifs (création, rattachement IA, rythme), Cockpit, `get_summary`, écran Résumé complet, Revue hebdo.
- **Fini quand** : le Résumé t'apprend au moins une chose chaque semaine ; tous les blocs gèrent l'état vide.

### Phase 3 — Bêta externe (semaines 5–6)
- TestFlight externe 20–30 testeurs, PostHog, notification du dimanche, landing + liste d'attente.
- **Fini quand** : rétention J7 ≥ 40 %, J30 ≥ 20 %, ≥ 50 % des actifs ouvrent le Résumé chaque semaine.
- **Sinon** : entretiens avec les partants avant toute nouvelle fonctionnalité.

### Phase 4 — Monétisation + publication (semaines 7–8)
- RevenueCat, paywall, webhook, `delete-account`, checklist section 12, envoi en review.
- **Fini quand** : app publiée, 5–10 abonnés payants.

### Après validation
Widget écran d'accueil, extension de partage, Raccourci Siri / App Intents, transcription Whisper, exports, Android.

---

## 14. Règles pour Claude (Claude Code et projet)

- Lire ce fichier avant chaque tâche. Toute fonctionnalité hors de la phase en cours : demander avant.
- TypeScript strict, pas de `any` hors parsing de réponses externes validées.
- Logique métier dans `src/features/*`, composants d'écran minces.
- Dates : stockage en `timestamptz` UTC, affichage et calculs de période dans `profiles.timezone`.
- Jamais de clé secrète dans l'app ; tout appel LLM passe par une Edge Function.
- Toute nouvelle table : RLS activée + policy propriétaire dans la même migration.
- Les statistiques viennent de `task_events` ; ne jamais écrire dans `task_events` depuis le client.
- Chaque PR : décrire comment tester sur le dev build.
- Tout travail d'interface (écran, composant, onglets, Capture, animation, haptique, texte) : charger d'abord le skill `.claude/skills/fokaly-ui/SKILL.md`. Il prime sur les skills officiels installés à côté (`frontend-design`, `expo-*`, mis à jour avec `npx skills update`).
- Challenger mes idées si elles sortent du plan ou cassent un seuil de phase.
