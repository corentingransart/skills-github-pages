import type { Objective as ObjectiveRow, RawCapture, Task as TaskRow, TaskPriority, Workspace } from '@/lib/database.types';

export type { TaskPriority, Workspace };

export type Task = TaskRow;
export type Objective = ObjectiveRow & { progress: number };
export type Capture = RawCapture;

/** Tâche proposée par l'IA, pas encore en base (sortie de parse-capture). */
export type ProposedTask = {
  title: string;
  workspace: Workspace;
  due_date: string | null;
  priority: TaskPriority;
  objective_id: string | null;
};

export type ParseResult = { capture_id: string; tasks: ProposedTask[] };

export type CaptureErrorCode =
  | 'llm_not_configured'
  | 'rate_limited'
  | 'network'
  | 'invalid_text'
  | 'llm_error'
  | 'unknown';

export class CaptureError extends Error {
  constructor(
    readonly code: CaptureErrorCode,
    /** La note a quand même été enregistrée (historique) quand l'id est présent. */
    readonly captureId: string | null = null,
  ) {
    super(code);
  }
}

export type TaskPatch = Partial<Pick<Task, 'title' | 'workspace' | 'status' | 'priority' | 'due_date' | 'objective_id'>>;

export type ObjectiveInput = {
  title: string;
  workspace: Workspace;
  target_value: number;
  unit: string;
  deadline: string | null;
  progress_mode: 'tasks' | 'manual';
};

export type ObjectivePatch = Partial<ObjectiveInput & { current_value: number; archived: boolean }>;

/** JSON renvoyé par get_summary (migrations 0002 et 0004). */
export type Summary = {
  done_count: number;
  done_prev_count: number;
  split: Partial<Record<Workspace, number>>;
  deadlines: { kept: number; total: number };
  weekly: { week: string; count: number }[];
  heatmap: { dow: number; slot: number; count: number }[];
  top_postponed: { id: string; title: string; workspace: Workspace; postpone_count: number }[];
};

/** Ce que Fokaly a accumulé sur la personne (la « tirelire » : ça prend de la valeur avec le temps). */
export type Learning = {
  /** Date de création du compte (ISO). */
  since: string | null;
  captures: number;
  done: number;
  doneBySpace: Partial<Record<Workspace, number>>;
};

/** Accès aux données : Supabase en vrai, mémoire en mode aperçu (démo sans compte). */
export interface Repo {
  readonly kind: 'supabase' | 'demo';
  timeZone(): Promise<string>;
  listOpenTasks(): Promise<Task[]>;
  insertTasks(tasks: ProposedTask[], captureId: string | null): Promise<Task[]>;
  updateTask(id: string, patch: TaskPatch): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  listObjectives(): Promise<Objective[]>;
  createObjective(input: ObjectiveInput): Promise<void>;
  updateObjective(id: string, patch: ObjectivePatch): Promise<void>;
  listCaptures(limit: number): Promise<Capture[]>;
  /** Notes dont le texte contient la recherche (toutes, pas seulement les récentes). */
  searchCaptures(query: string): Promise<Capture[]>;
  getCapture(id: string): Promise<Capture | null>;
  parseCapture(text: string): Promise<ParseResult>;
  getSummary(from: Date, to: Date, workspace: Workspace | null): Promise<Summary>;
  learning(): Promise<Learning>;
}
