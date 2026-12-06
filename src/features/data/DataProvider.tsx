import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth';
import { completionMessage } from '@/features/feedback/messages';
import { humanError } from '@/features/feedback/status';
import { dueBucket, zonedParts } from '@/lib/dates';

import { demoRepo, resetDemo } from './demoRepo';
import { supabaseRepo } from './supabaseRepo';
import type { Capture, Objective, ObjectiveInput, ObjectivePatch, ProposedTask, Repo, Task, TaskPatch, Workspace } from './types';

export type WorkspaceFilter = Workspace | 'all';

/** Délai pendant lequel « Annuler » reste possible après avoir coché une tâche. */
export const UNDO_MS = 5000;

type Toast = { id: number; message: string; undo?: () => void };

type DataState = {
  repo: Repo;
  timeZone: string;
  ready: boolean;
  error: string | null;
  tasks: Task[];
  objectives: Objective[];
  captures: Capture[];
  /** Augmente à chaque changement de tâches : le Résumé se recharge. */
  version: number;
  filter: WorkspaceFilter;
  setFilter: (f: WorkspaceFilter) => void;
  refresh: () => Promise<void>;
  addTasks: (tasks: ProposedTask[], captureId: string | null) => Promise<void>;
  completeTask: (id: string) => void;
  updateTask: (id: string, patch: TaskPatch) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  createObjective: (input: ObjectiveInput) => Promise<void>;
  updateObjective: (id: string, patch: ObjectivePatch) => Promise<void>;
  reloadCaptures: () => Promise<void>;
  /** Tâches terminées aujourd'hui sur cet appareil (sert aux encouragements et à « Journée bouclée »). */
  doneToday: number;
  toast: Toast | null;
  showToast: (message: string, undo?: () => void) => void;
  dismissToast: () => void;
};

const DataContext = createContext<DataState | null>(null);
const FILTER_KEY = 'fokaly.workspaceFilter';
const DONE_KEY = 'fokaly.doneToday';

