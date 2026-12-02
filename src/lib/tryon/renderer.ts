import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial,
  OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer,
} from 'three';
import type { Grid } from './grid';

export interface Renderer {
  resize(width: number, height: number): void;
  addGarment(id: string, grid: Grid, imageUrl: string, layer: number, mirrorU?: boolean): Promise<void>;
  updateGarment(id: string, positions: Float32Array, opacity: number): void;
  removeGarment(id: string): void;
  render(): void;
  dispose(): void;
}

type GarmentMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

function disposeMesh(mesh: GarmentMesh): void {
  mesh.geometry.dispose();
  mesh.material.map?.dispose();
  mesh.material.dispose();
}

/** Transparent WebGL layer over the video. 1 unit = 1 video pixel, y down. */
export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 0, 1, -10, 10);
  const loader = new TextureLoader().setCrossOrigin('anonymous');
  const meshes = new Map<string, GarmentMesh>();
  const wanted = new Set<string>();

  function removeGarment(id: string): void {
    wanted.delete(id);
    const mesh = meshes.get(id);
    if (!mesh) return;
    scene.remove(mesh);
    disposeMesh(mesh);
    meshes.delete(id);
  }

  return {
    resize(width, height) {
      renderer.setSize(width, height, false);
      Object.assign(camera, { left: 0, right: width, top: 0, bottom: height });
      camera.updateProjectionMatrix();
    },
    async addGarment(id, grid, imageUrl, layer, mirrorU = false) {
      wanted.add(id);
      const texture = await loader.loadAsync(imageUrl);
      texture.colorSpace = SRGBColorSpace;
      const geometry = new BufferGeometry();
      const position = new BufferAttribute(new Float32Array(grid.positions), 3).setUsage(DynamicDrawUsage);
      const uvs = mirrorU ? grid.uvs.map((value, i) => (i % 2 === 0 ? 1 - value : value)) : grid.uvs;
      geometry.setAttribute('position', position);
      geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
      geometry.setIndex(new BufferAttribute(grid.indices, 1));
      const material = new MeshBasicMaterial({ map: texture, transparent: true, side: DoubleSide, depthTest: false, opacity: 0 });
      const mesh = new Mesh(geometry, material);
      mesh.renderOrder = layer;
      mesh.frustumCulled = false;
      if (!wanted.has(id)) {
        disposeMesh(mesh); // deselected while the texture loaded
        return;
      }
      removeGarment(id);
      wanted.add(id);
      scene.add(mesh);
      meshes.set(id, mesh);
    },
    updateGarment(id, positions, opacity) {
      const mesh = meshes.get(id);
      if (!mesh) return;
      const position = mesh.geometry.getAttribute('position') as BufferAttribute;
      (position.array as Float32Array).set(positions);
      position.needsUpdate = true;
      mesh.material.opacity = opacity;
      mesh.visible = opacity > 0.01;
    },
    removeGarment,
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      for (const id of [...meshes.keys()]) removeGarment(id);
      renderer.dispose();
    },
  };
}
