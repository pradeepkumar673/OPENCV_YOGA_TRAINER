import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarClock, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getSessionByIdApi, type PersistedSessionDetail } from '../api/sessions';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, Button, ErrorState, Skeleton } from '../components/ui';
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
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C98F] hover:text-[#FAF6EC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Session History
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="font-display text-3xl font-bold text-[#FAF6EC]">
              Session Performance Detail
            </h1>
          </div>
          <p className="mt-2 text-xs text-[#C9D2C4]">
            Pose-by-pose valid holds, alignment breakdown, variants used, pain ratings, and safety
            notes.
          </p>
        </div>
      </section>

      <section className="parchment-surface py-10">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-56 w-full" />
            </div>
          ) : error || !session ? (
            <ErrorState
              title="Session Record Not Found"
              message={error ?? 'This session could not be loaded or belongs to another user.'}
            />
          ) : (
            <>
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.4)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      surface="light"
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
                    <Badge surface="light" variant="gold">
                      Rule v{session.ruleVersion}
                    </Badge>
                    <span className="text-xs text-[#5A5244]">
                      {new Date(session.startedAt).toLocaleString()} ({session.timezone})
                    </span>
                  </div>
                  <Link to="/dashboard">
                    <Button variant="outline" surface="light" size="sm">
                      Back to Dashboard
                    </Button>
                  </Link>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-4">
                  <div className="rounded-lg bg-[#F1E8D2] p-3">
                    <span className="block text-[10px] font-bold uppercase text-[#5A5244]">
                      Valid Hold / Wall Clock
                    </span>
                    <span className="font-numeric text-base font-bold">
                      {session.totalValidHoldSeconds}s / {session.totalWallClockSeconds}s
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#F1E8D2] p-3">
                    <span className="block text-[10px] font-bold uppercase text-[#5A5244]">
                      Poses Completed
                    </span>
                    <span className="font-numeric text-base font-bold">
                      {session.completedPoseCount} / {session.plannedPoseCount}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#F1E8D2] p-3">
                    <span className="block text-[10px] font-bold uppercase text-[#5A5244]">
                      Form Consistency
                    </span>
                    <span className="font-numeric text-base font-bold">
                      {session.overallFormScore !== null ? `${session.overallFormScore}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#F1E8D2] p-3">
                    <span className="block text-[10px] font-bold uppercase text-[#5A5244]">
                      Tracking Coverage
                    </span>
                    <span className="font-numeric text-base font-bold">
                      {session.trackingCoveragePct !== null
                        ? `${session.trackingCoveragePct}%`
                        : 'N/A'}
                    </span>
                  </div>
                </div>

                {session.notes && (
                  <p className="mt-4 rounded-lg border border-[#AA8950]/40 bg-[#F2E9D5] p-3 text-xs">
                    <strong>Session Notes:</strong> {session.notes}
                  </p>
                )}
              </div>

              {/* Pose-by-Pose Breakdown */}
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.4)]">
                <h2 className="font-display text-xl font-bold text-[#14231B]">
                  Pose-by-Pose Breakdown ({session.sessionPoses.length})
                </h2>

                {session.sessionPoses.length === 0 ? (
                  <p className="mt-2 text-xs text-[#5A5244]">
                    No individual pose outcomes recorded.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {session.sessionPoses.map((sp) => {
                      const metric = sp.performanceMetrics?.[0];
                      return (
                        <div
                          key={sp.id}
                          className="rounded-lg border border-[#AA8950]/45 bg-[#FFFDF8] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge surface="light" variant="stone">
                                #{sp.sequenceOrder} &bull; {sp.phase}
                              </Badge>
                              <h3 className="font-display text-base font-bold text-[#14231B]">
                                {sp.pose?.commonNameEn ?? 'Yoga Pose'}
                              </h3>
                              {sp.variant && (
                                <Badge surface="light" variant="gold">
                                  Variant: {sp.variant.titleEn}
                                </Badge>
                              )}
                            </div>
                            <Badge
                              surface="light"
                              variant={sp.status === 'completed' ? 'moss' : 'stone'}
                            >
                              {sp.status}
                            </Badge>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#5A5244]">
                            <span>
                              Valid Hold: <strong>{sp.validHoldSeconds}s</strong> / Wall:{' '}
                              <strong>{sp.actualSeconds}s</strong> (Planned {sp.plannedSeconds}s)
                            </span>
                            {metric && (
                              <span>
                                Alignment Bands: Green <strong>{metric.greenPercent}%</strong>{' '}
                                &bull; Amber <strong>{metric.amberPercent}%</strong> &bull; Red{' '}
                                <strong>{metric.redPercent}%</strong> &bull; Low-visibility{' '}
                                <strong>{Math.round(metric.lowVisibilityRatio * 100)}%</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Linked Pain Logs & Safety Events */}
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B]">
                  <h2 className="font-display text-lg font-bold text-[#14231B]">
                    Session Pain Ratings ({session.painLogs.length})
                  </h2>
                  {session.painLogs.length === 0 ? (
                    <p className="mt-2 text-xs text-[#5A5244]">No pain entries linked.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-xs">
                      {session.painLogs.map((log) => (
                        <li
                          key={log.id}
                          className="rounded-lg border border-[#AA8950]/40 bg-[#F2E9D5] p-3"
                        >
                          <div className="flex items-center justify-between">
                            <strong>{log.timing}</strong>
                            <Badge surface="light" variant="gold">
                              {log.painRating} / 10
                            </Badge>
                          </div>
                          {log.notes && <p className="mt-1 text-[#5A5244]">{log.notes}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B]">
                  <h2 className="flex items-center gap-1.5 font-display text-lg font-bold text-[#14231B]">
                    <ShieldAlert className="h-4 w-4 text-[#9D4029]" aria-hidden="true" />
                    Safety Interruptions ({session.safetyEvents.length})
                  </h2>
                  {session.safetyEvents.length === 0 ? (
                    <p className="mt-2 text-xs text-[#5A5244]">
                      No safety interruptions logged during this session.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {session.safetyEvents.map((ev) => (
                        <Alert
                          key={ev.id}
                          variant="warning"
                          title={`${ev.eventType} (${ev.severity})`}
                        >
                          {ev.details}
                        </Alert>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}
