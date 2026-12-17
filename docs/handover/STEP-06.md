# Step 06 Handover — Browser Camera, MediaPipe Pose Landmarker & Live Skeleton

## Completed Deliverables

- **MediaPipe Tasks Vision Integration & Asset Sync**:
  - Pinned `@mediapipe/tasks-vision@1.4.0` (Apache-2.0) in `frontend/package.json` using `Pose Landmarker Lite (float16/1)` (`runningMode: 'VIDEO'`).
  - Added [sync-mediapipe-wasm.mjs](file:///e:/projects/OPENCV_YOGA_TRAINER/scripts/sync-mediapipe-wasm.mjs) to sync official MediaPipe WASM files locally to `frontend/public/mediapipe/wasm/` (gitignored cleanly in [.gitignore](file:///e:/projects/OPENCV_YOGA_TRAINER/.gitignore)) before `dev` and `build`, with CDN fallback in [poseLandmarker.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/vision/poseLandmarker.ts).
- **Local Vision Engine & Renderer (`frontend/src/vision/`)**:
  - [types.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/vision/types.ts): 33-point BlazePose topology (`POSE_LANDMARK_INDEX`, `POSE_SKELETON_CONNECTIONS`), model provenance metadata, and camera/framing types.
  - [framingReadiness.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/vision/framingReadiness.ts): Evaluates all 33 landmarks and visibility/presence scores (`no_person`, `low_visibility`, `partial_body`, `ready`), guarding against invalid/NaN values and never presenting visibility as a medical clearance guarantee.
  - [skeletonRenderer.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/vision/skeletonRenderer.ts): Aspect-ratio-preserving coordinate transforms (`computeVideoViewportRect`, `transformNormalizedLandmarkToCanvas`) accounting for mirrored front/user camera, container resize, and `devicePixelRatio`.
  - [landmarkFixtures.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/vision/landmarkFixtures.ts): Deterministic non-identifiable 33-landmark synthetic sequences for camera-free automated testing and browser verification.
- **Camera Lifecycle Hook & Session UI (`@yoga/web`)**:
  - [useCameraPoseStream.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/hooks/useCameraPoseStream.ts): Handles `getUserMedia`, `enumerateDevices`, front/back camera switching, mirroring, explicit error classification (`permission_denied`, `no_camera`, `device_busy`, `unsupported`), single `requestAnimationFrame` loop control, track cleanup on stop/unmount, and synthetic fixture replay.
  - [CameraPoseStage.tsx](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/components/session/CameraPoseStage.tsx) & [SessionPage.tsx](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/pages/SessionPage.tsx): Wired to `/session` in [App.tsx](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/App.tsx) with 6-point camera framing checklist and local-only privacy disclosure.
- **Tests & Docs**:
  - Added [CameraAndVision.test.tsx](file:///e:/projects/OPENCV_YOGA_TRAINER/frontend/src/test/CameraAndVision.test.tsx) and [camera-and-vision.spec.ts](file:///e:/projects/OPENCV_YOGA_TRAINER/e2e/camera-and-vision.spec.ts).
  - Updated [ARCHITECTURE.md](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/ARCHITECTURE.md), [PRIVACY.md](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/PRIVACY.md), and [ROADMAP.md](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/ROADMAP.md).

## Manual Verification Note

- Live physical webcam hardware + live MediaPipe model download over HTTPS/localhost remains manually verifiable on a physical laptop/phone camera; automated unit and Chromium Playwright tests verify permission/error states, coordinate transforms, 33-landmark consumption, track cleanup, and synthetic replay without physical hardware.
