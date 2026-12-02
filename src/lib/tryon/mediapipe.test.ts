import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MEDIAPIPE_VERSION, MEDIAPIPE_WASM_URL, POSE_MODEL_URL } from './mediapipe';

describe('mediapipe assets', () => {
  it('pins the WASM URL to the installed package version', () => {
    const installed = JSON.parse(readFileSync('node_modules/@mediapipe/tasks-vision/package.json', 'utf8')).version;
    const declared = JSON.parse(readFileSync('package.json', 'utf8')).dependencies['@mediapipe/tasks-vision'];
    expect(MEDIAPIPE_VERSION).toBe(installed);
    expect(declared).toBe(installed); // pinned exactly, so the WASM URL always matches the JS package
    expect(MEDIAPIPE_WASM_URL).toContain(`@${installed}/wasm`);
    expect(POSE_MODEL_URL).toContain('pose_landmarker_lite');
  });
});
