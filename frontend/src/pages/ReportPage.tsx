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
import { PageShell } from '../components/layout/PageShell';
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

  // AI Explanation state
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
        setReports(savedReports);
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
      const ov = dashboardSummary?.analytics.overview;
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

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="gold">Clinical Handoff &amp; Explanations</Badge>
                <Badge variant="stone">App v{APP_REPORT_VERSION}</Badge>
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Physiotherapist-Ready Wellness Report
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                {STATIC_UI_COPY.ta.reportTitle}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                {copy.reportSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant={contentLang === 'en' ? 'primary' : 'outline'}
                surface="dark"
                size="sm"
                onClick={() => setContentLang('en')}
              >
                <Languages className="h-4 w-4" aria-hidden="true" />
                English
              </Button>
              <Button
                variant={contentLang === 'ta' ? 'primary' : 'outline'}
                surface="dark"
                size="sm"
                onClick={() => setContentLang('ta')}
              >
                தமிழ்
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
          <Alert variant="info" title={copy.nonDiagnosticBannerTitle}>
            {copy.nonDiagnosticBannerBody}
          </Alert>

          {errorMsg && (
            <Alert variant="error" title="Report Notice">
              {errorMsg}
            </Alert>
          )}

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <>
              {/* One-Page PDF Report Generator */}
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.42)]">
                <h2 className="font-display text-2xl font-bold text-[#14231B]">
                  {copy.reportTitle}
                </h2>
                <p className="mt-1 text-xs text-[#5A5244]">
                  {copy.methodologyHeading}: {copy.methodologyBody}
                </p>

                <form
                  onSubmit={(e) => void handleGeneratePdf(e)}
                  className="mt-5 grid gap-4 sm:grid-cols-3"
                >
                  <Input
                    surface="light"
                    label="Optional Display Label (on PDF)"
                    maxLength={60}
                    value={displayLabel}
                    onChange={(e) => setDisplayLabel(e.target.value)}
                    placeholder="e.g., Arjun Practice Log"
                  />
                  <Input
                    surface="light"
                    type="date"
                    label="Period Start"
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                  />
                  <Input
                    surface="light"
                    type="date"
                    label="Period End"
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                  />

                  <label className="flex items-start gap-2.5 rounded-lg border border-[#AA8950]/50 bg-[#F2E9D5] p-3 text-xs sm:col-span-3">
                    <input
                      type="checkbox"
                      checked={disclaimerAck}
                      onChange={(e) => setDisclaimerAck(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#203B2B]"
                    />
                    <span>
                      I understand this one-page report is a{' '}
                      <strong>non-diagnostic wellness activity summary</strong> and not a clinical
                      assessment, medical diagnosis, or treatment prescription.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={generatingPdf || !disclaimerAck}
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      {generatingPdf ? 'Generating PDF…' : copy.generateReportBtn}
                    </Button>
                    {latestGenerated && (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="md"
                          onClick={() =>
                            void triggerPdfDownload(
                              latestGenerated.downloadUrl,
                              `wellness-summary-${periodStart}-to-${periodEnd}`
                            )
                          }
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          {copy.downloadPdfBtn}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          surface="light"
                          size="md"
                          disabled={generatingPdf}
                          onClick={() => void handleGeneratePdf()}
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          {copy.regenerateReportBtn}
                        </Button>
                      </>
                    )}
                  </div>
                </form>

                {latestGenerated && (
                  <div className="mt-6 rounded-lg border border-[#294C36]/45 bg-[#FFFDF8] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#14231B]">
                        Verified Export Snapshot (UTC:{' '}
                        {latestGenerated.metricsSnapshot.generatedAtIso})
                      </span>
                      <Badge surface="light" variant="moss">
                        Single-Page A4 PDF Ready
                      </Badge>
                    </div>
                    <div className="mt-2 grid gap-3 sm:grid-cols-4">
                      <div>
                        <span className="text-[#5A5244]">Completed Sessions: </span>
                        <strong>{latestGenerated.metricsSnapshot.completedSessionsCount}</strong>
                      </div>
                      <div>
                        <span className="text-[#5A5244]">Valid Hold Time: </span>
                        <strong>{latestGenerated.metricsSnapshot.totalValidHoldSeconds}s</strong>
                      </div>
                      <div>
                        <span className="text-[#5A5244]">Avg Form Score: </span>
                        <strong>
                          {latestGenerated.metricsSnapshot.averageValidFormScore !== null
                            ? `${latestGenerated.metricsSnapshot.averageValidFormScore}%`
                            : 'N/A'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#5A5244]">Safety Events: </span>
                        <strong>{latestGenerated.metricsSnapshot.safetyEventCount}</strong>
                      </div>
                    </div>
                  </div>
                )}

                <p className="mt-4 flex items-center gap-2 text-xs text-[#5A5244]">
                  <ShieldCheck className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                  Stored privately under user-scoped bucket rules; downloads use short-lived signed
                  or authorized links (never public bucket URLs).
                </p>
              </div>

              {/* Plain-Language Bilingual Explanation Panel */}
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.42)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#14231B]">
                      <Sparkles className="h-5 w-5 text-[#AA8950]" aria-hidden="true" />
                      Plain-Language Practice Explanation ({contentLang === 'ta' ? 'தமிழ்' : 'EN'})
                    </h2>
                    <p className="mt-1 text-xs text-[#5A5244]">{copy.aiDisclaimer}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={explaining}
                      onClick={() => void handleRequestExplanation(contentLang)}
                    >
                      {explaining
                        ? 'Summarizing…'
                        : contentLang === 'ta'
                          ? 'தமிழில் விளக்கம் உருவாக்கு'
                          : 'Generate Plain-Language Summary'}
                    </Button>
                  </div>
                </div>

                {explanationResult && (
                  <div className="mt-4 space-y-3 rounded-lg border border-[#AA8950]/50 bg-[#F2E9D5] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        surface="light"
                        variant={explanationResult.isAiGenerated ? 'gold' : 'stone'}
                      >
                        {explanationResult.isAiGenerated
                          ? STATIC_UI_COPY[explanationResult.language].aiGeneratedLabel
                          : STATIC_UI_COPY[explanationResult.language].templateFallbackLabel}
                      </Badge>

                      <Button
                        variant="outline"
                        surface="light"
                        size="sm"
                        onClick={() => setFlagOpen((prev) => !prev)}
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.flagExplanationLabel}
                      </Button>
                    </div>

                    <p
                      className={`text-sm leading-relaxed text-[#211F1B] ${
                        explanationResult.language === 'ta' ? 'font-tamil' : ''
                      }`}
                    >
                      {explanationResult.explanation}
                    </p>

                    {explanationResult.fallbackReason && (
                      <p className="text-[11px] text-[#5A5244]">
                        Fallback Notice: {explanationResult.fallbackReason}
                      </p>
                    )}

                    {flagSubmitted && (
                      <Alert variant="success" title="Feedback Logged">
                        {copy.flaggedConfirmation}
                      </Alert>
                    )}

                    {flagOpen && (
                      <form
                        onSubmit={(e) => void handleSubmitFlag(e)}
                        className="mt-2 space-y-3 rounded-lg border border-[#AA8950]/50 bg-[#FFFDF8] p-3 text-xs"
                      >
                        <div>
                          <label htmlFor="flag-reason-select" className="mb-1 block font-semibold">
                            Reason for Reporting
                          </label>
                          <select
                            id="flag-reason-select"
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
                            className="w-full rounded border border-[#AA8950]/60 bg-[#FAF6EC] px-2.5 py-1.5"
                          >
                            <option value="unclear_language">Unclear wording / translation</option>
                            <option value="inaccurate_numbers">Number mismatch</option>
                            <option value="unsafe_or_medical_claim">
                              Sounds overly medical or unsafe
                            </option>
                            <option value="other">Other concern</option>
                          </select>
                        </div>
                        <Input
                          surface="light"
                          label="Optional Note"
                          value={flagComment}
                          onChange={(e) => setFlagComment(e.target.value)}
                          placeholder="Tell us what needs improvement"
                        />
                        <Button type="submit" variant="destructive" size="sm">
                          Submit Report
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Saved Private Reports */}
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#14231B]">
                  Saved Private PDF Reports ({reports.length})
                </h2>

                {reports.length === 0 ? (
                  <EmptyState
                    surface="light"
                    title="No Generated PDF Reports Yet"
                    description="Acknowledge the non-diagnostic boundary above and click Generate One-Page PDF Report to create a clinician-ready handoff summary."
                  />
                ) : (
                  <div className="space-y-3">
                    {reports.map((rep) => (
                      <div
                        key={rep.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-4 text-xs text-[#211F1B]"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge surface="light" variant="moss">
                              {rep.periodStart.slice(0, 10)} → {rep.periodEnd.slice(0, 10)}
                            </Badge>
                            <span className="font-semibold">
                              Generated {new Date(rep.generatedAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-[#5A5244]">
                            Private path: <code>{rep.storageObjectPath}</code>
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            surface="light"
                            size="sm"
                            onClick={() =>
                              void handleDownloadExistingReport(
                                rep.id,
                                rep.periodStart,
                                rep.periodEnd
                              )
                            }
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            {copy.downloadPdfBtn}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDeleteReport(rep.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {copy.deleteReportBtn}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}
