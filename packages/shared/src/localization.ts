import type { DashboardRange } from './analytics.js';

export type SupportedLocale = 'en' | 'ta';

export const STATIC_UI_COPY: Record<
  SupportedLocale,
  {
    reportTitle: string;
    reportSubtitle: string;
    nonDiagnosticBannerTitle: string;
    nonDiagnosticBannerBody: string;
    aiDisclaimer: string;
    templateFallbackLabel: string;
    aiGeneratedLabel: string;
    flagExplanationLabel: string;
    flaggedConfirmation: string;
    generateReportBtn: string;
    regenerateReportBtn: string;
    downloadPdfBtn: string;
    deleteReportBtn: string;
    methodologyHeading: string;
    methodologyBody: string;
    rangeLabels: Record<DashboardRange, string>;
  }
> = {
  en: {
    reportTitle: 'Physiotherapist-Ready Wellness Activity Summary',
    reportSubtitle:
      'Non-diagnostic practice log summary of completed sessions, self-reported pain ratings, and safety stops.',
    nonDiagnosticBannerTitle: 'Non-Diagnostic Wellness Summary',
    nonDiagnosticBannerBody:
      'This summary reports recorded yoga practice activity, self-reported 0–10 comfort ratings, and camera-tracking coverage. It is not a medical diagnosis, physiotherapy evaluation, or treatment plan.',
    aiDisclaimer:
      'Explanations are educational summaries of your approved pose metadata and recorded session metrics. They cannot diagnose conditions, replace clinician advice, or change safety rules.',
    templateFallbackLabel: 'Deterministic Template Explanation (Offline / Guardrail Fallback)',
    aiGeneratedLabel: 'AI-Generated Plain-Language Explanation',
    flagExplanationLabel: 'Report / Flag Explanation',
    flaggedConfirmation: 'Thank you — this explanation has been logged for quality review.',
    generateReportBtn: 'Generate One-Page PDF Report',
    regenerateReportBtn: 'Regenerate',
    downloadPdfBtn: 'Download PDF',
    deleteReportBtn: 'Delete',
    methodologyHeading: 'Methodology & Limitations',
    methodologyBody:
      'Metrics reflect browser-local MediaPipe 33-landmark geometry with explicit 500 ms valid-hold gating, self-reported 0–10 pain check-ins saved upon user confirmation, and conservative progression rule v1.0.0.',
    rangeLabels: {
      '7d': 'Last 7 Days',
      '30d': 'Last 30 Days',
      '90d': 'Last 90 Days',
      all: 'All Recorded History',
    },
  },
  ta: {
    reportTitle: 'பிசியோதெரபி நல செயல்பாட்டு சுருக்க அறிக்கை',
    reportSubtitle:
      'முடிக்கப்பட்ட பயிற்சிகள், சுயமாகப் பதிந்த வலி மதிப்பீடுகள் மற்றும் பாதுகாப்பு நிறுத்தங்களின் சுருக்கம்.',
    nonDiagnosticBannerTitle: 'மருத்துவ நோயறிதல் அல்லாத நல சுருக்கம்',
    nonDiagnosticBannerBody:
      'இந்த அறிக்கை உங்கள் யோகா பயிற்சி நேரம், 0–10 வலி பதிவுகள் மற்றும் கேமரா கண்காணிப்பு அளவை மட்டுமே காட்டுகிறது. இது மருத்துவ நோயறிதலோ சிகிச்சைத் திட்டமோ அல்ல.',
    aiDisclaimer:
      'இந்த விளக்கங்கள் அங்கீகரிக்கப்பட்ட ஆசன தகவல்கள் மற்றும் உங்கள் பயிற்சி எண்களை எளிய மொழியில் விளக்குகின்றன; மருத்துவ ஆலோசனையையோ பாதுகாப்பு விதிகளையோ மாற்றாது.',
    templateFallbackLabel: 'நிலையான வார்ப்புரு விளக்கம் (ஆஃப்லைன் / பாதுகாப்பு மாற்று)',
    aiGeneratedLabel: 'AI உருவாக்கிய எளிய மொழி விளக்கம்',
    flagExplanationLabel: 'விளக்கத்தைப் புகாரளி',
    flaggedConfirmation: 'நன்றி — இந்த விளக்கம் தரப் பரிசீலனைக்காகப் பதிவு செய்யப்பட்டது.',
    generateReportBtn: 'ஒரு பக்க PDF அறிக்கை உருவாக்கு',
    regenerateReportBtn: 'மீண்டும் உருவாக்கு',
    downloadPdfBtn: 'PDF பதிவிறக்கு',
    deleteReportBtn: 'நீக்கு',
    methodologyHeading: 'செயல்முறை மற்றும் வரம்புகள்',
    methodologyBody:
      'உலாவியில் இயங்கும் MediaPipe 33-புள்ளி வடிவியல், 500 ms நிலைத்தன்மை நேரம், பயனர் உறுதிப்படுத்திய 0–10 வலி பதிவுகள் மற்றும் மிதமான முன்னேற்ற விதி v1.0.0 ஆகியவற்றின் அடிப்படையில் கணக்கிடப்பட்டது.',
    rangeLabels: {
      '7d': 'கடந்த 7 நாட்கள்',
      '30d': 'கடந்த 30 நாட்கள்',
      '90d': 'கடந்த 90 நாட்கள்',
      all: 'அனைத்துப் பதிவுகளும்',
    },
  },
};

