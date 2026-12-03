import { afterEach, describe, expect, it, vi } from 'vitest';
import { form, jpg } from '@/lib/garments/testUtils';

vi.mock('@/db', () => ({ db: {} }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => ({}) }));

const { POST } = await import('./route');

const post = (body: FormData) => POST(new Request('http://x/api/garments', { method: 'POST', body }));

describe('POST /api/garments', () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it('is unavailable without a prep service', async () => {
    vi.stubEnv('PREP_SERVICE_URL', '');
    const res = await post(new FormData());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'Хувцас нэмэх нь зөвхөн стендийн компьютер дээр ажиллана' });
  });

  it('rejects a wrong passcode', async () => {
    vi.stubEnv('PREP_SERVICE_URL', 'http://prep');
    vi.stubEnv('UPLOAD_PASSCODE', 'secret');
    const res = await post(form({ image: jpg(10), name: 'Tee', category: 'top', passcode: 'nope' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Нууц код буруу байна' });
  });
});
