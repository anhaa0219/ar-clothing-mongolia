import { describe, expect, it, vi } from 'vitest';

const insertFeedback = vi.fn(async () => {});
vi.mock('@/lib/feedback/repo', () => ({ insertFeedback }));

const { POST } = await import('./route');

const post = (body: unknown) =>
  POST(new Request('http://x/api/feedback', { method: 'POST', body: JSON.stringify(body) }));

describe('POST /api/feedback', () => {
  it('rejects an answer without a rating', async () => {
    const res = await post({ lookedReal: 'yes', deviceType: 'desktop', garmentId: null, avgFps: null });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Please pick a rating' });
    expect(insertFeedback).not.toHaveBeenCalled();
  });

  it('saves a valid answer', async () => {
    const res = await post({ rating: 5, lookedReal: 'yes', deviceType: 'desktop', garmentId: null, avgFps: 30 });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true });
    expect(insertFeedback).toHaveBeenCalledWith(expect.objectContaining({ rating: 5, lookedReal: 'yes' }));
  });
});
