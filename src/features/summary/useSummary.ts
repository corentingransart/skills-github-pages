import { useEffect, useMemo, useState } from 'react';

import { lastWeeks, periodRange, type Period, type PeriodRange } from '@/lib/dates';

import { useData } from '../data/DataProvider';
import type { Learning, Summary, Workspace } from '../data/types';

/** En dessous, l'écran Résumé montre un état vide plutôt que des graphiques creux (CLAUDE.md, section 10). */
export const SUMMARY_MIN_DONE = 5;

export type SummaryView = {
  summary: Summary | null;
  range: PeriodRange;
  /** 8 semaines complétées à 0, la dernière = semaine en cours. */
  weeks: { week: string; count: number }[];
  /** Total des 8 dernières semaines : sert au seuil d'état vide. */
  recentDone: number;
  loading: boolean;
  error: string | null;
};

export function useSummary(period: Period, workspace: Workspace | null): SummaryView {
  const { repo, timeZone, version, ready } = useData();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Recalculée quand le fuseau ou la période change (et à chaque rechargement des données).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const range = useMemo(() => periodRange(period, timeZone), [period, timeZone, version]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setLoading(true);
    repo
      .getSummary(range.from, range.to, workspace)
      .then((s) => alive && (setSummary(s), setError(null)))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [repo, range, workspace, ready]);

  const weeks = useMemo(() => {
    // Les barres finissent à la semaine en cours, quelle que soit la période choisie.
    const keys = lastWeeks(periodRange('week', timeZone).to, timeZone);
    const counts = new Map((summary?.weekly ?? []).map((w) => [w.week, w.count]));
    return keys.map((week) => ({ week, count: counts.get(week) ?? 0 }));
  }, [summary, timeZone]);

  const recentDone = weeks.reduce((n, w) => n + w.count, 0);

  return { summary, range, weeks, recentDone, loading, error };
}

/** Ce que Fokaly a accumulé (captures, tâches bouclées, ancienneté). Rechargé quand les tâches changent. */
export function useLearning(): Learning | null {
  const { repo, version, ready } = useData();
  const [learning, setLearning] = useState<Learning | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    repo
      .learning()
      .then((l) => alive && setLearning(l))
      .catch(() => undefined); // Carte facultative : sans elle, le Résumé reste complet.
    return () => {
      alive = false;
    };
  }, [repo, version, ready]);
  return learning;
}
