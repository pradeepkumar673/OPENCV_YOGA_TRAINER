import type { JointRuleEvaluation } from '@yoga/shared';
import {
  isValidLandmark,
  landmarkVisibilityScore,
  MIN_LANDMARK_VISIBILITY,
} from './framingReadiness';
import { POSE_SKELETON_CONNECTIONS, type LandmarkConnection, type PoseLandmark } from './types';

export interface VideoRenderGeometry {
  videoWidth: number;
  videoHeight: number;
  canvasCssWidth: number;
  canvasCssHeight: number;
  devicePixelRatio: number;
  mirrored: boolean;
  fitMode?: 'cover' | 'contain';
}

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface DrawnViewportRect {
  offsetX: number;
  offsetY: number;
  drawWidth: number;
  drawHeight: number;
}

export function computeVideoViewportRect(
  videoWidth: number,
  videoHeight: number,
  canvasCssWidth: number,
  canvasCssHeight: number,
  fitMode: 'cover' | 'contain' = 'contain'
): DrawnViewportRect {
  const safeCanvasW = Math.max(1, canvasCssWidth);
  const safeCanvasH = Math.max(1, canvasCssHeight);
  if (videoWidth <= 0 || videoHeight <= 0) {
    return { offsetX: 0, offsetY: 0, drawWidth: safeCanvasW, drawHeight: safeCanvasH };
  }

  const scaleX = safeCanvasW / videoWidth;
  const scaleY = safeCanvasH / videoHeight;
  const scale = fitMode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);

  const drawWidth = videoWidth * scale;
  const drawHeight = videoHeight * scale;
  const offsetX = (safeCanvasW - drawWidth) / 2;
  const offsetY = (safeCanvasH - drawHeight) / 2;

  return { offsetX, offsetY, drawWidth, drawHeight };
}

export function transformNormalizedLandmarkToCanvas(
  landmark: PoseLandmark,
  geometry: VideoRenderGeometry
): CanvasPoint | null {
  if (!isValidLandmark(landmark)) return null;

  const dpr = Math.max(
    1,
    Number.isFinite(geometry.devicePixelRatio) ? geometry.devicePixelRatio : 1
  );
  const rect = computeVideoViewportRect(
    geometry.videoWidth,
    geometry.videoHeight,
    geometry.canvasCssWidth,
    geometry.canvasCssHeight,
    geometry.fitMode ?? 'contain'
  );

  const normalizedX = geometry.mirrored ? 1 - landmark.x : landmark.x;
  const cssX = rect.offsetX + normalizedX * rect.drawWidth;
  const cssY = rect.offsetY + landmark.y * rect.drawHeight;

  return {
    x: cssX * dpr,
    y: cssY * dpr,
  };
}

function edgeColorForStatus(status: JointRuleEvaluation['status'] | undefined): string {
  if (status === 'green') return 'rgba(143, 180, 116, 0.96)'; // Moss Sage Green
  if (status === 'amber') return 'rgba(229, 201, 143, 0.96)'; // Amber Gold
  if (status === 'red') return 'rgba(224, 109, 83, 0.98)'; // Vermilion Red (rule breach only)
  if (status === 'unavailable') return 'rgba(148, 163, 184, 0.6)'; // Neutral muted slate (never red!)
  return 'rgba(229, 201, 143, 0.55)';
}

function buildSegmentColorMap(
  evaluations: readonly JointRuleEvaluation[]
): Map<string, JointRuleEvaluation['status']> {
  const map = new Map<string, JointRuleEvaluation['status']>();
  const rank: Record<JointRuleEvaluation['status'], number> = {
    unavailable: 0,
    green: 1,
    amber: 2,
    red: 3,
  };

  const assignEdge = (u: number, v: number, status: JointRuleEvaluation['status']) => {
    const key = u < v ? `${u}:${v}` : `${v}:${u}`;
    const existing = map.get(key);
    if (!existing || rank[status] > rank[existing]) {
      map.set(key, status);
    }
  };

  for (const ev of evaluations) {
    if (!ev.landmarkIndices) continue;
    const [a, b, c] = ev.landmarkIndices;
    assignEdge(a, b, ev.status);
    assignEdge(b, c, ev.status);
  }
  return map;
}

export function drawPoseSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: readonly PoseLandmark[],
  geometry: VideoRenderGeometry,
  connections: readonly LandmarkConnection[] = POSE_SKELETON_CONNECTIONS,
  evaluations: readonly JointRuleEvaluation[] = []
): { drawnJoints: number; drawnSegments: number } {
  const dpr = Math.max(
    1,
    Number.isFinite(geometry.devicePixelRatio) ? geometry.devicePixelRatio : 1
  );
  const backingWidth = Math.max(1, Math.round(geometry.canvasCssWidth * dpr));
  const backingHeight = Math.max(1, Math.round(geometry.canvasCssHeight * dpr));

  ctx.clearRect(0, 0, backingWidth, backingHeight);

  if (landmarks.length === 0) {
    return { drawnJoints: 0, drawnSegments: 0 };
  }

  let drawnSegments = 0;
  let drawnJoints = 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const edgeColors = buildSegmentColorMap(evaluations);

  // Draw bone connections
  for (const conn of connections) {
    const fromLm = landmarks[conn.start];
    const toLm = landmarks[conn.end];
    if (
      landmarkVisibilityScore(fromLm) < MIN_LANDMARK_VISIBILITY ||
      landmarkVisibilityScore(toLm) < MIN_LANDMARK_VISIBILITY
    ) {
      continue;
    }

    const fromPt = transformNormalizedLandmarkToCanvas(fromLm!, geometry);
    const toPt = transformNormalizedLandmarkToCanvas(toLm!, geometry);
    if (!fromPt || !toPt) continue;

    const edgeKey =
      conn.start < conn.end ? `${conn.start}:${conn.end}` : `${conn.end}:${conn.start}`;
    const edgeStatus = edgeColors.get(edgeKey);

    ctx.beginPath();
    ctx.strokeStyle = edgeColorForStatus(edgeStatus);
    ctx.lineWidth = (edgeStatus ? 4 : 2.5) * dpr;
    ctx.moveTo(fromPt.x, fromPt.y);
    ctx.lineTo(toPt.x, toPt.y);
    ctx.stroke();
    drawnSegments += 1;
  }

  // Draw all 33 landmark nodes
  for (const lm of landmarks) {
    const score = landmarkVisibilityScore(lm);
    if (score < 0.2) continue;

    const pt = transformNormalizedLandmarkToCanvas(lm, geometry);
    if (!pt) continue;

    const highVis = score >= MIN_LANDMARK_VISIBILITY;
    ctx.beginPath();
    ctx.fillStyle = highVis ? '#8FB474' : 'rgba(233, 166, 183, 0.55)';
    ctx.strokeStyle = '#14231B';
    ctx.lineWidth = 1.5 * dpr;
    ctx.arc(pt.x, pt.y, (highVis ? 4.5 : 3) * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawnJoints += 1;
  }

  ctx.restore();
  return { drawnJoints, drawnSegments };
}
