import {
  MEDIAPIPE_LANDMARK_COUNT,
  POSE_LANDMARK_INDEX,
  type FramingReadiness,
  type PoseLandmark,
} from './types';

export const MIN_LANDMARK_VISIBILITY = 0.55;

export function isValidLandmark(lm: PoseLandmark | undefined): lm is PoseLandmark {
  if (!lm) return false;
  return (
    Number.isFinite(lm.x) &&
    Number.isFinite(lm.y) &&
    Number.isFinite(lm.z) &&
    lm.x >= -0.25 &&
    lm.x <= 1.25 &&
    lm.y >= -0.25 &&
    lm.y <= 1.25
  );
}

export function landmarkVisibilityScore(lm: PoseLandmark | undefined): number {
  if (!isValidLandmark(lm)) return 0;
  const vis =
    typeof lm.visibility === 'number' && Number.isFinite(lm.visibility) ? lm.visibility : 0.85;
  const pres = typeof lm.presence === 'number' && Number.isFinite(lm.presence) ? lm.presence : vis;
  return Math.max(0, Math.min(1, Math.min(vis, pres)));
}

export function evaluateFramingReadiness(
  landmarks: readonly PoseLandmark[] | null | undefined
): FramingReadiness {
  if (!landmarks || landmarks.length === 0) {
    return {
      status: 'no_person',
      totalLandmarks: 0,
      validLandmarksCount: 0,
      visibleLandmarksCount: 0,
      averageVisibility: 0,
      fullBodyVisible: false,
      headlineEn: 'No person detected in frame',
      headlineTa: 'கேமரா சட்டத்தில் நபர் கண்டறியப்படவில்லை',
      guidanceEn: 'Step 2–3 metres back so your entire body fits cleanly inside the camera frame.',
      guidanceTa: 'உங்கள் முழு உடலும் தெரியுமாறு கேமராவிலிருந்து 2–3 மீட்டர் பின்னால் நிற்கவும்.',
      missingRegions: ['head', 'shoulders', 'hips', 'knees', 'ankles'],
    };
  }

  const slice = landmarks.slice(0, MEDIAPIPE_LANDMARK_COUNT);
  let validLandmarksCount = 0;
  let visibleLandmarksCount = 0;
  let visibilitySum = 0;

  for (const lm of slice) {
    if (isValidLandmark(lm)) {
      validLandmarksCount += 1;
      const score = landmarkVisibilityScore(lm);
      visibilitySum += score;
      if (score >= MIN_LANDMARK_VISIBILITY) {
        visibleLandmarksCount += 1;
      }
    }
  }

  const averageVisibility = validLandmarksCount > 0 ? visibilitySum / validLandmarksCount : 0;

  const isVisibleAt = (index: number) =>
    landmarkVisibilityScore(slice[index]) >= MIN_LANDMARK_VISIBILITY;

  const headVisible = isVisibleAt(POSE_LANDMARK_INDEX.nose);
  const shouldersVisible =
    isVisibleAt(POSE_LANDMARK_INDEX.leftShoulder) && isVisibleAt(POSE_LANDMARK_INDEX.rightShoulder);
  const hipsVisible =
    isVisibleAt(POSE_LANDMARK_INDEX.leftHip) && isVisibleAt(POSE_LANDMARK_INDEX.rightHip);
  const kneesVisible =
    isVisibleAt(POSE_LANDMARK_INDEX.leftKnee) || isVisibleAt(POSE_LANDMARK_INDEX.rightKnee);
  const anklesVisible =
    isVisibleAt(POSE_LANDMARK_INDEX.leftAnkle) || isVisibleAt(POSE_LANDMARK_INDEX.rightAnkle);

  const missingRegions: string[] = [];
  if (!headVisible) missingRegions.push('head');
  if (!shouldersVisible) missingRegions.push('shoulders');
  if (!hipsVisible) missingRegions.push('hips');
  if (!kneesVisible) missingRegions.push('knees');
  if (!anklesVisible) missingRegions.push('ankles');

  if (validLandmarksCount < 10 || visibleLandmarksCount < 6) {
    return {
      status: 'low_visibility',
      totalLandmarks: slice.length,
      validLandmarksCount,
      visibleLandmarksCount,
      averageVisibility,
      fullBodyVisible: false,
      headlineEn: 'Low landmark visibility',
      headlineTa: 'அடையாளப் புள்ளிகள் தெளிவாகத் தெரியவில்லை',
      guidanceEn:
        'Increase room lighting, avoid bright backlighting, and ensure a plain background.',
      guidanceTa: 'அறையில் வெளிச்சத்தை அதிகரிக்கவும்; பின்னணி தெளிவாக இருப்பதை உறுதிப்படுத்தவும்.',
      missingRegions,
    };
  }

  const fullBodyVisible = missingRegions.length === 0;
  if (!fullBodyVisible) {
    return {
      status: 'partial_body',
      totalLandmarks: slice.length,
      validLandmarksCount,
      visibleLandmarksCount,
      averageVisibility,
      fullBodyVisible: false,
      headlineEn: 'Full body not yet framed',
      headlineTa: 'முழு உடலும் இன்னும் சட்டத்தில் தெரியவில்லை',
      guidanceEn: `Adjust camera tilt or step back so ${missingRegions.join(', ')} remain visible.`,
      guidanceTa: `${missingRegions.join(', ')} தெளிவாகத் தெரியுமாறு கேமராவைச் சரிசெய்யவும்.`,
      missingRegions,
    };
  }

  return {
    status: 'ready',
    totalLandmarks: slice.length,
    validLandmarksCount,
    visibleLandmarksCount,
    averageVisibility,
    fullBodyVisible: true,
    headlineEn: 'Framing ready (visibility check passed)',
    headlineTa: 'சட்டம் தயார் (பார்வை தெளிவாக உள்ளது)',
    guidanceEn:
      'All key landmarks are visible. Move slowly and stop immediately if you feel pain or dizziness.',
    guidanceTa: 'அனைத்து முக்கிய புள்ளிகளும் தெரிகின்றன. வலி அல்லது தலைச்சுற்றல் ஏற்பட்டால் உடனே நிறுத்தவும்.',
    missingRegions: [],
  };
}
