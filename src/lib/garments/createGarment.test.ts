import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGarment, type CreateGarmentDeps } from './createGarment';
import { PrepError, type PrepResult } from './prepClient';
import { jpg } from './testUtils';

const prepResult: PrepResult = {
  garmentPng: new Uint8Array([1]),
  partsPng: new Uint8Array([2]),
  width: 400,
  height: 300,
  points: { leftShoulder: [260, 60], rightShoulder: [140, 60], leftHip: [250, 290], rightHip: [150, 290] },
};
const input = { image: jpg(10), name: 'Tee', category: 'top' as const };

function fakeDeps() {
  return {
    requestPrep: vi.fn<CreateGarmentDeps['requestPrep']>(async () => prepResult),
    upload: vi.fn<CreateGarmentDeps['upload']>(async (path) => `https://cdn/${path}`),
    insertProcessing: vi.fn<CreateGarmentDeps['insertProcessing']>(async () => 'g1'),
    markReady: vi.fn<CreateGarmentDeps['markReady']>(async (id, data) =>
      ({ id, name: 'Tee', category: 'top', layer: 2, ...data })),
    markFailed: vi.fn<CreateGarmentDeps['markFailed']>(async () => {}),
  };
}

describe('createGarment', () => {
  beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });

  it('stores the files and marks the garment ready', async () => {
    const d = fakeDeps();
    const result = await createGarment(input, d);
    expect(d.insertProcessing).toHaveBeenCalledWith({ name: 'Tee', category: 'top', layer: 2 });
    expect(d.upload.mock.calls.map((c) => c[0])).toEqual(['g1/original.jpg', 'g1/garment.png', 'g1/parts.png']);
    expect(d.markReady).toHaveBeenCalledWith('g1', expect.objectContaining({ imageUrl: 'https://cdn/g1/garment.png' }));
    expect(result).toMatchObject({ ok: true, garment: { id: 'g1' } });
  });

  it('marks the garment failed when prep fails', async () => { // Review Focus 5
    const d = fakeDeps();
    d.requestPrep.mockRejectedValue(new PrepError('timeout'));
    expect(await createGarment(input, d)).toEqual({ ok: false, error: 'Энгийн дэвсгэр дээр илүү тод зураг авна уу' });
    expect(d.markFailed).toHaveBeenCalledWith('g1');
  });
});
