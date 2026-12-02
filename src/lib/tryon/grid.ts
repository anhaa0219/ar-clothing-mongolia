export interface Grid {
  positions: Float32Array; // xyz per vertex, image pixels, z = 0
  uvs: Float32Array; // uv per vertex, v up
  indices: Uint32Array; // two triangles per cell
}

/** A (cols+1) × (rows+1) vertex grid over the garment image, row-major. */
export function buildGrid(width: number, height: number, cols = 30, rows = 40): Grid {
  const count = (cols + 1) * (rows + 1);
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const i = r * (cols + 1) + c;
      const x = (c / cols) * width;
      const y = (r / rows) * height;
      positions.set([x, y, 0], i * 3);
      uvs.set([x / width, 1 - y / height], i * 2);
    }
  }
  const indices = new Uint32Array(cols * rows * 6);
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * (cols + 1) + c;
      const below = i + cols + 1;
      indices.set([i, i + 1, below, i + 1, below + 1, below], k);
      k += 6;
    }
  }
  return { positions, uvs, indices };
}
