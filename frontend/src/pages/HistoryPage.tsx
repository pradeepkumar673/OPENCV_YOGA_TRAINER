import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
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
import { PageShell } from '../components/layout/PageShell';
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

  // New standalone pain log form state
  const [newPainTiming, setNewPainTiming] = useState<'check_in' | 'pre_session' | 'post_session'>(
    'check_in'
  );
  const [newPainRating, setNewPainRating] = useState(2);
  const [newPainBodyArea, setNewPainBodyArea] = useState('');
  const [newPainNotes, setNewPainNotes] = useState('');
  const [creatingPainLog, setCreatingPainLog] = useState(false);

  // Inline edit pain log state
  const [editingPainId, setEditingPainId] = useState<string | null>(null);
  const [editPainRating, setEditPainRating] = useState(0);
  const [editPainBodyArea, setEditPainBodyArea] = useState('');
  const [editPainNotes, setEditPainNotes] = useState('');
  const [savingPainEdit, setSavingPainEdit] = useState(false);

  // Session list filters (status & local calendar date range)
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [fromDateFilter, setFromDateFilter] = useState<string>('');
  const [toDateFilter, setToDateFilter] = useState<string>('');

  // Confirm delete session dialog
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
        setSessions(sessionRes.sessions);
        setProgressState(sessionRes.progressState);
        setPainLogs(painRes);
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

  function handleExportPersonalData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      note: 'Personal non-diagnostic yoga session history & pain logs export.',
      progressionRuleVersion: PROGRESSION_RULE_VERSION,
      progressState,
      sessions,
      painLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `yoga-session-history-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('Exported personal session & pain history as JSON.', 'success');
  }

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="gold">History, Streaks & Pain Logs</Badge>
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Session History &amp; Pain Logs
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                பயிற்சி மற்றும் வலி பதிவுகள்
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                Chronological record of completed sessions, pre/post pain check-ins, safety-stop
                events, and conservative progression rules ({PROGRESSION_RULE_VERSION}).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                surface="dark"
                size="sm"
                onClick={() => {
                  setLoading(true);
                  void loadAll();
                }}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportPersonalData}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Export JSON Data
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
          {error && (
            <Alert variant="error" title="History Load Notice">
              {error}
            </Alert>
          )}

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : (
            <>
              {/* Streaks & Conservative Adaptive Progression */}
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.42)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Flame className="h-5 w-5 text-[#9D4029]" aria-hidden="true" />
                    <h2 className="font-display text-xl font-bold text-[#14231B]">
                      Streaks &amp; Conservative Adaptive Progression
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge surface="light" variant="gold">
                      Tier: {progressState?.currentDifficultyTier ?? 'gentle'}
                    </Badge>
                    {progressState?.progressionLockedBySafety && (
                      <Badge surface="light" variant="vermilion">
                        Upgrades Paused for Safety
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-[#F1E8D2] p-4">
                    <span className="block text-xs font-semibold uppercase text-[#5A5244]">
                      Current Daily Streak
                    </span>
                    <span className="font-numeric text-2xl font-bold text-[#14231B]">
                      {progressState?.currentStreakDays ?? 0} day(s)
                    </span>
                    <p className="mt-1 text-[11px] text-[#5A5244]">
                      Counts completed sessions only; deduplicates same-day sessions in your
                      timezone.
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F1E8D2] p-4">
                    <span className="block text-xs font-semibold uppercase text-[#5A5244]">
                      Longest Streak
                    </span>
                    <span className="font-numeric text-2xl font-bold text-[#14231B]">
                      {progressState?.longestStreakDays ?? 0} day(s)
                    </span>
                    <p className="mt-1 text-[11px] text-[#5A5244]">
                      Total completed sessions: {progressState?.totalCompletedSessions ?? 0}.
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F1E8D2] p-4">
                    <span className="block text-xs font-semibold uppercase text-[#5A5244]">
                      Rule Explanation (v{PROGRESSION_RULE_VERSION})
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-[#211F1B]">
                      {progressState?.lastAdjustmentReason ||
                        'Steady gentle tier until 2+ consecutive clean completed sessions with sufficient camera coverage (≥60%). Non-diagnostic wellness pacing only.'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#AA8950]/30 pt-4">
                  <p className="flex items-center gap-2 text-xs text-[#5A5244]">
                    <SlidersHorizontal className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                    You can always keep your current intensity or step down a tier at any time.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      surface="light"
                      size="sm"
                      disabled={savingPreference}
                      onClick={() => void handlePreferenceAction('keep_current')}
                    >
                      Keep Current Difficulty
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={
                        savingPreference || progressState?.currentDifficultyTier === 'restorative'
                      }
                      onClick={() => void handlePreferenceAction('reduce_difficulty')}
                    >
                      Reduce Difficulty Tier
                    </Button>
                  </div>
                </div>
              </div>

              {/* Recorded Sessions */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold text-[#14231B]">
                    Recorded Sessions ({sessions.length})
                  </h2>

                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[165px]">
                      <Select
                        surface="light"
                        label="Filter Status"
                        value={statusFilter}
                        onChange={(val) => {
                          setLoading(true);
                          setStatusFilter(val);
                        }}
                        options={[
                          { value: '', label: 'All statuses' },
                          { value: 'completed', label: 'Completed' },
                          { value: 'stopped_safety', label: 'Safety Stopped' },
                          { value: 'abandoned', label: 'Ended Early' },
                          { value: 'paused', label: 'Paused' },
                          { value: 'in_progress', label: 'In Progress' },
                        ]}
                      />
                    </div>
                    <div>
                      <Input
                        surface="light"
                        type="date"
                        label="From Date"
                        value={fromDateFilter}
                        onChange={(e) => {
                          setLoading(true);
                          setFromDateFilter(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <Input
                        surface="light"
                        type="date"
                        label="To Date"
                        value={toDateFilter}
                        onChange={(e) => {
                          setLoading(true);
                          setToDateFilter(e.target.value);
                        }}
                      />
                    </div>
                  </div>
                </div>

                {sessions.length === 0 ? (
                  <EmptyState
                    surface="light"
                    title="No Recorded Sessions Yet"
                    description="Complete or end a guided session on /session and confirm your post-session check-in to see persisted history here."
                  />
                ) : (
                  <div className="space-y-4">
                    {sessions.map((session) => {
                      const statusMeta = SESSION_STATUS_META[session.status];
                      return (
                        <article
                          key={session.id}
                          className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_5px_0_rgba(170,137,80,0.35)]"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge surface="light" variant={statusMeta.variant}>
                                  {statusMeta.label}
                                </Badge>
                                <Badge surface="light" variant="stone">
                                  Rule v{session.ruleVersion}
                                </Badge>
                                {session.sessionPlanTitle && (
                                  <Badge surface="light" variant="gold">
                                    Plan: {session.sessionPlanTitle}
                                  </Badge>
                                )}
                                <span className="text-xs text-[#5A5244]">
                                  {new Date(session.startedAt).toLocaleString()} ({session.timezone}
                                  )
                                </span>
                              </div>

                              <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#211F1B]">
                                <span>
                                  Valid Hold: <strong>{session.totalValidHoldSeconds}s</strong> /
                                  Wall Clock: <strong>{session.totalWallClockSeconds}s</strong>
                                </span>
                                <span>
                                  Coverage:{' '}
                                  <strong>
                                    {session.trackingCoveragePct !== null
                                      ? `${session.trackingCoveragePct}%`
                                      : 'N/A'}
                                  </strong>
                                </span>
                                <span>
                                  Form Consistency:{' '}
                                  <strong>
                                    {session.overallFormScore !== null
                                      ? `${session.overallFormScore}%`
                                      : 'N/A'}
                                  </strong>
                                </span>
                                <span>
                                  Poses:{' '}
                                  <strong>
                                    {session.completedPoseCount}/{session.plannedPoseCount}
                                  </strong>
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Link to={`/history/${session.id}`}>
                                <Button variant="outline" surface="light" size="sm">
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  View Detail
                                </Button>
                              </Link>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => setDeleteTargetSessionId(session.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Delete Session
                              </Button>
                            </div>
                          </div>

                          {session.postWorseningSymptoms && (
                            <div className="mt-3">
                              <Alert variant="warning" title="Worsening Symptoms Reported">
                                Post-session check-in noted new or worsening symptoms. Upgrades are
                                held conservatively until two comfortable sessions complete.
                              </Alert>
                            </div>
                          )}

                          {session.sessionPoses.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {session.sessionPoses.map((sp) => (
                                <span
                                  key={sp.id}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#AA8950]/45 bg-[#F2E9D5] px-2.5 py-1 text-[11px] text-[#211F1B]"
                                >
                                  <strong>#{sp.sequenceOrder}</strong>{' '}
                                  {sp.pose?.commonNameEn ?? 'Pose'}
                                  {sp.variant ? ` (${sp.variant.titleEn})` : ''} &bull;{' '}
                                  {sp.validHoldSeconds}s/{sp.actualSeconds}s
                                </span>
                              ))}
                            </div>
                          )}

                          {session.safetyEvents.length > 0 && (
                            <div className="mt-3 rounded-lg border border-[#9D4029]/40 bg-[#9D4029]/10 p-3 text-xs text-[#6B2717]">
                              <p className="flex items-center gap-1.5 font-semibold">
                                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                                Safety Events ({session.safetyEvents.length})
                              </p>
                              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                                {session.safetyEvents.map((se) => (
                                  <li key={se.id}>
                                    {se.eventType} ({se.severity}): {se.details}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {session.notes && (
                            <p className="mt-2 text-xs italic text-[#5A5244]">
                              Notes: {session.notes}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pre / Post & Standalone Pain Logs Manager */}
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.42)]">
                <h2 className="font-display text-2xl font-bold text-[#14231B]">
                  Pain Logs (Pre / Post / Check-In)
                </h2>
                <p className="mt-1 text-xs text-[#5A5244]">
                  Uses the same 0–10 intake pain rating scale. Edit or delete any of your own
                  entries below.
                </p>

                <form
                  onSubmit={(e) => void handleCreatePainLog(e)}
                  className="mt-4 grid gap-3 rounded-lg border border-[#AA8950]/45 bg-[#F2E9D5] p-4 sm:grid-cols-4"
                >
                  <Select
                    surface="light"
                    label="Timing"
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
                  <Select
                    surface="light"
                    label="Pain Rating (0–10)"
                    value={String(newPainRating)}
                    onChange={(v) => setNewPainRating(Number(v))}
                    options={Array.from({ length: 11 }, (_, idx) => ({
                      value: String(idx),
                      label: `${idx} / 10`,
                    }))}
                  />
                  <Input
                    surface="light"
                    label="Body Area (Optional)"
                    value={newPainBodyArea}
                    onChange={(e) => setNewPainBodyArea(e.target.value)}
                    placeholder="e.g., lower_back"
                  />
                  <div className="flex items-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={creatingPainLog}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {creatingPainLog ? 'Saving…' : 'Add Pain Entry'}
                    </Button>
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      surface="light"
                      label="Optional Notes"
                      value={newPainNotes}
                      onChange={(e) => setNewPainNotes(e.target.value)}
                      placeholder="Comfort level or morning stiffness note"
                    />
                  </div>
                </form>

                <div className="mt-5 space-y-3">
                  {painLogs.length === 0 ? (
                    <p className="text-xs text-[#5A5244]">No pain logs recorded yet.</p>
                  ) : (
                    painLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-lg border border-[#AA8950]/45 bg-[#FFFDF8] p-4"
                      >
                        {editingPainId === log.id ? (
                          <div className="grid gap-3 sm:grid-cols-4">
                            <Select
                              surface="light"
                              label="Edit Rating (0–10)"
                              value={String(editPainRating)}
                              onChange={(v) => setEditPainRating(Number(v))}
                              options={Array.from({ length: 11 }, (_, idx) => ({
                                value: String(idx),
                                label: `${idx} / 10`,
                              }))}
                            />
                            <Input
                              surface="light"
                              label="Body Area"
                              value={editPainBodyArea}
                              onChange={(e) => setEditPainBodyArea(e.target.value)}
                            />
                            <Input
                              surface="light"
                              label="Notes"
                              value={editPainNotes}
                              onChange={(e) => setEditPainNotes(e.target.value)}
                            />
                            <div className="flex items-end gap-2">
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={savingPainEdit}
                                onClick={() => void handleSavePainEdit(log.id)}
                              >
                                Save Changes
                              </Button>
                              <Button
                                variant="outline"
                                surface="light"
                                size="sm"
                                onClick={() => setEditingPainId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge surface="light" variant="gold">
                                  {log.painRating} / 10
                                </Badge>
                                <Badge surface="light" variant="stone">
                                  {log.timing}
                                </Badge>
                                {log.bodyArea && (
                                  <span className="text-xs font-semibold text-[#14231B]">
                                    {log.bodyArea}
                                  </span>
                                )}
                                <span className="text-xs text-[#5A5244]">
                                  {new Date(log.loggedAt).toLocaleString()}
                                </span>
                              </div>
                              {log.notes && <p className="text-xs text-[#211F1B]">{log.notes}</p>}
                            </div>

                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                surface="light"
                                size="sm"
                                onClick={() => startEditingPainLog(log)}
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => void handleDeletePainLog(log.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <Dialog
        open={deleteTargetSessionId !== null}
        heading="Delete Recorded Session?"
        description="This deletes the selected session record along with any linked session pain logs and safety events."
        cancelLabel="Cancel"
        confirmLabel={deletingSession ? 'Deleting…' : 'Confirm Delete Session'}
        confirmVariant="destructive"
        autoCloseOnConfirm={false}
        onConfirm={() => void handleConfirmDeleteSession()}
        onClose={() => !deletingSession && setDeleteTargetSessionId(null)}
      />
    </PageShell>
  );
}
