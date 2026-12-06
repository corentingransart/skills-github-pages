import { useEffect, useState } from 'react';

import { useData } from '../data/DataProvider';
import { CaptureError } from '../data/types';
import { captureMessage } from '@/features/feedback/messages';
import { analysisStep, humanError, rawTaskTitle } from '@/features/feedback/status';
import { successFeedback } from '@/lib/feedback';

import { findDuplicate } from './duplicates';
import { captureErrorMessages } from './messages';
import type { Proposal } from './ProposalRow';
import { useDraft } from './useDraft';

export type CaptureMode = { kind: 'edit' } | { kind: 'review'; captureId: string; proposals: Proposal[] };

/**
 * Note → proposition de l'IA → validation. Partagé par l'onglet Capture et la barre de capture d'Aujourd'hui,
 * qui écrivent dans le même brouillon.
 */
export function useCaptureFlow() {
  const { repo, addTasks, reloadCaptures, showToast, tasks, filter } = useData();
  const draft = useDraft();
  const [mode, setMode] = useState<CaptureMode>({ kind: 'edit' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** L'IA n'a pas pu structurer la note : on garde de quoi créer la tâche telle quelle. */
  const [fallback, setFallback] = useState<{ note: string; captureId: string | null } | null>(null);
  const [step, setStep] = useState<string | null>(null);

  // Pendant l'analyse, on dit ce qui se passe au lieu d'un simple sablier.
  useEffect(() => {
    if (!busy || mode.kind !== 'edit') {
      setStep(null);
      return;
    }
    const start = Date.now();
    setStep(analysisStep(0));
    const t = setInterval(() => setStep(analysisStep(Date.now() - start)), 400);
    return () => clearInterval(t);
  }, [busy, mode.kind]);

  async function analyse() {
    const note = draft.text.trim();
    if (!note || busy) return;
    setBusy(true);
    setError(null);
    setFallback(null);
    try {
      const res = await repo.parseCapture(note);
      setMode({
        kind: 'review',
        captureId: res.capture_id,
        // Une tâche déjà présente est proposée décochée, avec la mention « déjà dans tes tâches ».
        proposals: res.tasks.map((t, i) => {
          const duplicateOf = findDuplicate(t.title, tasks);
          return { ...t, key: `${res.capture_id}-${i}`, accepted: !duplicateOf, duplicateOf };
        }),
      });
    } catch (e) {
      const code = e instanceof CaptureError ? e.code : 'unknown';
      setError(captureErrorMessages[code]);
      // Porte de sortie : sans IA, la note peut quand même devenir une tâche (sauf hors ligne ou note invalide).
      if (code !== 'network' && code !== 'invalid_text') setFallback({ note, captureId: e instanceof CaptureError ? e.captureId : null });
      // Enregistrée côté serveur : la note est dans l'historique, le brouillon peut partir.
      if (e instanceof CaptureError && e.captureId) draft.clear();
    } finally {
      setBusy(false);
      void reloadCaptures().catch(() => undefined);
    }
  }

  /** Ajoute les tâches gardées. Renvoie leur nombre, ou null en cas d'échec. */
  async function addAccepted(): Promise<number | null> {
    if (mode.kind !== 'review') return null;
    const accepted = mode.proposals.filter((p) => p.accepted && p.title.trim());
    setBusy(true);
    try {
      await addTasks(
        accepted.map(({ key: _key, accepted: _accepted, duplicateOf: _dup, ...t }) => ({ ...t, title: t.title.trim() })),
        mode.captureId,
      );
      draft.clear();
      setMode({ kind: 'edit' });
      const n = accepted.length;
      if (n > 0) successFeedback();
      showToast(captureMessage(n));
      return n;
    } catch (e) {
      setError(`${humanError(e, 'save')} Tes propositions sont toujours là.`);
      return null;
    } finally {
      setBusy(false);
    }
  }

  /** Crée une seule tâche avec la note telle quelle (sans date), quand l'IA n'a pas pu répondre. */
  async function addAsIs(): Promise<boolean> {
    if (!fallback) return false;
    setBusy(true);
    try {
      await addTasks(
        [{ title: rawTaskTitle(draft.text.trim() || fallback.note), workspace: filter === 'all' ? 'perso' : filter, priority: 'medium', due_date: null, objective_id: null }],
        fallback.captureId,
      );
      draft.clear();
      setFallback(null);
      setError(null);
      successFeedback();
      showToast('Tâche créée, sans date. Tu la retrouves dans « Toutes les tâches » pour la dater.');
      return true;
    } catch (e) {
      setError(humanError(e, 'save'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function setProposals(proposals: Proposal[]) {
    setMode((m) => (m.kind === 'review' ? { ...m, proposals } : m));
  }

  function backToEdit() {
    setMode({ kind: 'edit' });
  }

  return { ...draft, mode, busy, error, setError, step, canAddAsIs: fallback !== null, analyse, addAccepted, addAsIs, setProposals, backToEdit };
}
