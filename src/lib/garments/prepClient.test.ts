import { describe, expect, it, vi } from 'vitest';
import { PrepError, requestPrep } from './prepClient';
import { jpg, prepJson } from './testUtils';

describe('requestPrep', () => {
  it('posts the photo and decodes the PNGs', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ ...prepJson, garmentPng: 'aGk=' }));
    const out = await requestPrep(jpg(10), 'top', { baseUrl: 'http://prep', fetchImpl });
    expect(fetchImpl.mock.calls[0][0]).toBe('http://prep/prep');
    expect(Array.from(out.garmentPng)).toEqual([104, 105]);
    expect(out.points.leftShoulder).toEqual([260, 60]);
  });

  it('throws PrepError on a non-200 answer', async () => {
    await expect(requestPrep(jpg(10), 'top', { baseUrl: 'http://prep',
      fetchImpl: async () => new Response('boom', { status: 500 }) })).rejects.toBeInstanceOf(PrepError);
  });

  it('throws PrepError when the service is down', async () => {
    await expect(requestPrep(jpg(10), 'top', { baseUrl: 'http://prep',
      fetchImpl: async () => { throw new TypeError('fetch failed'); } })).rejects.toBeInstanceOf(PrepError);
  });

  it('throws PrepError on a bad shape', async () => {
    await expect(requestPrep(jpg(10), 'top', { baseUrl: 'http://prep',
      fetchImpl: async () => Response.json({ points: {} }) })).rejects.toBeInstanceOf(PrepError);
  });
});
