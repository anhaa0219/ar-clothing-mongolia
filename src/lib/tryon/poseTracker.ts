import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { MEDIAPIPE_WASM_URL, POSE_MODEL_URL } from './mediapipe';

type RawLandmark = { x: number; y: number; visibility?: number };
type OnPose = (raw: RawLandmark[] | null, tMs: number) => void;

async function createLandmarker(): Promise<PoseLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate },
    runningMode: 'VIDEO' as const,
    numPoses: 1,
  });
  try {
    return await PoseLandmarker.createFromOptions(fileset, options('GPU'));
  } catch (error) {
    console.error('GPU pose tracking unavailable, falling back to CPU', error);
    return PoseLandmarker.createFromOptions(fileset, options('CPU'));
  }
}

/** Runs MediaPipe Pose once per new video frame. Camera frames never leave the browser. */
export async function createPoseTracker(video: HTMLVideoElement, onPose: OnPose): Promise<{ stop(): void }> {
  const landmarker = await createLandmarker();
  const usesVideoFrames = typeof video.requestVideoFrameCallback === 'function';
  let stopped = false;
  let handle = 0;
  let lastVideoTime = -1;
  let hasLoggedError = false;

  function detect(): void {
    if (stopped) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const tMs = performance.now();
      try {
        const result = landmarker.detectForVideo(video, tMs);
        onPose(result.landmarks[0] ?? null, tMs);
      } catch (error) {
        if (!hasLoggedError) console.error('Pose detection failed', error);
        hasLoggedError = true;
      }
    }
    schedule();
  }

  function schedule(): void {
    handle = usesVideoFrames ? video.requestVideoFrameCallback(detect) : requestAnimationFrame(detect);
  }

  schedule();
  return {
    stop() {
      stopped = true;
      if (usesVideoFrames) video.cancelVideoFrameCallback(handle);
      else cancelAnimationFrame(handle);
      landmarker.close();
    },
  };
}
