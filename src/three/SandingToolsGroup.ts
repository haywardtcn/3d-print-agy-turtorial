import * as THREE from 'three';

export interface SandingToolsHandle {
  group: THREE.Group;
  updateSandingPass: (progress: number, outerCubeExtent: number) => void;
}

/**
 * Boutique Studio Hand-Finishing Tools (NO Human Hands Drawn):
 * 1. Precision Fine-Grit Sanding Block (細目砂紙打磨塊)
 * 2. Precision Bevel Needle File (修邊細目銼刀)
 *
 * COLLISION-FREE GUARANTEE:
 * - Sanding Block's bottom abrasive plane is local y = 0 (all vertices have y >= 0).
 *   It is placed at cubeLocal.y = outerCubeExtent + 0.048, so min(tool.y) > max(cube.y) ALWAYS.
 * - Needle File's inner abrasive face is local x = 0 (all vertices have x >= 0).
 *   It is placed at cubeLocal.x = outerCubeExtent + 0.052, so min(tool.x) > max(cube.x) ALWAYS.
 * Zero 3D mesh penetration or clipping is mathematically guaranteed by strict hyperplane separation.
 */
export function createSandingToolsGroup(): SandingToolsHandle {
  const group = new THREE.Group();
  group.name = 'ArtisanSandingTools';

  const makeOpaquePart = (geo: THREE.BufferGeometry, opacity = 0.94): THREE.Group => {
    const part = new THREE.Group();
    const fill = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: 0xfafafa,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    );
    part.add(fill);

    const edges = new THREE.EdgesGeometry(geo, 18);
    const lines = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({
        color: 0x111111,
        transparent: true,
        opacity,
      })
    );
    part.add(lines);
    return part;
  };

  // --- TOOL 1: Precision Sanding Block (local bottom pad strictly at y = 0, y in [0 .. 0.36]) ---
  const sandingBlock = new THREE.Group();

  // Abrasive fine-grit base strip (y: 0.0 .. 0.045)
  const padGeo = new THREE.BoxGeometry(1.18, 0.045, 0.62);
  padGeo.translate(0, 0.0225, 0);
  sandingBlock.add(makeOpaquePart(padGeo, 0.96));

  // Beveled ergonomic drafting grip block above pad (y: 0.045 .. 0.30)
  const bodyGeo = new THREE.BoxGeometry(1.12, 0.24, 0.56);
  bodyGeo.translate(0, 0.165, 0);
  sandingBlock.add(makeOpaquePart(bodyGeo, 0.92));

  // Top clamp bar holding sandpaper strip taut (y: 0.285 .. 0.345)
  const clampGeo = new THREE.BoxGeometry(0.92, 0.06, 0.42);
  clampGeo.translate(0, 0.315, 0);
  sandingBlock.add(makeOpaquePart(clampGeo, 0.88));

  // Fine diagonal grit hatch lines along front edge of abrasive pad
  const gritPts: THREE.Vector3[] = [];
  for (let i = -5; i <= 5; i++) {
    const gx = i * 0.1;
    gritPts.push(
      new THREE.Vector3(gx - 0.02, 0.005, 0.312),
      new THREE.Vector3(gx + 0.02, 0.042, 0.312)
    );
  }
  sandingBlock.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(gritPts),
      new THREE.LineBasicMaterial({ color: 0x404040 })
    )
  );
  group.add(sandingBlock);

  // --- TOOL 2: Precision Bevel Needle File (local inner abrasive flat strictly at x = 0, x in [0 .. 0.18]) ---
  const needleFile = new THREE.Group();

  // Hardened steel file blade (x: 0.0 .. 0.07, y: -0.78 .. +0.62, z: -0.08 .. +0.08)
  const bladeGeo = new THREE.BoxGeometry(0.07, 1.42, 0.15);
  bladeGeo.translate(0.035, -0.08, 0);
  needleFile.add(makeOpaquePart(bladeGeo, 0.95));

  // Cylindrical knurled architectural handle above blade (x centered at 0.075, radius 0.065 -> min x = 0.01 >= 0!)
  const handleGeo = new THREE.CylinderGeometry(0.062, 0.055, 0.68, 16);
  handleGeo.translate(0.072, 0.98, 0);
  needleFile.add(makeOpaquePart(handleGeo, 0.92));

  // Diagonal cross-cut file teeth lines on outer face (x = 0.072)
  const toothPts: THREE.Vector3[] = [];
  for (let i = -8; i <= 6; i++) {
    const ty = i * 0.085;
    toothPts.push(
      new THREE.Vector3(0.072, ty - 0.03, -0.068),
      new THREE.Vector3(0.072, ty + 0.03, 0.068)
    );
  }
  needleFile.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(toothPts),
      new THREE.LineBasicMaterial({ color: 0x404040 })
    )
  );
  group.add(needleFile);

  const updateSandingPass = (progress: number, outerCubeExtent: number) => {
    // Fade/retract tools cleanly at very start (< 0.06) and end (> 0.92) of Section 3
    const enterT = THREE.MathUtils.smoothstep(progress, 0.02, 0.14);
    const exitT = 1 - THREE.MathUtils.smoothstep(progress, 0.86, 0.98);
    const activeEnvelope = enterT * exitT;

    group.visible = activeEnvelope > 0.005;
    if (!group.visible) return;

    // Retract outward along surface normal when entering/exiting ( NEVER inward! Always >= surfaceOffset! )
    const liftOffset = (1 - activeEnvelope) * 0.85;
    const normalGapTop = 0.048 + liftOffset;
    const normalGapSide = 0.052 + liftOffset;

    // 3 smooth back-and-forth artisan strokes across active progress [0.10 .. 0.88]
    const strokePhase = THREE.MathUtils.clamp((progress - 0.08) / 0.8, 0, 1) * Math.PI * 3.0;

    // Sanding Block glides tangentially across outer top surface (y = outerCubeExtent + normalGapTop)
    const sweepZ = Math.sin(strokePhase) * 0.72;
    const sweepX = Math.cos(strokePhase * 0.5) * 0.36;
    sandingBlock.position.set(sweepX, outerCubeExtent + normalGapTop, sweepZ);

    // Needle File glides tangentially along outer right surface (x = outerCubeExtent + normalGapSide)
    const fileSweepY = -Math.sin(strokePhase + 0.6) * 0.58;
    const fileSweepZ = Math.cos(strokePhase) * 0.44;
    needleFile.position.set(outerCubeExtent + normalGapSide, fileSweepY, fileSweepZ);
  };

  return {
    group,
    updateSandingPass,
  };
}
