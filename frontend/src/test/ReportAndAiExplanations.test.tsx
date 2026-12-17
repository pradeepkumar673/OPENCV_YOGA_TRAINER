import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { ReportPage } from '../pages/ReportPage';
import { useAuthStore } from '../store/useAuthStore';

describe('Step 12 ReportPage, Tamil/English AI Explanations & PDF Export', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      status: 'unauthenticated',
      user: null,
      accessToken: null,
      error: null,
      notice: null,
    });
  });

  it('generates, displays, downloads, and deletes one-page PDF reports + bilingual explanations with feedback', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'a@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test',
    });

    const reports: Array<Record<string, unknown>> = [];
    const explainPayloads: Array<Record<string, unknown>> = [];
    let feedbackSubmitted = false;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;

        if (url.endsWith('/api/reports') && method === 'GET') {
          return new Response(JSON.stringify({ data: { reports } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('/api/progress/summary')) {
          return new Response(
            JSON.stringify({
              data: {
                analytics: {
                  range: '30d',
                  timezoneUsed: 'UTC',
                  overview: {
                    completedSessionsCount: 3,
                    totalSessionsCount: 3,
                    activeDaysLast7: 3,
                    weeklyConsistencyPct: 42.9,
                    currentStreakDays: 3,
                    longestStreakDays: 3,
                    averageValidFormScore: 86,
                    formScoreSampleCount: 3,
                    averageTrackingCoveragePct: 90,
                    coverageSampleCount: 3,
                    totalValidHoldSeconds: 740,
                    totalPracticeWallClockSeconds: 880,
                    safetyEventCount: 0,
                    safetyStoppedSessionCount: 0,
                  },
                  painTrend: [],
                  formTrend: [],
                  recentActivity: [],
                  definitions: {
                    weeklyConsistency: '',
                    averageValidFormScore: '',
                    averageTrackingCoverage: '',
                    painTrend: '',
                    formTrendMissingData: '',
                  },
                },
                progressState: null,
                context: null,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.endsWith('/api/reports/wellness-pdf') && method === 'POST') {
          const rep = {
            id: '77000000-0000-4000-8000-000000000001',
            userId: 'u1',
            storageBucket: 'private-wellness-reports',
            storageObjectPath: 'u1/77000000-0000-4000-8000-000000000001.pdf',
            reportType: 'physiotherapist_summary_pdf',
            nonDiagnosticDisclaimerAck: true,
            periodStart: '2026-11-18T00:00:00.000Z',
            periodEnd: '2026-12-17T23:59:59.000Z',
            generatedAt: '2026-12-17T12:00:00.000Z',
            expiresAt: '2026-12-24T12:00:00.000Z',
          };
          reports.push(rep);
          return new Response(
            JSON.stringify({
              data: {
                report: rep,
                metricsSnapshot: {
                  periodStart: '2026-11-18',
                  periodEnd: '2026-12-17',
                  timezone: 'UTC',
                  displayLabel: body.displayLabel ?? null,
                  generatedAtIso: '2026-12-17T12:00:00.000Z',
                  appVersion: '1.0.0',
                  completedSessionsCount: 3,
                  totalSessionsCount: 3,
                  totalValidHoldSeconds: 740,
                  totalWallClockSeconds: 880,
                  weeklyConsistencyPct: 42.9,
                  averageValidFormScore: 86,
                  averageTrackingCoveragePct: 90,
                  safetyStoppedSessionCount: 0,
                  safetyEventCount: 0,
                  painSummary: {
                    totalCheckIns: 2,
                    preCount: 1,
                    postCount: 1,
                    avgPrePain: 4,
                    avgPostPain: 3,
                    minPain: 3,
                    maxPain: 4,
                  },
                  safetyHighlights: [],
                },
                downloadUrl: '/api/reports/77000000-0000-4000-8000-000000000001/download',
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.endsWith('/api/ai/explain') && method === 'POST') {
          explainPayloads.push(body);
          return new Response(
            JSON.stringify({
              data: {
                explanation:
                  body.language === 'ta'
                    ? 'பயிற்சி சுருக்கம்: 3 முழுமையான பயிற்சிகள் (740s).'
                    : 'Summary: 3 completed sessions with 740s valid hold and 86% alignment.',
                language: body.language,
                source: 'template_fallback',
                fallbackReason: 'Gemini key not configured locally.',
                isAiGenerated: false,
                nonDiagnosticNotice: 'Educational wellness summary only.',
                explanationId: '66000000-0000-4000-8000-000000000001',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.endsWith('/api/ai/feedback') && method === 'POST') {
          feedbackSubmitted = true;
          return new Response(JSON.stringify({ data: { flagged: true } }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('/api/reports/') && method === 'DELETE') {
          reports.length = 0;
          return new Response(null, { status: 204 });
        }
        return new Response(JSON.stringify({ data: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <ReportPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /Physiotherapist-Ready Wellness Report/i })
    ).toBeInTheDocument();

    // Generate one-page wellness PDF report
    await user.type(screen.getByLabelText(/Optional Display Label/i), 'Arjun Summary');
    await user.click(screen.getByRole('button', { name: /Generate One-Page PDF Report/i }));

    expect(await screen.findByText(/Single-Page A4 PDF Ready/i)).toBeInTheDocument();
    expect(screen.getByText('740s')).toBeInTheDocument();
    expect(screen.getByText('86%')).toBeInTheDocument();

    // Switch to Tamil explanations & generate Tamil template/AI output
    await user.click(screen.getByRole('button', { name: 'தமிழ்' }));
    await user.click(screen.getByRole('button', { name: /தமிழில் விளக்கம் உருவாக்கு/i }));

    expect(await screen.findByText(/3 முழுமையான பயிற்சிகள்/i)).toBeInTheDocument();
    expect(screen.getByText(/நிலையான வார்ப்புரு விளக்கம்/i)).toBeInTheDocument();

    // Flag explanation via user report control
    await user.click(screen.getByRole('button', { name: /விளக்கத்தைப் புகாரளி/i }));
    await user.click(screen.getByRole('button', { name: /Submit Report/i }));
    await waitFor(() => expect(feedbackSubmitted).toBe(true));

    // Delete generated private report
    await user.click(screen.getByRole('button', { name: /நீக்கு/i }));
    expect(await screen.findByText(/No Generated PDF Reports Yet/i)).toBeInTheDocument();
    expect(explainPayloads[0]?.language).toBe('ta');
  });
});
