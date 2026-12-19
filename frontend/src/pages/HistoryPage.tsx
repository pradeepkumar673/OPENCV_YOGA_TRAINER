import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Flame,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PROGRESSION_RULE_VERSION, type PainLogDto } from '@yoga/shared';
import {
  createPainLogApi,
  deletePainLogApi,
  deleteSessionApi,
  listPainLogsApi,
  listSessionsApi,
  updatePainLogApi,
  updateProgressPreferenceApi,
  type PersistedSessionDetail,
  type ProgressStateDto,
} from '../api/sessions';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  EmptyState,
  Input,
  Select,
  Skeleton,
  useToast,
} from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import type { UiLanguage } from '../theme/yogaCopy';

interface HistoryPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

const SESSION_STATUS_META: Record<
  PersistedSessionDetail['status'],
  { label: string; variant: 'moss' | 'gold' | 'vermilion' | 'stone' }
> = {
  completed: { label: 'Completed', variant: 'moss' },
  in_progress: { label: 'In Progress', variant: 'gold' },
  paused: { label: 'Paused', variant: 'stone' },
  stopped_safety: { label: 'Safety Stopped', variant: 'vermilion' },
  abandoned: { label: 'Ended Early', variant: 'stone' },
};

export function HistoryPage({ language, onToggleLanguage }: HistoryPageProps) {
  const { showToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [loading, setLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<PersistedSessionDetail[]>([]);
  const [painLogs, setPainLogs] = useState<PainLogDto[]>([]);
  const [progressState, setProgressState] = useState<ProgressStateDto | null>(null);
  const [savingPreference, setSavingPreference] = useState(false);

  const [newPainTiming, setNewPainTiming] = useState<'check_in' | 'pre_session' | 'post_session'>(
    'check_in'
  );
  const [newPainRating, setNewPainRating] = useState(2);
  const [newPainBodyArea, setNewPainBodyArea] = useState('');
  const [newPainNotes, setNewPainNotes] = useState('');
  const [creatingPainLog, setCreatingPainLog] = useState(false);

  const [editingPainId, setEditingPainId] = useState<string | null>(null);
  const [editPainRating, setEditPainRating] = useState(0);
  const [editPainBodyArea, setEditPainBodyArea] = useState('');
  const [editPainNotes, setEditPainNotes] = useState('');
  const [savingPainEdit, setSavingPainEdit] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [fromDateFilter, setFromDateFilter] = useState<string>('');
  const [toDateFilter, setToDateFilter] = useState<string>('');

  const [deleteTargetSessionId, setDeleteTargetSessionId] = useState<string | null>(null);
  const [deletingSession, setDeletingSession] = useState(false);

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const loadAll = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
    try {
      const [sessionRes, painRes] = await Promise.all([
        listSessionsApi(accessToken, markSessionExpired, {
          status: statusFilter || undefined,
          from: fromDateFilter || undefined,
          to: toDateFilter || undefined,
          timezone,
        }),
        listPainLogsApi(accessToken, markSessionExpired),
      ]);
      setSessions(sessionRes.sessions);
      setProgressState(sessionRes.progressState);
      setPainLogs(painRes);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load session history.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, fromDateFilter, markSessionExpired, statusFilter, timezone, toDateFilter]);

  useEffect(() => {
    let active = true;
    if (!accessToken) return undefined;

    Promise.all([
      listSessionsApi(accessToken, markSessionExpired, {
        status: statusFilter || undefined,
        from: fromDateFilter || undefined,
        to: toDateFilter || undefined,
        timezone,
      }),
      listPainLogsApi(accessToken, markSessionExpired),
    ])
      .then(([sessionRes, painRes]) => {
        if (!active) return;
        setSessions(sessionRes.sessions ?? []);
        setProgressState(sessionRes.progressState ?? null);
        setPainLogs(Array.isArray(painRes) ? painRes : []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load session history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, fromDateFilter, markSessionExpired, statusFilter, timezone, toDateFilter]);

  async function handlePreferenceAction(action: 'keep_current' | 'reduce_difficulty') {
    if (!accessToken) return;
    setSavingPreference(true);
    try {
      const updated = await updateProgressPreferenceApi(
        { action },
        accessToken,
        markSessionExpired
      );
      setProgressState(updated);
      showToast(
        action === 'reduce_difficulty'
          ? `Difficulty lowered safely to ${updated.currentDifficultyTier}.`
          : 'Difficulty preference kept steady.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update preference.', 'error');
    } finally {
      setSavingPreference(false);
    }
  }

  async function handleCreatePainLog(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setCreatingPainLog(true);
    try {
      const created = await createPainLogApi(
        {
          timing: newPainTiming,
          painRating: newPainRating,
          bodyArea: newPainBodyArea.trim() || undefined,
          notes: newPainNotes.trim() || undefined,
        },
        accessToken,
        markSessionExpired
      );
      setPainLogs((prev) => [created, ...prev]);
      setNewPainBodyArea('');
      setNewPainNotes('');
      showToast('Pain check-in saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save pain entry.', 'error');
    } finally {
      setCreatingPainLog(false);
    }
  }

  function startEditingPainLog(log: PainLogDto) {
    setEditingPainId(log.id);
    setEditPainRating(log.painRating);
    setEditPainBodyArea(log.bodyArea ?? '');
    setEditPainNotes(log.notes ?? '');
  }

  async function handleSavePainEdit(painId: string) {
    if (!accessToken) return;
    setSavingPainEdit(true);
    try {
      const updated = await updatePainLogApi(
        painId,
        {
          painRating: editPainRating,
          bodyArea: editPainBodyArea.trim() || null,
          notes: editPainNotes.trim() || null,
        },
        accessToken,
        markSessionExpired
      );
      setPainLogs((prev) => prev.map((row) => (row.id === painId ? updated : row)));
      setEditingPainId(null);
      showToast('Pain log updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update pain log.', 'error');
    } finally {
      setSavingPainEdit(false);
    }
  }

  async function handleDeletePainLog(painId: string) {
    if (!accessToken) return;
    try {
      await deletePainLogApi(painId, accessToken, markSessionExpired);
      setPainLogs((prev) => prev.filter((row) => row.id !== painId));
      setSessions((prev) =>
        prev.map((s) => ({ ...s, painLogs: s.painLogs.filter((p) => p.id !== painId) }))
      );
      showToast('Pain log deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete pain log.', 'error');
    }
  }

  async function handleConfirmDeleteSession() {
    if (!accessToken || !deleteTargetSessionId) return;
    setDeletingSession(true);
    try {
      await deleteSessionApi(deleteTargetSessionId, accessToken, markSessionExpired);
      setDeleteTargetSessionId(null);
      await loadAll();
      showToast('Session and linked entries removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete session.', 'error');
    } finally {
      setDeletingSession(false);
    }
  }

  function exportCsvSummary() {
    const header = [
      'Session ID',
      'Status',
      'Started At',
      'Valid Hold (s)',
      'Wall Clock (s)',
      'Completed Poses',
      'Form Score (%)',
      'Rule Version',
    ];
    const rows = sessions.map((s) => [
      s.id,
      s.status,
      s.startedAt,
      String(s.totalValidHoldSeconds),
      String(s.totalWallClockSeconds),
      `${s.completedPoseCount}/${s.plannedPoseCount}`,
      s.overallFormScore !== null ? String(s.overallFormScore) : 'N/A',
      s.ruleVersion,
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yoga-session-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Session history CSV exported.', 'success');
  }

  return (
    <WorkspaceShell
      title="Session History & Check-Ins"
      subtitle="Recorded practice sessions, pain check-ins, and adaptive progression controls"
      language={language}
      onToggleLanguage={onToggleLanguage}
      headerActions={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true);
              void loadAll();
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsvSummary}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Link to="/session">
            <Button variant="primary" size="sm">
              Start Session
            </Button>
          </Link>
        </div>
      }
    >
      {error && (
        <Alert variant="error" title="History Load Notice">
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* Adaptive Progression Card */}
          {progressState && (
            <section className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Flame className="h-4 w-4 text-[#183629]" aria-hidden="true" />
                    <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                      Adaptive Difficulty &amp; Streak Summary
                    </h2>
                    <Badge variant="moss">Tier: {progressState.currentDifficultyTier}</Badge>
                    <Badge variant="stone">Rule v{PROGRESSION_RULE_VERSION}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#242923]/75">
                    Current Streak:{' '}
                    <strong className="font-mono text-[#10271D]">
                      {progressState.currentStreakDays} day(s)
                    </strong>{' '}
                    • Longest:{' '}
                    <strong className="font-mono text-[#10271D]">
                      {progressState.longestStreakDays} day(s)
                    </strong>
                    {progressState.lastAdjustmentReason &&
                      ` • ${progressState.lastAdjustmentReason}`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={savingPreference}
                    onClick={() => void handlePreferenceAction('keep_current')}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    Keep Current Level
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={savingPreference}
                    onClick={() => void handlePreferenceAction('reduce_difficulty')}
                  >
                    Reduce Difficulty Safely
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* Session Filters */}
          <section className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
            <div className="grid gap-4 sm:grid-cols-4">
              <Select
                label="Session Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'stopped_safety', label: 'Safety Stopped' },
                  { value: 'abandoned', label: 'Ended Early' },
                ]}
              />
              <Input
                label="From Date"
                type="date"
                value={fromDateFilter}
                onChange={(e) => setFromDateFilter(e.target.value)}
              />
              <Input
                label="To Date"
                type="date"
                value={toDateFilter}
                onChange={(e) => setToDateFilter(e.target.value)}
              />
              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setStatusFilter('');
                    setFromDateFilter('');
                    setToDateFilter('');
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </section>

          {/* Session List */}
          <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                Completed &amp; Logged Sessions ({sessions.length})
              </h2>
            </div>

            {sessions.length === 0 ? (
              <EmptyState
                title="No matching sessions recorded"
                description="Complete a guided practice session or clear your active date/status filters."
              />
            ) : (
              <ul className="divide-y divide-[#DCE5DE]">
                {sessions.map((s) => {
                  const meta = SESSION_STATUS_META[s.status];
                  return (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                          <span className="font-medium text-[#10271D]">
                            {new Date(s.startedAt).toLocaleString()}
                          </span>
                          {s.safetyEvents.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[#6E2A22]">
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              {s.safetyEvents.length} safety event(s)
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[#242923]/75">
                          Valid hold: {s.totalValidHoldSeconds}s / Wall clock:{' '}
                          {s.totalWallClockSeconds}s • Poses: {s.completedPoseCount}/
                          {s.plannedPoseCount} • Form:{' '}
                          {s.overallFormScore !== null ? `${s.overallFormScore}%` : 'N/A'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/history/${s.id}`}>
                          <Button variant="outline" size="sm">
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            View Results
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTargetSessionId(s.id)}
                          aria-label={`Delete session from ${new Date(s.startedAt).toLocaleDateString()}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#C96D61]" aria-hidden="true" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Pain Check-In Logger & List */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 lg:col-span-5">
              <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                Log Body Check-In / Pain Rating
              </h2>
              <form onSubmit={handleCreatePainLog} className="mt-4 space-y-4">
                <Select
                  label="Check-In Timing"
                  value={newPainTiming}
                  onChange={(v) =>
                    setNewPainTiming(v as 'check_in' | 'pre_session' | 'post_session')
                  }
                  options={[
                    { value: 'check_in', label: 'Daily Check-In' },
                    { value: 'pre_session', label: 'Pre-Session' },
                    { value: 'post_session', label: 'Post-Session' },
                  ]}
                />

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="new-pain-slider" className="font-medium text-[#10271D]">
                      Pain / Discomfort (0–10)
                    </label>
                    <span className="font-mono font-semibold text-[#183629] tabular-nums">
                      {newPainRating} / 10
                    </span>
                  </div>
                  <input
                    id="new-pain-slider"
                    type="range"
                    min={0}
                    max={10}
                    value={newPainRating}
                    onChange={(e) => setNewPainRating(Number(e.target.value))}
                    className="mt-2 w-full cursor-pointer accent-[#183629]"
                  />
                </div>

                <Input
                  label="Body Area (Optional)"
                  placeholder="e.g., Lower back, left knee"
                  value={newPainBodyArea}
                  onChange={(e) => setNewPainBodyArea(e.target.value)}
                />

                <Input
                  label="Notes (Optional)"
                  placeholder="e.g., Felt comfortable after Cat-Cow"
                  value={newPainNotes}
                  onChange={(e) => setNewPainNotes(e.target.value)}
                />

                <Button type="submit" loading={creatingPainLog} leftIcon={Plus} className="w-full">
                  Save Pain Check-In
                </Button>
              </form>
            </section>

            <section className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 lg:col-span-7">
              <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                Pain Check-In Log ({painLogs.length})
              </h2>

              {painLogs.length === 0 ? (
                <p className="mt-4 text-xs text-[#242923]/75">
                  No self-reported pain check-ins recorded yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#DCE5DE]">
                  {painLogs.map((log) => (
                    <li key={log.id} className="py-3 text-xs">
                      {editingPainId === log.id ? (
                        <div className="space-y-3 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3">
                          <div className="grid gap-3 sm:grid-cols-3">
                            <Input
                              label="Rating (0–10)"
                              type="number"
                              min={0}
                              max={10}
                              value={String(editPainRating)}
                              onChange={(e) => setEditPainRating(Number(e.target.value))}
                            />
                            <Input
                              label="Body Area"
                              value={editPainBodyArea}
                              onChange={(e) => setEditPainBodyArea(e.target.value)}
                            />
                            <Input
                              label="Notes"
                              value={editPainNotes}
                              onChange={(e) => setEditPainNotes(e.target.value)}
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingPainId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              loading={savingPainEdit}
                              onClick={() => void handleSavePainEdit(log.id)}
                            >
                              Save
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={log.painRating >= 7 ? 'vermilion' : 'stone'}>
                                {log.painRating}/10
                              </Badge>
                              <span className="font-medium text-[#10271D] capitalize">
                                {log.timing.replace('_', ' ')}
                              </span>
                              {log.bodyArea && (
                                <span className="text-[#242923]/75">• {log.bodyArea}</span>
                              )}
                            </div>
                            {log.notes && <p className="mt-1 text-[#242923]/75">{log.notes}</p>}
                            <p className="mt-0.5 text-[11px] text-[#242923]/75">
                              {new Date(log.loggedAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => startEditingPainLog(log)}
                              aria-label="Edit pain log"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleDeletePainLog(log.id)}
                              aria-label="Delete pain log"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[#C96D61]" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <Dialog
        open={Boolean(deleteTargetSessionId)}
        heading="Delete Session Record?"
        description="This permanently removes the session and its pose/safety logs."
        confirmLabel={deletingSession ? 'Deleting…' : 'Delete Session'}
        confirmVariant="destructive"
        autoCloseOnConfirm={false}
        onConfirm={() => void handleConfirmDeleteSession()}
        onClose={() => setDeleteTargetSessionId(null)}
      />
    </WorkspaceShell>
  );
}
