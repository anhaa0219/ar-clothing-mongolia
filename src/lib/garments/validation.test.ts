import { describe, expect, it } from 'vitest';
import { form, gif, jpg, prepJson } from './testUtils';
import { parseUploadForm, prepResultSchema } from './validation';

const valid = { image: jpg(10), name: 'Tee', category: 'top', passcode: 'secret' };

describe('parseUploadForm', () => {
  it('rejects a wrong passcode', () => {
    expect(parseUploadForm(form({ ...valid, passcode: 'x' }), 'secret'))
      .toEqual({ ok: false, status: 401, error: 'Нууц код буруу байна' });
  });

  it('rejects every passcode when none is configured', () => {
    expect(parseUploadForm(form({ ...valid, passcode: '' }), '')).toMatchObject({ ok: false, status: 401 });
  });

  it('rejects photos over 10 MB', () => {
    expect(parseUploadForm(form({ ...valid, image: jpg(10 * 1024 * 1024 + 1) }), 'secret'))
      .toMatchObject({ ok: false, status: 400, error: 'Зураг 10 MB-аас бага байх ёстой' });
  });

  it('rejects other image types', () => {
    expect(parseUploadForm(form({ ...valid, image: gif(10) }), 'secret'))
      .toMatchObject({ status: 400, error: 'JPG, PNG эсвэл WebP зураг ашиглана уу' });
  });

  it('rejects unknown categories', () => {
    expect(parseUploadForm(form({ ...valid, category: 'hat' }), 'secret')).toMatchObject({ ok: false, status: 400 });
  });

  it('trims the name', () => {
    expect(parseUploadForm(form({ ...valid, name: '  Tee ' }), 'secret')).toMatchObject({ ok: true, data: { name: 'Tee' } });
  });
});

describe('prepResultSchema', () => {
  it('requires every required point of the category', () => {
    expect(prepResultSchema('top').safeParse({ ...prepJson, points: { leftShoulder: [1, 2] } }).success).toBe(false);
    expect(prepResultSchema('top').safeParse(prepJson).success).toBe(true);
  });
});
