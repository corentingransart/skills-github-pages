/**
 * Types de la base, écrits à la main d'après supabase/migrations (0001 à 0004).
 * Peuvent être régénérés par : npx supabase gen types typescript --project-id mttlihuovqsubovlpibh
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Workspace = 'pro' | 'perso' | 'partage';
export type TaskStatus = 'todo' | 'done' | 'archived';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskEventType = 'created' | 'done' | 'reopened' | 'postponed' | 'archived';
export type ProgressMode = 'tasks' | 'manual';

export type Profile = {
  id: string;
  timezone: string;
  plan: 'free' | 'pro';
  created_at: string;
};

export type Objective = {
  id: string;
  user_id: string;
  title: string;
  workspace: Workspace;
  progress_mode: ProgressMode;
  target_value: number;
  current_value: number;
  unit: string;
  start_date: string;
  deadline: string | null;
  archived: boolean;
  created_at: string;
};

export type RawCapture = {
  id: string;
  user_id: string;
  content_text: string;
  processed_at: string | null;
  created_at: string;
};

export type Task = {
  id: string;
  user_id: string;
  objective_id: string | null;
  capture_id: string | null;
  title: string;
  workspace: Workspace;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  postpone_count: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

type TaskEvent = {
  id: number;
  user_id: string;
  task_id: string | null;
  type: TaskEventType;
  workspace: Workspace;
  at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: never;
        Update: Pick<Partial<Profile>, 'timezone'>;
        Relationships: [];
      };
      objectives: {
        Row: Objective;
        Insert: Pick<Objective, 'title' | 'target_value'> & Partial<Omit<Objective, 'title' | 'target_value'>>;
        Update: Partial<Objective>;
        Relationships: [];
      };
      raw_captures: {
        Row: RawCapture;
        Insert: Pick<RawCapture, 'content_text'> & Partial<Omit<RawCapture, 'content_text'>>;
        Update: Partial<RawCapture>;
        Relationships: [];
      };
      tasks: {
        Row: Task;
        Insert: Pick<Task, 'title'> & Partial<Omit<Task, 'title'>>;
        Update: Partial<Task>;
        Relationships: [];
      };
      task_events: {
        Row: TaskEvent;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      objectives_with_progress: {
        Row: Objective & { progress: number };
        Relationships: [];
      };
    };
    Functions: {
      get_summary: {
        Args: { p_from: string; p_to: string; p_workspace: Workspace | null };
        Returns: Json;
      };
    };
    Enums: {
      workspace: Workspace;
      task_status: TaskStatus;
      task_priority: TaskPriority;
      task_event_type: TaskEventType;
      progress_mode: ProgressMode;
    };
    CompositeTypes: Record<string, never>;
  };
};
