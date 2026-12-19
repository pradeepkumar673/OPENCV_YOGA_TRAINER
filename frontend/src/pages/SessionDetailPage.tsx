import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getSessionByIdApi, type PersistedSessionDetail } from '../api/sessions';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { Alert, Badge, Button, Dialog, ErrorState, Skeleton } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import type { UiLanguage } from '../theme/yogaCopy';

interface SessionDetailPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function SessionDetailPage({ language, onToggleLanguage }: SessionDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [loading, setLoading] = useState(Boolean(accessToken && id));
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<PersistedSessionDetail | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    if (!accessToken || !id) return undefined;

    getSessionByIdApi(id, accessToken, markSessionExpired)
      .then((res) => {
        if (!active) return;
        setSession(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load session detail.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, id, markSessionExpired]);

  return (
    <WorkspaceShell
      title="Session Results"
      subtitle={
        session
          ? `Completed ${new Date(session.startedAt).toLocaleString()} (${session.timezone})`
          : 'Pose-by-pose valid holds, alignment breakdown, and safety events'
      }
      language={language}
      onToggleLanguage={onToggleLanguage}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/history">
            <Button variant="outline" size="sm" leftIcon={ArrowLeft}>
              Session History
            </Button>
          </Link>
          {session && (
            <Button variant="outline" size="sm" onClick={() => setReportModalOpen(true)}>
              View Detailed Log
            </Button>
          )}
          <Link to="/dashboard">
            <Button variant="primary" size="sm">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : error || !session ? (
        <ErrorState
          title="Session Record Not Found"
          message={error ?? 'This session could not be loaded or belongs to another user.'}
        />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-xs font-medium text-[#242923]/75">Valid Hold / Wall Clock</p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {session.totalValidHoldSeconds}s / {session.totalWallClockSeconds}s
              </p>
            </article>
            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-xs font-medium text-[#242923]/75">Completed Exercises</p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {session.completedPoseCount} / {session.plannedPoseCount}
              </p>
            </article>
            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-xs font-medium text-[#242923]/75">Posture Accuracy</p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {session.overallFormScore !== null ? `${session.overallFormScore}%` : 'N/A'}
              </p>
            </article>
            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-xs font-medium text-[#242923]/75">Tracking Coverage</p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {session.trackingCoveragePct !== null ? `${session.trackingCoveragePct}%` : 'N/A'}
              </p>
            </article>
          </section>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] px-5 py-3 text-xs">
            <Badge
              variant={
                session.status === 'completed'
                  ? 'moss'
                  : session.status === 'stopped_safety'
                    ? 'vermilion'
                    : 'stone'
              }
            >
              {session.status}
            </Badge>
            <Badge variant="gold">Rule v{session.ruleVersion}</Badge>
            <span className="text-[#242923]/75">
              Pre/Post Pain:{' '}
              <strong className="font-mono text-[#10271D]">
                {session.painLogs.length > 0
                  ? session.painLogs
                      .map((p) => `${p.timing.replace('_', ' ')}: ${p.painRating}/10`)
                      .join(' · ')
                  : 'Not logged'}
              </strong>
            </span>
            {session.notes && (
              <span className="text-[#242923]/75">
                • Notes: <strong className="text-[#10271D]">{session.notes}</strong>
              </span>
            )}
          </div>

          {session.safetyEvents.length > 0 && (
            <Alert variant="warning" title={`Safety Events (${session.safetyEvents.length})`}>
              <ul className="mt-1 space-y-1 text-xs">
                {session.safetyEvents.map((ev) => (
                  <li key={ev.id} className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      <strong>[{ev.eventType}]</strong> {ev.details}
                    </span>
                  </li>
                ))}
              </ul>
            </Alert>
          )}

          <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                Pose-by-Pose Completion &amp; Alignment Breakdown
              </h2>
              <p className="text-xs text-[#242923]/75">
                Hold duration and time spent in target alignment zones
              </p>
            </div>

            {session.sessionPoses.length === 0 ? (
              <p className="text-xs text-[#242923]/75">No pose logs recorded in this session.</p>
            ) : (
              <div className="space-y-3">
                {session.sessionPoses.map((log) => {
                  const pct =
                    log.plannedSeconds > 0
                      ? Math.min(100, Math.round((log.validHoldSeconds / log.plannedSeconds) * 100))
                      : 0;
                  const metric = log.performanceMetrics?.[0];
                  return (
                    <div
                      key={log.id}
                      className="space-y-2 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-[#183629]">
                            #{log.sequenceOrder}
                          </span>
                          <span className="text-sm font-semibold text-[#10271D]">
                            {log.pose?.commonNameEn ?? log.poseId}
                          </span>
                          {log.variant && <Badge variant="blossom">{log.variant.titleEn}</Badge>}
                          <Badge variant={log.status === 'completed' ? 'moss' : 'stone'}>
                            {log.status}
                          </Badge>
                        </div>
                        <span className="font-mono text-[#10271D] tabular-nums">
                          {log.validHoldSeconds}s / {log.plannedSeconds}s hold
                          {metric ? ` • ${Math.round(metric.greenPercent)}% green` : ''}
                        </span>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5DEC9]">
                        <div
                          className="h-full rounded-full bg-[#8A9C79]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {metric && (
                        <p className="font-mono text-[11px] text-[#242923]/75">
                          Green {Math.round(metric.greenPercent)}% · Amber{' '}
                          {Math.round(metric.amberPercent)}% · Red {Math.round(metric.redPercent)}%
                          {metric.avgAngleDeg !== null
                            ? ` · Avg Angle ${Math.round(metric.avgAngleDeg)}°`
                            : ''}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <Dialog
        open={reportModalOpen}
        heading="Detailed Biomechanical Log"
        cancelLabel="Close"
        onClose={() => setReportModalOpen(false)}
      >
        {session && (
          <div className="space-y-2 text-sm text-[#242923]/75">
            <p>
              <strong>Session ID:</strong>{' '}
              <span className="font-mono text-xs text-[#10271D]">{session.id}</span>
            </p>
            <p>
              <strong>Status:</strong> {session.status} · <strong>Rule Version:</strong> v
              {session.ruleVersion}
            </p>
            <p>
              <strong>Posture Accuracy:</strong>{' '}
              <span className="font-mono text-[#10271D]">
                {session.overallFormScore !== null ? `${session.overallFormScore}%` : 'N/A'}
              </span>{' '}
              · <strong>Coverage:</strong>{' '}
              <span className="font-mono text-[#10271D]">
                {session.trackingCoveragePct !== null ? `${session.trackingCoveragePct}%` : 'N/A'}
              </span>
            </p>
            <p>
              <strong>Safety Events Recorded:</strong> {session.safetyEvents.length}
            </p>
          </div>
        )}
      </Dialog>
    </WorkspaceShell>
  );
}