function dayKey(timeZone: string): string {
  const p = zonedParts(new Date(), timeZone);
  return `${p.year}-${p.month}-${p.day}`;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { session, preview } = useAuth();
  const repo = preview ? demoRepo : supabaseRepo;
  const userId = preview ? 'demo' : session?.user.id;

  const [timeZone, setTimeZone] = useState('Europe/Paris');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [captures, setCaptures] = useState<Capture[]>([]);
  const [version, setVersion] = useState(0);
  const [filter, setFilterState] = useState<WorkspaceFilter>('all');
  const [toast, setToast] = useState<Toast | null>(null);
  const [done, setDone] = useState<{ day: string; count: number }>({ day: '', count: 0 });
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const pendingTasks = useRef(new Map<string, Task>());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(FILTER_KEY)
      .then((v) => {
        if (v === 'pro' || v === 'perso' || v === 'partage' || v === 'all') setFilterState(v);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(DONE_KEY)
      .then((v) => v && setDone(JSON.parse(v) as { day: string; count: number }))
      .catch(() => undefined);
  }, []);

  const today = dayKey(timeZone);
  const doneToday = done.day === today ? done.count : 0;
  const addDone = useCallback(
    (delta: number) => {
      setDone((prev) => {
        const day = dayKey(timeZone);
        const next = { day, count: Math.max(0, (prev.day === day ? prev.count : 0) + delta) };
        AsyncStorage.setItem(DONE_KEY, JSON.stringify(next)).catch(() => undefined);
        return next;
      });
    },
    [timeZone],
  );

  const setFilter = useCallback((f: WorkspaceFilter) => {
    setFilterState(f);
    AsyncStorage.setItem(FILTER_KEY, f).catch(() => undefined);
  }, []);

  const loadObjectives = useCallback(async () => setObjectives(await repo.listObjectives()), [repo]);
  const reloadCaptures = useCallback(async () => setCaptures(await repo.listCaptures(30)), [repo]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const [tz, t, o, c] = await Promise.all([repo.timeZone(), repo.listOpenTasks(), repo.listObjectives(), repo.listCaptures(30)]);
      setTimeZone(tz);
      // Une tâche cochée en attente de validation reste masquée.
      setTasks(t.filter((x) => !pending.current.has(x.id)));
      setObjectives(o);
      setCaptures(c);
      setError(null);
    } catch (e) {
      setError(humanError(e, 'load'));
    } finally {
      setReady(true);
    }
  }, [repo, userId]);

  useEffect(() => {
    setReady(false);
    setTasks([]);
    setObjectives([]);
    setCaptures([]);
    if (!preview) resetDemo();
    void refresh();
  }, [refresh, preview]);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, undo });
    toastTimer.current = setTimeout(() => setToast(null), UNDO_MS);
  }, []);

  const addTasks = useCallback(
    async (proposed: ProposedTask[], captureId: string | null) => {
      const created = await repo.insertTasks(proposed, captureId);
      setTasks((prev) => [...prev, ...created]);
      bump();
    },
    [repo, bump],
  );

  /**
   * Cocher : la tâche disparaît tout de suite, l'écriture en base attend 5 s.
   * « Annuler » ne laisse donc aucune trace (pas d'événement done puis reopened dans les statistiques).
   */
  const completeTask = useCallback(
    (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      const timer = setTimeout(() => {
        pending.current.delete(taskId);
        pendingTasks.current.delete(taskId);
        repo
          .updateTask(taskId, { status: 'done' })
          .then(() => {
            bump();
            return loadObjectives();
          })
          .catch((e: unknown) => {
            setTasks((prev) => [...prev, task]);
            showToast(`${humanError(e, 'save')} « ${task.title} » est revenue dans ta liste.`);
          });
      }, UNDO_MS);
      pending.current.set(taskId, timer);
      pendingTasks.current.set(taskId, task);
      // Un seul toast : « Annuler » rend toutes les tâches cochées encore en attente,
      // sinon une tâche cochée juste avant une autre ne pourrait plus être annulée.
      const count = pending.current.size;
      addDone(1);
      const message = completionMessage({
        doneToday: doneToday + 1,
        overdue: dueBucket(task.due_date, timeZone) === 'overdue',
        pendingCount: count,
      });
      showToast(message, () => {
        addDone(-pendingTasks.current.size);
        const restored: Task[] = [];
        for (const [id, t] of pendingTasks.current) {
          const pendingTimer = pending.current.get(id);
          if (pendingTimer) clearTimeout(pendingTimer);
          restored.push(t);
        }
        pending.current.clear();
        pendingTasks.current.clear();
        setTasks((prev) => [...prev, ...restored.filter((t) => !prev.some((x) => x.id === t.id))]);
        dismissToast();
      });
    },
    [tasks, repo, bump, loadObjectives, showToast, dismissToast, addDone, doneToday, timeZone],
  );

  const updateTask = useCallback(
    async (taskId: string, patch: TaskPatch) => {
      const updated = await repo.updateTask(taskId, patch);
      setTasks((prev) => (updated.status === 'todo' ? prev.map((t) => (t.id === taskId ? updated : t)) : prev.filter((t) => t.id !== taskId)));
      bump();
      if (patch.objective_id !== undefined || patch.status) await loadObjectives();
    },
    [repo, bump, loadObjectives],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      await repo.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      bump();
    },
    [repo, bump],
  );

  const createObjective = useCallback(
    async (input: ObjectiveInput) => {
      await repo.createObjective(input);
      await loadObjectives();
    },
    [repo, loadObjectives],
  );

  const updateObjective = useCallback(
    async (objectiveId: string, patch: ObjectivePatch) => {
      await repo.updateObjective(objectiveId, patch);
      await loadObjectives();
    },
    [repo, loadObjectives],
  );

  // Les tâches cochées juste avant de quitter l'app sont validées tout de suite.
  useEffect(() => {
    const map = pending.current;
    const tasksMap = pendingTasks.current;
    return () => {
      for (const [taskId, timer] of map) {
        clearTimeout(timer);
        void repo.updateTask(taskId, { status: 'done' }).catch(() => undefined);
      }
      map.clear();
      tasksMap.clear();
    };
  }, [repo]);

  const value = useMemo<DataState>(
    () => ({
      repo,
      timeZone,
      ready,
      error,
      tasks,
      objectives,
      captures,
      version,
      filter,
      setFilter,
      refresh,
      addTasks,
      completeTask,
      updateTask,
      deleteTask,
      createObjective,
      updateObjective,
      reloadCaptures,
      doneToday,
      toast,
      showToast,
      dismissToast,
    }),
    [repo, timeZone, ready, error, tasks, objectives, captures, version, filter, setFilter, refresh, addTasks, completeTask, updateTask, deleteTask, createObjective, updateObjective, reloadCaptures, doneToday, toast, showToast, dismissToast],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData doit être utilisé dans <DataProvider>');
  return ctx;
}

/** Applique le filtre Pro / Perso / Partagé. */
export function filterByWorkspace<T extends { workspace: Workspace }>(items: T[], filter: WorkspaceFilter): T[] {
  return filter === 'all' ? items : items.filter((i) => i.workspace === filter);
}
