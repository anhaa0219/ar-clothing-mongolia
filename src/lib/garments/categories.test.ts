import { describe, expect, it } from 'vitest';
import { CATEGORY_TEMPLATES, LANDMARK_INDEX, REGION, REGION_BONES } from './categories';

describe('garment contract', () => {
  it('maps points to MediaPipe landmark indices', () => {
    expect(LANDMARK_INDEX.leftShoulder).toBe(11);
    expect(LANDMARK_INDEX.rightHip).toBe(24);
    expect(LANDMARK_INDEX.leftToe).toBe(31);
  });

  it('bones only use points the template declares', () => {
    for (const t of Object.values(CATEGORY_TEMPLATES)) {
      const known = new Set([...t.required, ...t.optional]);
      for (const bone of t.bones) for (const p of bone.points) expect(known.has(p)).toBe(true);
    }
  });

  it('has the contract values', () => {
    expect(CATEGORY_TEMPLATES.top.required).toEqual(['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip']);
    expect(CATEGORY_TEMPLATES.bottom.layer).toBe(1);
    expect(CATEGORY_TEMPLATES.shoes.widthPair).toBeNull();
    expect(CATEGORY_TEMPLATES.dress.bones.find((b) => b.name === 'skirt')?.points)
      .toEqual(['leftHip', 'rightHip', 'rightKnee', 'leftKnee']);
    expect(REGION_BONES[REGION.leftSleeve]).toEqual(['torso', 'leftUpperArm', 'leftForearm']);
  });
});