export interface ApprovedExplanationFacts {
  target: 'pose' | 'session_summary' | 'dashboard_summary';
  titleEn: string;
  titleTa?: string;
  targetMusclesEn?: string[];
  completedSessions?: number;
  totalValidHoldSeconds?: number;
  totalWallClockSeconds?: number;
  averageFormScorePct?: number | null;
  averageCoveragePct?: number | null;
  safetyInterruptions?: number;
  painRatingsSummary?: string;
  ruleSummary?: string;
}

export function buildTemplateExplanation(
  facts: ApprovedExplanationFacts,
  language: SupportedLocale
): string {
  if (facts.target === 'pose') {
    const muscles =
      facts.targetMusclesEn && facts.targetMusclesEn.length > 0
        ? facts.targetMusclesEn.join(', ')
        : 'gentle postural support muscles';
    if (language === 'ta') {
      return `${facts.titleTa ?? facts.titleEn}: இந்த ஆசனம் ${muscles} பகுதிகளில் மென்மையான கவனத்துடன் வசதியான அளவில் செய்ய வடிவமைக்கப்பட்டுள்ளது. வலி, தலைச்சுற்றல் அல்லது மதமதப்பு ஏற்பட்டால் உடனே நிறுத்தவும்.${facts.ruleSummary ? ` விதி குறிப்பு: ${facts.ruleSummary}.` : ''}`;
    }
    return `${facts.titleEn} focuses mindfully on ${muscles} within a comfortable, non-forced range. Pause or switch to a gentler variant whenever stiffness sharpens or breathing feels strained.${facts.ruleSummary ? ` Rule context: ${facts.ruleSummary}.` : ''}`;
  }

  const completed = facts.completedSessions ?? 0;
  const holdSec = facts.totalValidHoldSeconds ?? 0;
  const wallSec = facts.totalWallClockSeconds ?? 0;
  const formText =
    typeof facts.averageFormScorePct === 'number' ? `${facts.averageFormScorePct}%` : 'N/A';
  const covText =
    typeof facts.averageCoveragePct === 'number' ? `${facts.averageCoveragePct}%` : 'N/A';
  const safetyCount = facts.safetyInterruptions ?? 0;

  if (language === 'ta') {
    return `${facts.titleTa ?? facts.titleEn}: பதிவு செய்யப்பட்ட காலத்தில் ${completed} முழுமையான பயிற்சிகள் (${holdSec}s செல்லுபடியாகும் நிலை / ${wallSec}s மொத்த நேரம்), சராசரி சீரமைப்பு ${formText}, கேமரா கண்காணிப்பு ${covText} மற்றும் ${safetyCount} பாதுகாப்பு நிறுத்தங்கள் பதிவாகியுள்ளன.${facts.painRatingsSummary ? ` சுய வலி பதிவு: ${facts.painRatingsSummary}.` : ''} இது நல செயல்பாட்டுத் தகவல் மட்டுமே; மருத்துவ மதிப்பீடு அல்ல.`;
  }

  return `${facts.titleEn}: You recorded ${completed} completed session(s) totaling ${holdSec}s of verified hold time (${wallSec}s wall clock), with average alignment consistency of ${formText}, tracking coverage of ${covText}, and ${safetyCount} safety interruption(s).${facts.painRatingsSummary ? ` Self-reported pain notes: ${facts.painRatingsSummary}.` : ''} This is a non-diagnostic activity summary for personal reflection or discussion with your clinician.`;
}
