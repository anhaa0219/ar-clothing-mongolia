import { describe, expect, it, vi } from 'vitest';
import type { TryOnEngine } from './engine';
import { startTryOnSession } from './startSession';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function fakes() {
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const engine: TryOnEngine = { setOutfit: vi.fn(async () => {}), stop: vi.fn() };
  const steps = {
    openCamera: vi.fn(async () => stream),
    attachCamera: vi.fn(async () => {}),
    startEngine: vi.fn(async () => engine),
    onReady: vi.fn(),
    onError: vi.fn(),
  };
  return { track, stream, engine, steps };
}

describe('startTryOnSession', () => {
  it('stops a camera that opens after cancel', async () => {
    const { track, stream, steps } = fakes();
    const camera = deferred<MediaStream>();
    steps.openCamera.mockReturnValue(camera.promise);
    const cancel = startTryOnSession(steps);
    cancel();
    camera.resolve(stream);
    await flush();
    expect(track.stop).toHaveBeenCalled();
    expect(steps.startEngine).not.toHaveBeenCalled();
  });

  it('stops an engine that starts after cancel', async () => {
    const { engine, steps } = fakes();
    const started = deferred<TryOnEngine>();
    steps.startEngine.mockReturnValue(started.promise);
    const cancel = startTryOnSession(steps);
    await flush();
    cancel();
    started.resolve(engine);
    await flush();
    expect(engine.stop).toHaveBeenCalledTimes(1);
    expect(steps.onReady).not.toHaveBeenCalled();
  });

  it('hands over a ready engine and stops everything on cancel', async () => {
    const { track, engine, steps } = fakes();
    const cancel = startTryOnSession(steps);
    await flush();
    expect(steps.onReady).toHaveBeenCalledWith(engine);
    cancel();
    expect(track.stop).toHaveBeenCalled();
    expect(engine.stop).toHaveBeenCalledTimes(1);
  });

  it('reports a failed start', async () => {
    const { steps } = fakes();
    steps.openCamera.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    startTryOnSession(steps);
    await flush();
    expect(steps.onError).toHaveBeenCalled();
  });
});
