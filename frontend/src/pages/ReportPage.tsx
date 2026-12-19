import { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Flag,
  Languages,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  APP_REPORT_VERSION,
  STATIC_UI_COPY,
  type AiExplainResponse,
  type SupportedLocale,
} from '@yoga/shared';
import {
  deleteReportApi,
  downloadReportPdfBlob,
  explainPracticeApi,
  flagExplanationApi,
  generateWellnessPdfApi,
  getReportSignedUrlApi,
  listReportsApi,
  type CreateReportResponse,
  type GeneratedReportDto,
} from '../api/reportsAndAi';
import { fetchDashboardSummaryApi, type DashboardSummaryResponse } from '../api/sessions';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { Alert, Badge, Button, EmptyState, Input, Skeleton, useToast } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import type { UiLanguage } from '../theme/yogaCopy';

interface ReportPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

function defaultPeriodDates(): { start: string; end: string } {
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const startDt = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { start: startDt.toISOString().slice(0, 10), end };
}

export function ReportPage({ language, onToggleLanguage }: ReportPageProps) {
  const { showToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const initialPeriod = defaultPeriodDates();
  const [contentLang, setContentLang] = useState<SupportedLocale>(language === 'ta' ? 'ta' : 'en');
  const [displayLabel, setDisplayLabel] = useState('');
  const [periodStart, setPeriodStart] = useState(initialPeriod.start);
  const [periodEnd, setPeriodEnd] = useState(initialPeriod.end);
  const [disclaimerAck, setDisclaimerAck] = useState(true);

  const [loading, setLoading] = useState(Boolean(accessToken));
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [reports, setReports] = useState<GeneratedReportDto[]>([]);
  const [latestGenerated, setLatestGenerated] = useState<CreateReportResponse | null>(null);
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummaryResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [explaining, setExplaining] = useState(false);
  const [explanationResult, setExplanationResult] = useState<AiExplainResponse | null>(null);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState<
    'inaccurate_numbers' | 'unsafe_or_medical_claim' | 'unclear_language' | 'other'
  >('unclear_language');
  const [flagComment, setFlagComment] = useState('');
  const [flagSubmitted, setFlagSubmitted] = useState(false);

  const copy = STATIC_UI_COPY[contentLang];
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  useEffect(() => {
    let active = true;
    if (!accessToken) return undefined;

    Promise.all([
      listReportsApi(accessToken, markSessionExpired),
      fetchDashboardSummaryApi({ range: '30d', timezone }, accessToken, markSessionExpired).catch(
        () => null
      ),
    ])
      .then(([savedReports, summary]) => {
        if (!active) return;
        setReports(Array.isArray(savedReports) ? savedReports : []);
        setDashboardSummary(summary);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load wellness reports.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, markSessionExpired, timezone]);

  async function handleGeneratePdf(e?: React.FormEvent) {
    e?.preventDefault();
    if (!accessToken) return;
    if (!disclaimerAck) {
      showToast('Please acknowledge that this is a non-diagnostic wellness summary.', 'warning');
      return;
    }

    setGeneratingPdf(true);
    setErrorMsg(null);
    try {
      const created = await generateWellnessPdfApi(
        {
          displayLabel: displayLabel.trim() || undefined,
          periodStart,
          periodEnd,
          timezone,
          language: contentLang,
          nonDiagnosticDisclaimerAck: true,
        },
        accessToken,
        markSessionExpired
      );
      setLatestGenerated(created);
      setReports((prev) => [created.report, ...prev.filter((r) => r.id !== created.report.id)]);
      showToast('One-page wellness PDF summary generated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate PDF report.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function triggerPdfDownload(url: string, labelName: string) {
    try {
      const blob = await downloadReportPdfBlob(url, accessToken);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `${labelName}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF download failed.', 'error');
    }
  }

  async function handleDownloadExistingReport(reportId: string, start: string, end: string) {
    if (!accessToken) return;
    try {
      const res = await getReportSignedUrlApi(reportId, accessToken, markSessionExpired);
      await triggerPdfDownload(
        res.downloadUrl,
        `wellness-summary-${start.slice(0, 10)}-to-${end.slice(0, 10)}`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to fetch download link.', 'error');
    }
  }

  async function handleDeleteReport(reportId: string) {
    if (!accessToken) return;
    try {
      await deleteReportApi(reportId, accessToken, markSessionExpired);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      if (latestGenerated?.report.id === reportId) {
        setLatestGenerated(null);
      }
      showToast('Private wellness report deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete report.', 'error');
    }
  }

  async function handleRequestExplanation(targetLang = contentLang) {
    if (!accessToken) return;
    setExplaining(true);
    setFlagSubmitted(false);
    setFlagOpen(false);
    try {
      const snap = latestGenerated?.metricsSnapshot;
      const ov = dashboardSummary?.analytics?.overview;
      const facts = {
        target: 'dashboard_summary' as const,
        titleEn: `Activity Summary (${periodStart} to ${periodEnd})`,
        titleTa: `பயிற்சி சுருக்கம் (${periodStart} – ${periodEnd})`,
        completedSessions: snap?.completedSessionsCount ?? ov?.completedSessionsCount ?? 0,
        totalValidHoldSeconds: snap?.totalValidHoldSeconds ?? ov?.totalValidHoldSeconds ?? 0,
        totalWallClockSeconds:
          snap?.totalWallClockSeconds ?? ov?.totalPracticeWallClockSeconds ?? 0,
        averageFormScorePct: snap?.averageValidFormScore ?? ov?.averageValidFormScore ?? null,
        averageCoveragePct:
          snap?.averageTrackingCoveragePct ?? ov?.averageTrackingCoveragePct ?? null,
        safetyInterruptions: snap?.safetyEventCount ?? ov?.safetyEventCount ?? 0,
        painRatingsSummary:
          snap?.painSummary.avgPostPain !== null && snap?.painSummary.avgPostPain !== undefined
            ? `post-session mean ${snap.painSummary.avgPostPain}/10`
            : undefined,
      };

      const res = await explainPracticeApi(
        { language: targetLang, facts },
        accessToken,
        markSessionExpired
      );
      setExplanationResult(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to build explanation.', 'error');
    } finally {
      setExplaining(false);
    }
  }

  async function handleSubmitFlag(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken || !explanationResult) return;
    try {
      await flagExplanationApi(
        {
          explanationId: explanationResult.explanationId,
          reason: flagReason,
          comment: flagComment.trim() || undefined,
        },
        accessToken,
        markSessionExpired
      );
      setFlagSubmitted(true);
      setFlagOpen(false);
      setFlagComment('');
      showToast(copy.flaggedConfirmation, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit report.', 'error');
    }
  }

  const ov = dashboardSummary?.analytics?.overview;

  return (
    <WorkspaceShell
      title="Progress & Clinical Summary Reports"
      subtitle="Consistency metrics, one-page PDF export, and grounded bilingual explanations"
      language={language}
      onToggleLanguage={onToggleLanguage}
      headerActions={
        <div className="flex items-center gap-2">
          <Badge variant="stone">App v{APP_REPORT_VERSION}</Badge>
          <div className="inline-flex rounded-lg border border-[#242923]/12 bg-[#F3EBD8] p-0.5">
            <button
              type="button"
              onClick={() => setContentLang('en')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                contentLang === 'en' ? 'bg-[#FAF7EF] text-[#10271D]' : 'text-[#242923]/75'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setContentLang('ta')}
              className={`font-tamil rounded-md px-2.5 py-1 text-xs font-medium ${
                contentLang === 'ta' ? 'bg-[#FAF7EF] text-[#10271D]' : 'text-[#242923]/75'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>
      }
    >
      {/* Top 4 Progress Metrics (ProgressAnalytics.html) */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
          <p className="text-xs font-medium text-[#242923]/75">Completed Sessions</p>
          <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
            {ov ? ov.completedSessionsCount : 0}
          </p>
        </article>
        <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
          <p className="text-xs font-medium text-[#242923]/75">Valid Hold Time</p>
          <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
            {ov ? `${Math.round(ov.totalValidHoldSeconds / 60)} min` : '0 min'}
          </p>
        </article>
        <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
          <p className="text-xs font-medium text-[#242923]/75">Weekly Consistency</p>
          <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
            {ov ? `${ov.weeklyConsistencyPct}%` : '0%'}
          </p>
        </article>
        <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
          <p className="text-xs font-medium text-[#242923]/75">Average Form Score</p>
          <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
            {ov?.averageValidFormScore !== null && ov?.averageValidFormScore !== undefined
              ? `${ov.averageValidFormScore}%`
              : 'N/A'}
          </p>
        </article>
      </section>

      {errorMsg && (
        <Alert variant="error" title="Report Generation Notice">
          {errorMsg}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* PDF Generator Card */}
          <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#183629]" aria-hidden="true" />
              <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                Generate One-Page Wellness PDF
              </h2>
            </div>

            <form onSubmit={handleGeneratePdf} className="space-y-4">
              <Input
                label="Participant Label (Optional, non-identifying)"
                placeholder="e.g., Practice Summary"
                value={displayLabel}
                onChange={(e) => setDisplayLabel(e.target.value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Period Start"
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                />
                <Input
                  label="Period End"
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3 text-xs text-[#10271D]">
                <input
                  type="checkbox"
                  checked={disclaimerAck}
                  onChange={(e) => setDisclaimerAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#183629]"
                />
                <span>{copy.nonDiagnosticBannerBody}</span>
              </label>

              <Button type="submit" loading={generatingPdf} leftIcon={FileText} className="w-full">
                {generatingPdf ? 'Generating PDF…' : copy.generateReportBtn}
              </Button>
            </form>

            {latestGenerated && (
              <Alert variant="success" title="PDF Ready">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Report ID <code className="font-mono">{latestGenerated.report.id}</code>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void triggerPdfDownload(
                        latestGenerated.downloadUrl,
                        `wellness-summary-${periodStart}-to-${periodEnd}`
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download PDF
                  </Button>
                </div>
              </Alert>
            )}
          </section>

          {/* AI Practice Explanation Card */}
          <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#183629]" aria-hidden="true" />
                <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                  {copy.reportTitle} — AI Summary
                </h2>
              </div>
              <Button
                variant="outline"
                size="sm"
                loading={explaining}
                onClick={() => void handleRequestExplanation(contentLang)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Explain Activity
              </Button>
            </div>

            <p className="text-xs text-[#242923]/75">
              Generates a grounded, non-diagnostic summary strictly from your verified session
              metrics in English or தமிழ்.
            </p>

            {explanationResult ? (
              <div className="space-y-3 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={explanationResult.isAiGenerated ? 'gold' : 'stone'}>
                    {explanationResult.isAiGenerated
                      ? STATIC_UI_COPY[explanationResult.language].aiGeneratedLabel
                      : STATIC_UI_COPY[explanationResult.language].templateFallbackLabel}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => setFlagOpen((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#242923]/75 hover:text-[#10271D]"
                  >
                    <Flag className="h-3 w-3" aria-hidden="true" />
                    <span>{copy.flagExplanationLabel}</span>
                  </button>
                </div>
                <p className="leading-relaxed text-[#10271D]">{explanationResult.explanation}</p>
                <p className="flex items-center gap-1.5 text-[11px] text-[#242923]/75">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#183629]" aria-hidden="true" />
                  <span>{explanationResult.nonDiagnosticNotice}</span>
                </p>

                {flagOpen && (
                  <form
                    onSubmit={handleSubmitFlag}
                    className="space-y-2.5 border-t border-[#242923]/12 pt-3"
                  >
                    <select
                      aria-label="Reason for flagging"
                      value={flagReason}
                      onChange={(e) =>
                        setFlagReason(
                          e.target.value as
                            | 'inaccurate_numbers'
                            | 'unsafe_or_medical_claim'
                            | 'unclear_language'
                            | 'other'
                        )
                      }
                      className="w-full rounded-lg border border-[#242923]/12 bg-[#FAF7EF] px-3 py-2 text-xs"
                    >
                      <option value="unclear_language">Unclear language</option>
                      <option value="inaccurate_numbers">Inaccurate numbers</option>
                      <option value="unsafe_or_medical_claim">Unsafe or medical claim</option>
                      <option value="other">Other</option>
                    </select>
                    <Input
                      label="Optional Comment"
                      value={flagComment}
                      onChange={(e) => setFlagComment(e.target.value)}
                    />
                    <Button type="submit" size="sm">
                      Submit Feedback Flag
                    </Button>
                  </form>
                )}
                {flagSubmitted && (
                  <p className="text-xs font-medium text-[#234730]">{copy.flaggedConfirmation}</p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#242923]/12 p-6 text-center text-xs text-[#242923]/75">
                <Languages className="mx-auto mb-2 h-5 w-5 text-[#779B83]" aria-hidden="true" />
                Click &ldquo;Explain Activity&rdquo; to build a grounded practice summary.
              </div>
            )}
          </section>
        </div>
      )}

      {/* Saved Reports List */}
      <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
        <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
          Saved Wellness Reports ({reports.length})
        </h2>

        {reports.length === 0 ? (
          <EmptyState
            title="No Saved PDF Reports Yet"
            description="Generate your first one-page wellness summary above to download or share with a physiotherapist."
          />
        ) : (
          <ul className="divide-y divide-[#DCE5DE]">
            {reports.map((rep) => (
              <li
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <p className="font-medium text-[#10271D]">
                    {rep.periodStart.slice(0, 10)} → {rep.periodEnd.slice(0, 10)} ({rep.reportType})
                  </p>
                  <p className="text-[#242923]/75">
                    Generated {new Date(rep.generatedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void handleDownloadExistingReport(rep.id, rep.periodStart, rep.periodEnd)
                    }
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDeleteReport(rep.id)}
                    aria-label="Delete report"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#C96D61]" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </WorkspaceShell>
  );
}
