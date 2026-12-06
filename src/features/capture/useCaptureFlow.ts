import { useState } from 'react';

import { useData } from '../data/DataProvider';
import { CaptureError } from '../data/types';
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
  const { repo, addTasks, reloadCaptures, showToast, tasks } = useData();
  const draft = useDraft();
  const [mode, setMode] = useState<CaptureMode>({ kind: 'edit' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyse() {
    const note = draft.text.trim();
    if (!note || busy) return;
    setBusy(true);
    setError(null);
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
      showToast(n === 0 ? 'Note gardée, aucune tâche ajoutée' : `${n} tâche${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}`);
      return n;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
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

  return { ...draft, mode, busy, error, setError, analyse, addAccepted, setProposals, backToEdit };
}
