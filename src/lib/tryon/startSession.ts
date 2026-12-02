import type { TryOnEngine } from './engine';

type SessionSteps = {
  openCamera: () => Promise<MediaStream>;
  attachCamera: (stream: MediaStream) => Promise<void>;
  startEngine: () => Promise<TryOnEngine>;
  onReady: (engine: TryOnEngine) => void;
  onError: (error: unknown) => void;
};

/**
 * Opens the camera, then starts the engine. The returned cancel stops whatever has started,
 * including a camera or engine that finishes starting after cancel (React may unmount mid-start).
 */
export function startTryOnSession(steps: SessionSteps): () => void {
  let cancelled = false;
  let stream: MediaStream | null = null;
  let engine: TryOnEngine | null = null;
  let engineStopped = false;

  function stopAll(): void {
    stream?.getTracks().forEach((track) => track.stop());
    if (engine && !engineStopped) {
      engineStopped = true;
      engine.stop();
    }
  }

  async function start(): Promise<void> {
    try {
      stream = await steps.openCamera();
      if (cancelled) return stopAll();
      await steps.attachCamera(stream);
      if (cancelled) return stopAll();
      engine = await steps.startEngine();
      if (cancelled) return stopAll();
      steps.onReady(engine);
    } catch (error) {
      if (cancelled) return stopAll();
      steps.onError(error);
    }
  }

  void start();
  return () => {
    cancelled = true;
    stopAll();
  };
}
