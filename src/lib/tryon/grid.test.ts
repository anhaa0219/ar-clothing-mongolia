import { describe, expect, it } from 'vitest';
import { buildGrid } from './grid';

describe('buildGrid', () => {
  it('builds a row-major grid with two triangles per cell', () => {
    const g = buildGrid(100, 200, 2, 4);
    expect(g.positions.length / 3).toBe(15);
    expect(g.indices.length).toBe(48);
    expect([...g.uvs.slice(0, 2)]).toEqual([0, 1]);
    expect([...g.positions.slice(3, 6)]).toEqual([50, 0, 0]);
    expect([...g.uvs.slice(-2)]).toEqual([1, 0]);
  });
});
