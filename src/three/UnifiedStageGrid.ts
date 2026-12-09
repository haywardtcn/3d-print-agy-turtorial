import * as THREE from 'three';

export const STAGE_CONSTANTS = {
  CELL_STEP: 1.1,
  FLOOR_Y: -2.35,
  WALL_Z: -6.6, // Exact multiple: -6 * 1.1
  HALF_COLS: 22, // x from -24.2 to +24.2
  WALL_ROWS: 18, // y from FLOOR_Y to FLOOR_Y + 19.8
  FLOOR_ROWS: 22, // z from WALL_Z to WALL_Z + 24.2
};

export interface UnifiedStageHandle {
  group: THREE.Group;
  setContactShadow: (x: number, z: number, radiusX: number, radiusZ: number, opacity: number) => void;
}

/**
 * Builds a mathematically unified 3D architectural stage grid:
 * - Vertical back-wall grid (z = WALL_Z) and horizontal floor grid (y = FLOOR_Y)
 *   belong to the exact same 3D world coordinate system and share identical CELL_STEP.
 * - Every vertical wall line at x = k * CELL_STEP meets its corresponding floor depth line
 *   at the exact shared seam vertex (x, FLOOR_Y, WALL_Z).
 * - Whisper-subtle (#E7E7E7 - #ECECEC) linework with soft peripheral fade into #FAFAFA.
 */
export function createUnifiedStageGrid(): UnifiedStageHandle {
  const { CELL_STEP, FLOOR_Y, WALL_Z, HALF_COLS, WALL_ROWS, FLOOR_ROWS } = STAGE_CONSTANTS;
  const group = new THREE.Group();
  group.name = 'UnifiedArchitecturalStage';

  const positions: number[] = [];
  const colors: number[] = [];

  const paper = new THREE.Color(0xfafafa);
  const gridMain = new THREE.Color(0xe6e6e6);
  const seamInk = new THREE.Color(0xdcdcdc);

  const maxX = HALF_COLS * CELL_STEP;
  const maxWallY = FLOOR_Y + WALL_ROWS * CELL_STEP;
  const maxFloorZ = WALL_Z + FLOOR_ROWS * CELL_STEP;

  const pushVertex = (x: number, y: number, z: number, isSeam = false) => {
    positions.push(x, y, z);

    // Smooth peripheral fade so grid edges dissolve organically into #FAFAFA paper
    const fx = Math.max(0, 1 - Math.pow(Math.abs(x) / maxX, 2.6));
    const fy = y > FLOOR_Y + 0.01 ? Math.max(0, 1 - Math.pow((y - FLOOR_Y) / (maxWallY - FLOOR_Y), 2.2)) : 1;
    const fz = z > WALL_Z + 0.01 ? Math.max(0, 1 - Math.pow((z - WALL_Z) / (maxFloorZ - WALL_Z), 2.4)) : 1;
    const weight = Math.min(1, fx * fy * fz);

    const baseCol = isSeam ? seamInk : gridMain;
    const c = paper.clone().lerp(baseCol, weight);
    colors.push(c.r, c.g, c.b);
  };

  const addSegmentedLine = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    subdivisions: number,
    isSeam = false
  ) => {
    for (let s = 0; s < subdivisions; s++) {
      const t0 = s / subdivisions;
      const t1 = (s + 1) / subdivisions;
      pushVertex(
        x0 + (x1 - x0) * t0,
        y0 + (y1 - y0) * t0,
        z0 + (z1 - z0) * t0,
        isSeam
      );
      pushVertex(
        x0 + (x1 - x0) * t1,
        y0 + (y1 - y0) * t1,
        z0 + (z1 - z0) * t1,
        isSeam
      );
    }
  };

  // 1. Shared X-coordinate lines:
  //    - Vertical wall lines: (x, FLOOR_Y, WALL_Z) -> (x, maxWallY, WALL_Z)
  //    - Longitudinal floor lines: (x, FLOOR_Y, WALL_Z) -> (x, FLOOR_Y, maxFloorZ)
  //    Meeting point (x, FLOOR_Y, WALL_Z) is 100% identical!
  for (let k = -HALF_COLS; k <= HALF_COLS; k++) {
    const x = k * CELL_STEP;
    addSegmentedLine(x, FLOOR_Y, WALL_Z, x, maxWallY, WALL_Z, 10, false);
    addSegmentedLine(x, FLOOR_Y, WALL_Z, x, FLOOR_Y, maxFloorZ, 12, false);
  }

  // 2. Horizontal wall lines at y = FLOOR_Y + m * CELL_STEP (m = 0 is the exact horizon seam!)
  for (let m = 0; m <= WALL_ROWS; m++) {
    const y = FLOOR_Y + m * CELL_STEP;
    addSegmentedLine(-maxX, y, WALL_Z, maxX, y, WALL_Z, 16, m === 0);
  }

  // 3. Transverse floor lines at z = WALL_Z + n * CELL_STEP (n = 1 .. FLOOR_ROWS)
  for (let n = 1; n <= FLOOR_ROWS; n++) {
    const z = WALL_Z + n * CELL_STEP;
    addSegmentedLine(-maxX, FLOOR_Y, z, maxX, FLOOR_Y, z, 16, false);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const gridLines = new THREE.LineSegments(geometry, material);
  gridLines.renderOrder = -10;
  group.add(gridLines);

  // Soft Grounded Physical Contact Shadow (AO) on the floor plane
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI / 2);

  const shadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0.14 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 d = (vUv - 0.5) * 2.0;
        float dist = length(d);
        float alpha = smoothstep(1.0, 0.08, dist);
        alpha = pow(alpha, 1.85) * uOpacity;
        gl_FragColor = vec4(0.067, 0.067, 0.067, alpha);
      }
    `,
  });

  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(0, FLOOR_Y + 0.004, 0);
  shadowMesh.scale.set(4.5, 1, 3.2);
  shadowMesh.renderOrder = -5;
  group.add(shadowMesh);

  const setContactShadow = (x: number, z: number, radiusX: number, radiusZ: number, opacity: number) => {
    shadowMesh.position.x = x;
    shadowMesh.position.z = z;
    shadowMesh.scale.set(Math.max(0.1, radiusX * 2), 1, Math.max(0.1, radiusZ * 2));
    shadowMat.uniforms.uOpacity.value = opacity;
  };

  return {
    group,
    setContactShadow,
  };
}
