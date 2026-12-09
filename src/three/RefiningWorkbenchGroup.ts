import * as THREE from 'three';

export interface RefiningWorkbenchHandle {
  group: THREE.Group;
  update: (s3Progress: number, layerRoughness: number) => void;
}

/**
 * Section 3 (Refining) Boutique Close-Up Spotlight:
 * Showcases 2 representative 3D-printed Rubik's Cube components at tactile close-up scale
 * resting solidly on an architectural drafting workbench mat:
 *   - Part A: Hero 3D-printed Corner Cubie (with internal locking stalk & recessed tile wells)
 *   - Part B: Companion 3D-printed Edge Cubie (with internal torpedo tab & recessed tile wells)
 *
 * Refined by proportionally scaled artisan hand-finishing tools (NO human hands):
 *   - Tool 1: Fine-Grit Precision Sanding Block gliding tangentially over Part A's top face (y >= 1.192 > 1.160)
 *   - Tool 2: Fine Bevel Needle File gliding tangentially along Part B's outer right face (x >= 1.515 > 1.480, y >= 0.04 > 0)
 * Strict hyperplane separation guarantees 100% ZERO 3D mesh penetration at every angle and frame.
 */
export function createRefiningWorkbenchGroup(): RefiningWorkbenchHandle {
  const root = new THREE.Group();
  root.name = 'RefiningWorkbenchSpotlight';

  const stage = new THREE.Group();
  root.add(stage);

  const uLayerRoughness = { value: 1.0 };

  // Monochrome 3D-printed polymer shader with horizontal layer ridges that polish smooth across Section 3
  const partBodyMat = new THREE.ShaderMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    uniforms: {
      uLayerRoughness,
    },
    vertexShader: /* glsl */ `
      varying float vLocalY;
      varying vec3 vNormalView;
      void main() {
        // Model position inside 'stage' gives exact height above workbench mat
        vLocalY = position.y;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLayerRoughness;
      varying float vLocalY;
      varying vec3 vNormalView;

      void main() {
        float light = clamp(dot(vNormalView, normalize(vec3(0.35, 0.78, 0.82))), 0.0, 1.0);
        vec3 col = mix(vec3(0.895), vec3(0.985), light);

        // Prominent raw 3D-printed horizontal layer ridges (18.4 µm) -> polished satin matte (0.6 µm)
        float primaryRidge = sin(vLocalY * 135.0) * 0.5 + 0.5;
        float microStep = sin(vLocalY * 270.0) * 0.5 + 0.5;
        float textureAmt = ((1.0 - primaryRidge) * 0.095 + (1.0 - microStep) * 0.025) * uLayerRoughness;
        col -= textureAmt;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const darkEdgeMat = new THREE.LineBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.94,
  });

  const subtleGraphiteLineMat = new THREE.LineBasicMaterial({
    color: 0x8c8c8c,
    transparent: true,
    opacity: 0.82,
  });

  const faintTickMat = new THREE.LineBasicMaterial({
    color: 0xbcbcbc,
    transparent: true,
    opacity: 0.75,
  });

  const makeSolidWirePart = (
    geo: THREE.BufferGeometry,
    usePrintedShader: boolean,
    lineMat: THREE.LineBasicMaterial
  ): THREE.Group => {
    const g = new THREE.Group();
    const mat = usePrintedShader
      ? partBodyMat
      : new THREE.MeshBasicMaterial({
          color: 0xfafafa,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        });
    g.add(new THREE.Mesh(geo, mat));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 18), lineMat));
    return g;
  };

  // --- 1. ARCHITECTURAL WORKBENCH FINISHING MAT (y in [-0.07 .. 0.0]) ---
  const matGeo = new THREE.BoxGeometry(3.75, 0.07, 2.45);
  matGeo.translate(0.18, -0.035, -0.02);
  stage.add(makeSolidWirePart(matGeo, false, subtleGraphiteLineMat));

  // Precision millimeter scale ticks & part-holding jig lines on workbench surface (y = 0.002)
  const matTicks: THREE.Vector3[] = [];
  // Inner border frame
  const bx0 = -1.56;
  const bx1 = 1.92;
  const bz0 = -1.12;
  const bz1 = 1.08;
  matTicks.push(
    new THREE.Vector3(bx0, 0.002, bz0),
    new THREE.Vector3(bx1, 0.002, bz0),
    new THREE.Vector3(bx1, 0.002, bz0),
    new THREE.Vector3(bx1, 0.002, bz1),
    new THREE.Vector3(bx1, 0.002, bz1),
    new THREE.Vector3(bx0, 0.002, bz1),
    new THREE.Vector3(bx0, 0.002, bz1),
    new THREE.Vector3(bx0, 0.002, bz0)
  );
  // Front ruler ticks
  for (let i = -14; i <= 17; i++) {
    const tx = i * 0.1;
    const tickLen = i % 5 === 0 ? 0.11 : 0.055;
    matTicks.push(
      new THREE.Vector3(tx, 0.002, bz1),
      new THREE.Vector3(tx, 0.002, bz1 - tickLen)
    );
  }
  stage.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(matTicks), faintTickMat));

  // Helper to add recessed exterior face inlay detail strictly flush within cubie outer bounds
  const addRecessedInlayLines = (
    parent: THREE.Group,
    halfS: number,
    faces: ('up' | 'front' | 'left' | 'right')[]
  ) => {
    const pts: THREE.Vector3[] = [];
    const r = halfS * 0.78;
    const eps = 0.002;

    for (const f of faces) {
      if (f === 'up') {
        const y = halfS * 2 - eps;
        pts.push(
          new THREE.Vector3(-r, y, -r),
          new THREE.Vector3(r, y, -r),
          new THREE.Vector3(r, y, -r),
          new THREE.Vector3(r, y, r),
          new THREE.Vector3(r, y, r),
          new THREE.Vector3(-r, y, r),
          new THREE.Vector3(-r, y, r),
          new THREE.Vector3(-r, y, -r)
        );
      } else if (f === 'front') {
        const z = halfS + eps;
        pts.push(
          new THREE.Vector3(-r, halfS - r, z),
          new THREE.Vector3(r, halfS - r, z),
          new THREE.Vector3(r, halfS - r, z),
          new THREE.Vector3(r, halfS + r, z),
          new THREE.Vector3(r, halfS + r, z),
          new THREE.Vector3(-r, halfS + r, z),
          new THREE.Vector3(-r, halfS + r, z),
          new THREE.Vector3(-r, halfS - r, z)
        );
      } else if (f === 'left') {
        const x = -halfS - eps;
        pts.push(
          new THREE.Vector3(x, halfS - r, -r),
          new THREE.Vector3(x, halfS - r, r),
          new THREE.Vector3(x, halfS - r, r),
          new THREE.Vector3(x, halfS + r, r),
          new THREE.Vector3(x, halfS + r, r),
          new THREE.Vector3(x, halfS + r, -r),
          new THREE.Vector3(x, halfS + r, -r),
          new THREE.Vector3(x, halfS - r, -r)
        );
      } else if (f === 'right') {
        const x = halfS + eps;
        pts.push(
          new THREE.Vector3(x, halfS - r, -r),
          new THREE.Vector3(x, halfS - r, r),
          new THREE.Vector3(x, halfS - r, r),
          new THREE.Vector3(x, halfS + r, r),
          new THREE.Vector3(x, halfS + r, r),
          new THREE.Vector3(x, halfS + r, -r),
          new THREE.Vector3(x, halfS + r, -r),
          new THREE.Vector3(x, halfS - r, -r)
        );
      }
    }

    parent.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.75 })
      )
    );
  };

  // --- 2. PART A: HERO 3D-PRINTED CORNER CUBIE (y in [0.0 .. 1.160], center x = -0.54, z = +0.10) ---
  const cornerSize = 1.16;
  const cornerHalf = cornerSize * 0.5; // 0.58
  const cornerCubie = new THREE.Group();
  cornerCubie.position.set(-0.54, 0, 0.1);

  const cornerBodyGeo = new THREE.BoxGeometry(cornerSize, cornerSize, cornerSize);
  cornerBodyGeo.translate(0, cornerHalf, 0); // y strictly in [0 .. 1.160]!
  cornerCubie.add(makeSolidWirePart(cornerBodyGeo, true, darkEdgeMat));
  addRecessedInlayLines(cornerCubie, cornerHalf, ['up', 'front', 'left']);

  // Authentic 3D-printed corner internal stalk & anti-pop dovetail foot (protruding from inner +X/-Z corner base)
  const cornerNeckGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  cornerNeckGeo.translate(cornerHalf + 0.08, 0.24, -cornerHalf + 0.16);
  cornerCubie.add(makeSolidWirePart(cornerNeckGeo, true, darkEdgeMat));

  const cornerFootGeo = new THREE.BoxGeometry(0.3, 0.14, 0.3);
  cornerFootGeo.translate(cornerHalf + 0.16, 0.16, -cornerHalf + 0.08);
  cornerCubie.add(makeSolidWirePart(cornerFootGeo, true, darkEdgeMat));

  // Low-profile jig L-stop cradling Part A on workbench (y in [0 .. 0.045])
  const jigAGeo = new THREE.BoxGeometry(0.12, 0.045, 0.65);
  jigAGeo.translate(-cornerHalf - 0.07, 0.0225, 0);
  cornerCubie.add(makeSolidWirePart(jigAGeo, false, subtleGraphiteLineMat));

  stage.add(cornerCubie);

  // --- 3. PART B: COMPANION 3D-PRINTED EDGE CUBIE (y in [0.0 .. 1.120], center x = +0.92, z = -0.14) ---
  // Outer right face is strictly at x = 0.92 + 0.56 = +1.480!
  const edgeSize = 1.12;
  const edgeHalf = edgeSize * 0.5; // 0.56
  const edgeCubie = new THREE.Group();
  edgeCubie.position.set(0.92, 0, -0.14);

  const edgeBodyGeo = new THREE.BoxGeometry(edgeSize, edgeSize, edgeSize);
  edgeBodyGeo.translate(0, edgeHalf, 0); // y strictly in [0 .. 1.120]!
  edgeCubie.add(makeSolidWirePart(edgeBodyGeo, true, darkEdgeMat));
  addRecessedInlayLines(edgeCubie, edgeHalf, ['up', 'front', 'right']);

  // Authentic 3D-printed edge torpedo locking flange on inner -X face
  const edgeStemGeo = new THREE.BoxGeometry(0.2, 0.34, 0.26);
  edgeStemGeo.translate(-edgeHalf - 0.08, 0.56, 0);
  edgeCubie.add(makeSolidWirePart(edgeStemGeo, true, darkEdgeMat));

  const edgeTorpedoGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.44, 14);
  edgeTorpedoGeo.translate(-edgeHalf - 0.16, 0.56, 0);
  edgeCubie.add(makeSolidWirePart(edgeTorpedoGeo, true, darkEdgeMat));

  stage.add(edgeCubie);

  // --- 4. TOOL 1: PROPORTIONALLY SCALED FINE-GRIT SANDING BLOCK ---
  // Local bottom abrasive pad is strictly at y = 0 (all vertices have y >= 0).
  // Placed at stage.y = 1.160 + 0.032 + liftOffset >= +1.192 > max(PartA.y = 1.160, PartB.y = 1.120)!
  const sandingBlock = new THREE.Group();

  const padGeo = new THREE.BoxGeometry(1.26, 0.055, 0.68);
  padGeo.translate(0, 0.0275, 0);
  sandingBlock.add(makeSolidWirePart(padGeo, false, darkEdgeMat));

  const blockBodyGeo = new THREE.BoxGeometry(1.18, 0.27, 0.62);
  blockBodyGeo.translate(0, 0.19, 0);
  sandingBlock.add(makeSolidWirePart(blockBodyGeo, false, darkEdgeMat));

  const topClampGeo = new THREE.BoxGeometry(0.94, 0.075, 0.46);
  topClampGeo.translate(0, 0.3625, 0);
  sandingBlock.add(makeSolidWirePart(topClampGeo, false, darkEdgeMat));

  // Crisp fine-grit abrasive cross-hatch ticks along the sandpaper edge
  const gritPts: THREE.Vector3[] = [];
  for (let i = -5; i <= 5; i++) {
    const gx = i * 0.105;
    gritPts.push(
      new THREE.Vector3(gx - 0.024, 0.006, 0.342),
      new THREE.Vector3(gx + 0.024, 0.05, 0.342)
    );
  }
  sandingBlock.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(gritPts),
      new THREE.LineBasicMaterial({ color: 0x333333 })
    )
  );
  stage.add(sandingBlock);

  // --- 5. TOOL 2: PROPORTIONALLY SCALED PRECISION BEVEL NEEDLE FILE ---
  // Local inner abrasive flat is strictly at x = 0 (all vertices have x >= 0, lowest tip y = -0.70).
  // Placed at stage.x = 1.480 + 0.036 + liftOffset >= +1.516 > max(PartB.x = 1.480)
  // and stage.y >= 0.76 so lowest tip >= +0.06 > 0.0 (workbench mat top)!
  const needleFile = new THREE.Group();

  const bladeGeo = new THREE.BoxGeometry(0.08, 1.4, 0.17);
  bladeGeo.translate(0.04, 0.0, 0); // local x in [0 .. 0.08], local y in [-0.70 .. +0.70]
  needleFile.add(makeSolidWirePart(bladeGeo, false, darkEdgeMat));

  const collarGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.12, 14);
  collarGeo.translate(0.075, 0.76, 0); // local x >= 0.02 >= 0!
  needleFile.add(makeSolidWirePart(collarGeo, false, darkEdgeMat));

  const handleGeo = new THREE.CylinderGeometry(0.072, 0.066, 0.72, 16);
  handleGeo.translate(0.075, 1.18, 0); // local x >= 0.003 >= 0!
  needleFile.add(makeSolidWirePart(handleGeo, false, darkEdgeMat));

  const toothPts: THREE.Vector3[] = [];
  for (let i = -7; i <= 7; i++) {
    const ty = i * 0.085;
    toothPts.push(
      new THREE.Vector3(0.082, ty - 0.032, -0.076),
      new THREE.Vector3(0.082, ty + 0.032, 0.076)
    );
  }
  needleFile.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(toothPts),
      new THREE.LineBasicMaterial({ color: 0x333333 })
    )
  );
  stage.add(needleFile);

  const PART_A_TOP_Y = cornerSize; // +1.160
  const PART_B_RIGHT_X = 0.92 + edgeHalf; // +1.480

  const update = (s3Progress: number, layerRoughness: number) => {
    uLayerRoughness.value = layerRoughness;

    // Gentle architectural rotation so both printed parts & tools read with maximum clarity
    stage.rotation.set(0.34, -0.54 + s3Progress * 0.24, 0, 'YXZ');

    const enterT = THREE.MathUtils.smoothstep(s3Progress, 0.01, 0.12);
    const exitT = 1 - THREE.MathUtils.smoothstep(s3Progress, 0.88, 0.99);
    const envelope = enterT * exitT;

    const liftOffset = (1 - envelope) * 0.65;

    // 3 smooth artisan sanding passes across s3Progress [0.08 .. 0.88]
    const strokePhase = THREE.MathUtils.clamp((s3Progress - 0.08) / 0.8, 0, 1) * Math.PI * 3.0;

    // Sanding Block glides tangentially across Part A's top face (center x = -0.54, z = +0.10)
    const blockX = -0.54 + Math.cos(strokePhase * 0.5) * 0.16;
    const blockZ = 0.1 + Math.sin(strokePhase) * 0.42;
    const blockY = PART_A_TOP_Y + 0.032 + liftOffset; // strictly >= 1.192 > 1.160!
    sandingBlock.position.set(blockX, blockY, blockZ);

    // Needle File glides tangentially along Part B's outer +X face (x = 1.480, z = -0.14)
    const fileX = PART_B_RIGHT_X + 0.036 + liftOffset; // strictly >= 1.516 > 1.480!
    const fileY = 0.9 + Math.sin(strokePhase + 0.7) * 0.14; // lowest blade tip = fileY - 0.70 >= 0.06 > 0!
    const fileZ = -0.14 + Math.cos(strokePhase) * 0.34;
    needleFile.position.set(fileX, fileY, fileZ);
  };

  return {
    group: root,
    update,
  };
}
