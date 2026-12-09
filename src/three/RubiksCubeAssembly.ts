import * as THREE from 'three';

export type AxisName = 'x' | 'y' | 'z';

interface CubieUnit {
  id: number;
  group: THREE.Group;
  homeGrid: THREE.Vector3;
  gridPos: THREE.Vector3;
  orientation: THREE.Quaternion;
  dropSeed: number;
  pickMesh: THREE.Mesh;
}

interface ActiveTwist {
  active: boolean;
  axis: AxisName;
  layer: number; // -1, 0, or 1
  angle: number;
  snapping: boolean;
  targetAngle: number;
  onDone?: () => void;
}

export interface RubiksCubeHandle {
  rootGroup: THREE.Group;
  clusterGroup: THREE.Group;
  setStageParams: (opts: {
    spacing: number;
    sliceEnabled: boolean;
    sliceY: number;
    slicingRigOpacity: number;
    timeSec: number;
    layerRoughness: number;
    colorReveal: number;
    logoStylize: number;
    dropProgress: number;
  }) => void;
  syncShaderMatrices: () => void;
  setOrbitAngles: (rx: number, ry: number) => void;
  getOrbitAngles: () => { rx: number; ry: number };
  updateTick: (dt: number) => void;
  scramble: () => void;
  resetCube: () => void;
  // Pointer interaction hooks for Section 4
  handlePointerMove: (
    ndcX: number,
    ndcY: number,
    clientX: number,
    clientY: number,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
    interactive: boolean
  ) => boolean;
  handlePointerDown: (
    ndcX: number,
    ndcY: number,
    clientX: number,
    clientY: number,
    camera: THREE.Camera,
    interactive: boolean
  ) => boolean;
  handlePointerUp: () => void;
  isBusyOrInteracting: () => boolean;
}

// Vivid, crisp, iconic tournament Rubik's Cube colors (strictly Section 4 & Section 5 only!)
const FACE_COLORS = {
  up: new THREE.Color(0xffffff), // Pure White (+Y)
  down: new THREE.Color(0xffd500), // Bright Vivid Yellow (-Y)
  front: new THREE.Color(0xe51c23), // Vivid Classic Red (+Z)
  back: new THREE.Color(0xff6d00), // Crisp Vibrant Orange (-Z)
  right: new THREE.Color(0x0051ba), // Cobalt Blue (+X)
  left: new THREE.Color(0x009e60), // Emerald Green (-X)
};

const AXIS_VECTORS: Record<AxisName, THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

export function createRubiksCubeAssembly(): RubiksCubeHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'RubiksCubeRoot';

  const clusterGroup = new THREE.Group();
  clusterGroup.name = 'RubiksCubeCluster';
  rootGroup.add(clusterGroup);

  const cubieSize = 0.91;
  const halfCubie = cubieSize * 0.5; // 0.455

  // Shared shader uniforms across all cubie bodies, edges, core, and colored face inlays.
  // uWorldToCluster maps world vertices into clusterGroup local space so uSliceY cuts cleanly
  // parallel to the wireframe Build Plate and parallel to the Active Z-Slice Scan Plane!
  const sharedUniforms = {
    uSliceEnabled: { value: 0.0 },
    uSliceY: { value: 10.0 },
    uLayerRoughness: { value: 1.0 },
    uColorReveal: { value: 0.0 },
    uLogoStylize: { value: 0.0 },
    uWorldToCluster: { value: new THREE.Matrix4() },
  };

  // 1. Cubie Structural Body Material
  const bodyMat = new THREE.ShaderMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    uniforms: sharedUniforms,
    vertexShader: /* glsl */ `
      uniform mat4 uWorldToCluster;
      varying vec3 vClusterPos;
      varying vec3 vNormalView;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vClusterPos = (uWorldToCluster * wp).xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSliceEnabled;
      uniform float uSliceY;
      uniform float uLayerRoughness;
      uniform float uColorReveal;
      uniform float uLogoStylize;
      varying vec3 vClusterPos;
      varying vec3 vNormalView;

      void main() {
        if (uSliceEnabled > 0.5 && vClusterPos.y > uSliceY) {
          discard;
        }

        float light = clamp(dot(vNormalView, normalize(vec3(0.35, 0.75, 0.85))), 0.0, 1.0);

        // Monochrome matte paper body
        vec3 monoCol = mix(vec3(0.90), vec3(0.985), light);

        // 3D-printed horizontal micro-layer ridges parallel to build plate
        float ridge = sin(vClusterPos.y * 150.0) * 0.5 + 0.5;
        monoCol -= (1.0 - ridge) * 0.075 * uLayerRoughness;

        // Assembled playable Rubik's Cube frame body (deep drafting charcoal #181818)
        vec3 darkBody = mix(vec3(0.08), vec3(0.15), light);

        // In Section 5 Stylized Logo mode, transition body frame back toward crisp architectural white-framed drafting block
        vec3 coloredStageBody = mix(darkBody, monoCol, uLogoStylize * 0.88);
        vec3 col = mix(monoCol, coloredStageBody, uColorReveal);

        // Razor-sharp active 3D print nozzle raster infill cross-section at cut plane (zero muddy smear!)
        if (uSliceEnabled > 0.5 && (uSliceY - vClusterPos.y) < 0.032) {
          float hatch = mod(vClusterPos.x + vClusterPos.z + 20.0, 0.075);
          col = hatch < 0.024 ? vec3(0.067) : vec3(0.98);
          if ((uSliceY - vClusterPos.y) < 0.013) {
            col = vec3(0.067);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // 2. Wireframe Edge Material clipped cleanly at uSliceY in cluster coordinates
  const wireMat = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: /* glsl */ `
      uniform mat4 uWorldToCluster;
      varying vec3 vClusterPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vClusterPos = (uWorldToCluster * wp).xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSliceEnabled;
      uniform float uSliceY;
      varying vec3 vClusterPos;
      void main() {
        if (uSliceEnabled > 0.5 && vClusterPos.y > uSliceY) {
          discard;
        }
        gl_FragColor = vec4(0.067, 0.067, 0.067, 0.92);
      }
    `,
  });

  // Helper to create Face Inlay ShaderMaterial for each of the 6 Rubik's Cube colors
  const makeFaceTileMaterial = (vividColor: THREE.Color) =>
    new THREE.ShaderMaterial({
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      uniforms: {
        ...sharedUniforms,
        uFaceColor: { value: vividColor },
      },
      vertexShader: /* glsl */ `
        uniform mat4 uWorldToCluster;
        varying vec2 vUv;
        varying vec3 vClusterPos;
        varying vec3 vNormalView;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vClusterPos = (uWorldToCluster * wp).xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uSliceEnabled;
        uniform float uSliceY;
        uniform float uLayerRoughness;
        uniform float uColorReveal;
        uniform float uLogoStylize;
        uniform vec3 uFaceColor;
        varying vec2 vUv;
        varying vec3 vClusterPos;
        varying vec3 vNormalView;

        void main() {
          if (uSliceEnabled > 0.5 && vClusterPos.y > uSliceY) {
            discard;
          }

          float light = clamp(dot(vNormalView, normalize(vec3(0.3, 0.7, 0.9))), 0.0, 1.0);

          // Monochrome stage: pure architectural paper white + fine layer texture
          vec3 monoTile = mix(vec3(0.92), vec3(0.99), light);
          float ridge = sin(vClusterPos.y * 150.0) * 0.5 + 0.5;
          monoTile -= (1.0 - ridge) * 0.07 * uLayerRoughness;

          // Vivid iconic Rubik's Cube color (Section 4+)
          vec3 vivid = uFaceColor * mix(0.92, 1.04, light);
          vivid = clamp(vivid, 0.0, 1.0);

          // Section 5 Stylized Monoton Multi-Stripe Architectural Logo pattern:
          // Carves 3 concentric parallel square colored ribbons separated by crisp #FAFAFA & #111111 channels!
          vec2 centered = abs(vUv - 0.5) * 2.0;
          float cheb = max(centered.x, centered.y);

          vec3 logoTile = vivid;
          float ch1 = smoothstep(0.28, 0.30, cheb) * (1.0 - smoothstep(0.42, 0.44, cheb));
          float ch2 = smoothstep(0.62, 0.64, cheb) * (1.0 - smoothstep(0.76, 0.78, cheb));
          float channelMask = clamp(ch1 + ch2, 0.0, 1.0);
          logoTile = mix(logoTile, vec3(0.98), channelMask);

          float inkBorder =
            (smoothstep(0.27, 0.285, cheb) * (1.0 - smoothstep(0.295, 0.31, cheb))) +
            (smoothstep(0.415, 0.43, cheb) * (1.0 - smoothstep(0.44, 0.455, cheb))) +
            (smoothstep(0.61, 0.625, cheb) * (1.0 - smoothstep(0.635, 0.65, cheb))) +
            (smoothstep(0.755, 0.77, cheb) * (1.0 - smoothstep(0.78, 0.795, cheb)));
          logoTile = mix(logoTile, vec3(0.067), clamp(inkBorder, 0.0, 1.0) * 0.85);

          vec3 activeColor = mix(vivid, logoTile, uLogoStylize);
          vec3 finalCol = mix(monoTile, activeColor, uColorReveal);

          if (cheb > 0.955) {
            finalCol = vec3(0.067);
          }

          if (uSliceEnabled > 0.5 && (uSliceY - vClusterPos.y) < 0.024) {
            finalCol = vec3(0.067);
          }

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

  const faceMaterials = {
    up: makeFaceTileMaterial(FACE_COLORS.up),
    down: makeFaceTileMaterial(FACE_COLORS.down),
    front: makeFaceTileMaterial(FACE_COLORS.front),
    back: makeFaceTileMaterial(FACE_COLORS.back),
    right: makeFaceTileMaterial(FACE_COLORS.right),
    left: makeFaceTileMaterial(FACE_COLORS.left),
  };

  // --- Central 3-Axis Spider Core (Part #1 of 27) ---
  const coreGroup = new THREE.Group();
  const axleLen = 1.65;
  for (const rotAxis of ['x', 'y', 'z'] as const) {
    const cylGeo = new THREE.CylinderGeometry(0.11, 0.11, axleLen, 14);
    if (rotAxis === 'x') cylGeo.rotateZ(Math.PI / 2);
    if (rotAxis === 'z') cylGeo.rotateX(Math.PI / 2);
    coreGroup.add(new THREE.Mesh(cylGeo, bodyMat));
    coreGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(cylGeo, 22), wireMat));
  }
  const hubGeo = new THREE.OctahedronGeometry(0.28, 1);
  coreGroup.add(new THREE.Mesh(hubGeo, bodyMat));
  coreGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(hubGeo, 15), wireMat));
  clusterGroup.add(coreGroup);

  // --- 26 Outer Cubies (8 Corners + 12 Edges + 6 Center Caps = 26 + 1 Core = 27 Parts) ---
  const sharedBoxGeo = new THREE.BoxGeometry(cubieSize, cubieSize, cubieSize);
  const sharedBoxEdges = new THREE.EdgesGeometry(sharedBoxGeo, 15);
  const sharedTileGeo = new THREE.PlaneGeometry(0.77, 0.77);

  const sharedStemGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  const sharedStemEdges = new THREE.EdgesGeometry(sharedStemGeo, 15);

  const cubies: CubieUnit[] = [];
  const pickMeshes: THREE.Mesh[] = [];
  let cubieId = 0;

  for (let gx = -1; gx <= 1; gx++) {
    for (let gy = -1; gy <= 1; gy++) {
      for (let gz = -1; gz <= 1; gz++) {
        if (gx === 0 && gy === 0 && gz === 0) continue;

        const g = new THREE.Group();

        const bodyMesh = new THREE.Mesh(sharedBoxGeo, bodyMat);
        bodyMesh.userData.cubieId = cubieId;
        g.add(bodyMesh);
        pickMeshes.push(bodyMesh);

        const edgeSegs = new THREE.LineSegments(sharedBoxEdges, wireMat);
        g.add(edgeSegs);

        const stemGroup = new THREE.Group();
        stemGroup.position.set(-gx * 0.16, -gy * 0.16, -gz * 0.16);
        stemGroup.add(new THREE.Mesh(sharedStemGeo, bodyMat));
        stemGroup.add(new THREE.LineSegments(sharedStemEdges, wireMat));
        g.add(stemGroup);

        const tileOffset = halfCubie + 0.004;

        if (gy === 1) {
          const tile = new THREE.Mesh(sharedTileGeo, faceMaterials.up);
          tile.rotation.x = -Math.PI / 2;
          tile.position.y = tileOffset;
          g.add(tile);
        }
        if (gy === -1) {
          const tile = new THREE.Mesh(sharedTileGeo, faceMaterials.down);
          tile.rotation.x = Math.PI / 2;
          tile.position.y = -tileOffset;
          g.add(tile);
        }
        if (gz === 1) {
          const tile = new THREE.Mesh(sharedTileGeo, faceMaterials.front);
          tile.position.z = tileOffset;
          g.add(tile);
        }
        if (gz === -1) {
          const tile = new THREE.Mesh(sharedTileGeo, faceMaterials.back);
          tile.rotation.y = Math.PI;
          tile.position.z = -tileOffset;
          g.add(tile);
        }
        if (gx === 1) {
          const tile = new THREE.Mesh(sharedTileGeo, faceMaterials.right);
          tile.rotation.y = Math.PI / 2;
          tile.position.x = tileOffset;
          g.add(tile);
        }
        if (gx === -1) {
          const tile = new THREE.Mesh(sharedTileGeo, faceMaterials.left);
          tile.rotation.y = -Math.PI / 2;
          tile.position.x = -tileOffset;
          g.add(tile);
        }

        const dropSeed =
          0.85 + (gy + 1) * 0.58 + (Math.abs(gx) + Math.abs(gz)) * 0.24 + (cubieId % 5) * 0.09;

        clusterGroup.add(g);
        cubies.push({
          id: cubieId,
          group: g,
          homeGrid: new THREE.Vector3(gx, gy, gz),
          gridPos: new THREE.Vector3(gx, gy, gz),
          orientation: new THREE.Quaternion(),
          dropSeed,
          pickMesh: bodyMesh,
        });
        cubieId++;
      }
    }
  }

  // =========================================================================
  // SECTION 2 SLICING RIG: Wireframe Build Plate + Active Z-Slice Scan Plane +
  //                        3x3 Layer Toolpath Contour + Moving Micro-Nozzle
  // =========================================================================
  const slicingRigGroup = new THREE.Group();
  slicingRigGroup.name = 'SlicingBuildRig';
  clusterGroup.add(slicingRigGroup);

  const bedY = -(1.16 + halfCubie) - 0.045; // -1.66, directly beneath the bottom cubies!
  const bedHalf = 1.96;

  const rigGraphiteMat = new THREE.LineBasicMaterial({
    color: 0x828282,
    transparent: true,
    opacity: 0.85,
  });
  const rigFaintMat = new THREE.LineBasicMaterial({
    color: 0xb8b8b8,
    transparent: true,
    opacity: 0.7,
  });
  const activeSliceLineMat = new THREE.LineBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.92,
  });
  const toolpathLineMat = new THREE.LineBasicMaterial({
    color: 0x383838,
    transparent: true,
    opacity: 0.82,
  });

  // 1. Minimalist Architectural Wireframe Build Plate Reference Frame
  const bedPts: THREE.Vector3[] = [];
  const pushRectXZ = (arr: THREE.Vector3[], h: number, y: number) => {
    arr.push(
      new THREE.Vector3(-h, y, -h),
      new THREE.Vector3(h, y, -h),
      new THREE.Vector3(h, y, -h),
      new THREE.Vector3(h, y, h),
      new THREE.Vector3(h, y, h),
      new THREE.Vector3(-h, y, h),
      new THREE.Vector3(-h, y, h),
      new THREE.Vector3(-h, y, -h)
    );
  };
  pushRectXZ(bedPts, bedHalf, bedY);
  pushRectXZ(bedPts, bedHalf, bedY - 0.065);
  // Corner thickness verticals
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      bedPts.push(
        new THREE.Vector3(sx * bedHalf, bedY, sz * bedHalf),
        new THREE.Vector3(sx * bedHalf, bedY - 0.065, sz * bedHalf)
      );
    }
  }
  slicingRigGroup.add(
    new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bedPts), rigGraphiteMat)
  );

  // Subtle calibration bed grid, origin ticks, & 4 Z-axis corner reference hairlines
  const bedGridPts: THREE.Vector3[] = [];
  pushRectXZ(bedGridPts, bedHalf - 0.14, bedY + 0.002);
  for (let i = -3; i <= 3; i++) {
    const c = i * 0.58;
    bedGridPts.push(
      new THREE.Vector3(c, bedY + 0.002, -bedHalf + 0.14),
      new THREE.Vector3(c, bedY + 0.002, bedHalf - 0.14),
      new THREE.Vector3(-bedHalf + 0.14, bedY + 0.002, c),
      new THREE.Vector3(bedHalf - 0.14, bedY + 0.002, c)
    );
  }
  // 4 Vertical Z-axis guide hairlines framing the build volume
  const topBuildY = 1.72;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      bedGridPts.push(
        new THREE.Vector3(sx * bedHalf, bedY, sz * bedHalf),
        new THREE.Vector3(sx * bedHalf, topBuildY, sz * bedHalf)
      );
    }
  }
  slicingRigGroup.add(
    new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bedGridPts), rigFaintMat)
  );

  // 2. Active Horizontal Z-Slice Scan Frame (rides dynamically at y = uSliceY!)
  const activeSliceGroup = new THREE.Group();
  slicingRigGroup.add(activeSliceGroup);

  // Translucent laser/slicer horizontal plane veil
  const sliceVeilGeo = new THREE.PlaneGeometry(bedHalf * 1.94, bedHalf * 1.94);
  sliceVeilGeo.rotateX(-Math.PI / 2);
  const sliceVeilMat = new THREE.MeshBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.032,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  activeSliceGroup.add(new THREE.Mesh(sliceVeilGeo, sliceVeilMat));

  // Outer Z-Slice Scan Frame + 4 Corner Target Reticles + Crosshair Ticks
  const scanFramePts: THREE.Vector3[] = [];
  const sf = bedHalf - 0.04;
  pushRectXZ(scanFramePts, sf, 0);
  // Corner L-brackets slightly outside sf
  const cb = sf + 0.09;
  const cl = 0.24;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      scanFramePts.push(
        new THREE.Vector3(sx * cb, 0, sz * cb),
        new THREE.Vector3(sx * (cb - cl), 0, sz * cb),
        new THREE.Vector3(sx * cb, 0, sz * cb),
        new THREE.Vector3(sx * cb, 0, sz * (cb - cl))
      );
    }
  }
  // Axis tick notches at midpoints of scan frame
  scanFramePts.push(
    new THREE.Vector3(-sf - 0.1, 0, 0),
    new THREE.Vector3(-sf + 0.1, 0, 0),
    new THREE.Vector3(sf - 0.1, 0, 0),
    new THREE.Vector3(sf + 0.1, 0, 0),
    new THREE.Vector3(0, 0, -sf - 0.1),
    new THREE.Vector3(0, 0, -sf + 0.1),
    new THREE.Vector3(0, 0, sf - 0.1),
    new THREE.Vector3(0, 0, sf + 0.1)
  );
  activeSliceGroup.add(
    new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(scanFramePts), activeSliceLineMat)
  );

  // 3. Live 3x3 Layer G-Code Perimeter & Raster Infill Toolpath Trajectory on Active Slice Plane
  const cubieToolpathGroup = new THREE.Group();
  const toolpathPts: THREE.Vector3[] = [];
  const s2Spacing = 1.16;
  const outerPerim = halfCubie * 0.96;
  const innerPerim = halfCubie * 0.76;

  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      const cx = gx * s2Spacing;
      const cz = gz * s2Spacing;

      const addSquare = (halfW: number) => {
        toolpathPts.push(
          new THREE.Vector3(cx - halfW, 0.004, cz - halfW),
          new THREE.Vector3(cx + halfW, 0.004, cz - halfW),
          new THREE.Vector3(cx + halfW, 0.004, cz - halfW),
          new THREE.Vector3(cx + halfW, 0.004, cz + halfW),
          new THREE.Vector3(cx + halfW, 0.004, cz + halfW),
          new THREE.Vector3(cx - halfW, 0.004, cz + halfW),
          new THREE.Vector3(cx - halfW, 0.004, cz + halfW),
          new THREE.Vector3(cx - halfW, 0.004, cz - halfW)
        );
      };

      // Outer & inner slicer perimeter loops
      addSquare(outerPerim);
      addSquare(innerPerim);

      // Diagonal raster infill lines inside inner perimeter
      const r = innerPerim * 0.85;
      for (const off of [-0.5, 0.0, 0.5]) {
        const d = off * r;
        const x0 = Math.max(-r, -r + d);
        const z0 = Math.max(-r, -r - d);
        const x1 = Math.min(r, r + d);
        const z1 = Math.min(r, r - d);
        if (Math.hypot(x1 - x0, z1 - z0) > 0.05) {
          toolpathPts.push(
            new THREE.Vector3(cx + x0, 0.004, cz + z0),
            new THREE.Vector3(cx + x1, 0.004, cz + z1)
          );
        }
      }
    }
  }
  cubieToolpathGroup.add(
    new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(toolpathPts), toolpathLineMat)
  );
  activeSliceGroup.add(cubieToolpathGroup);

  // 4. Moving Precision Print Nozzle Stylus & Live Extrusion Trace on Active Slice Plane
  const nozzleStylus = new THREE.Group();
  const nzConeGeo = new THREE.CylinderGeometry(0.065, 0.008, 0.14, 12);
  nzConeGeo.translate(0, 0.07, 0);
  nozzleStylus.add(
    new THREE.Mesh(
      nzConeGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfafafa,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    )
  );
  nozzleStylus.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(nzConeGeo, 18), activeSliceLineMat)
  );

  const nzShaftGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.34, 10);
  nzShaftGeo.translate(0, 0.31, 0);
  nozzleStylus.add(
    new THREE.Mesh(
      nzShaftGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfafafa,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    )
  );
  nozzleStylus.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(nzShaftGeo, 18), rigGraphiteMat)
  );
  activeSliceGroup.add(nozzleStylus);

  // Live nozzle raster sweep laser trace line across current cubie row
  const tracePositions = new Float32Array(6);
  const traceGeo = new THREE.BufferGeometry();
  traceGeo.setAttribute('position', new THREE.BufferAttribute(tracePositions, 3));
  const traceLine = new THREE.Line(traceGeo, activeSliceLineMat);
  activeSliceGroup.add(traceLine);

  // --- State for Stage Params, Orbit, and Layer Twisting ---
  let currentSpacing = 1.16;
  let currentDropProgress = 1.0;
  let orbitRx = 0.42;
  let orbitRy = -0.68;

  const twist: ActiveTwist = {
    active: false,
    axis: 'y',
    layer: 1,
    angle: 0,
    snapping: false,
    targetAngle: 0,
  };

  const moveQueue: { axis: AxisName; layer: number; dir: 1 | -1 }[] = [];
  const scrambleSpeed = 14.0;
  const normalSnapSpeed = 11.5;

  const qTwistTemp = new THREE.Quaternion();
  const posTemp = new THREE.Vector3();

  const syncShaderMatrices = () => {
    clusterGroup.updateMatrixWorld(true);
    sharedUniforms.uWorldToCluster.value.copy(clusterGroup.matrixWorld).invert();
  };

  const applyCubieTransforms = () => {
    clusterGroup.rotation.set(orbitRx, orbitRy, 0, 'YXZ');

    const dropRem = Math.max(0, 1 - currentDropProgress);
    const dropFactor = dropRem * dropRem;

    if (twist.active) {
      qTwistTemp.setFromAxisAngle(AXIS_VECTORS[twist.axis], twist.angle);
    }

    coreGroup.position.set(0, dropFactor * 0.75, 0);

    for (const c of cubies) {
      posTemp.copy(c.gridPos).multiplyScalar(currentSpacing);
      posTemp.y += dropFactor * c.dropSeed * 2.1;

      c.group.quaternion.copy(c.orientation);

      if (twist.active && Math.round(c.gridPos[twist.axis]) === twist.layer) {
        posTemp.applyQuaternion(qTwistTemp);
        c.group.quaternion.premultiply(qTwistTemp);
      }

      c.group.position.copy(posTemp);
    }
  };

  const commitTwist = (axis: AxisName, layer: number, quarterTurns: number) => {
    if (quarterTurns !== 0) {
      const exactAngle = quarterTurns * (Math.PI / 2);
      const qSnap = new THREE.Quaternion().setFromAxisAngle(AXIS_VECTORS[axis], exactAngle);

      for (const c of cubies) {
        if (Math.round(c.gridPos[axis]) === layer) {
          c.gridPos.applyQuaternion(qSnap);
          c.gridPos.set(
            Math.round(c.gridPos.x),
            Math.round(c.gridPos.y),
            Math.round(c.gridPos.z)
          );
          c.orientation.premultiply(qSnap).normalize();
        }
      }
    }
    twist.active = false;
    twist.snapping = false;
    twist.angle = 0;
    twist.targetAngle = 0;
    const cb = twist.onDone;
    twist.onDone = undefined;
    applyCubieTransforms();
    if (cb) cb();
  };

  // --- Interactive Pointer Raycasting, Face Drag Twisting & Whitespace Orbit ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  let dragMode: 'none' | 'pending-face' | 'twisting-face' | 'orbiting' = 'none';
  let isHovering = false;
  let startClientX = 0;
  let startClientY = 0;
  let lastClientX = 0;
  let lastClientY = 0;

  let hitCubieRef: CubieUnit | null = null;
  const hitLocalNormal = new THREE.Vector3();
  const hitWorldPoint = new THREE.Vector3();
  let lockedAxisSign = 1;
  const lockedScreenDir = new THREE.Vector2();

  const projectWorldPointToScreen = (
    wp: THREE.Vector3,
    camera: THREE.Camera,
    vw: number,
    vh: number
  ): THREE.Vector2 => {
    const p = wp.clone().project(camera);
    return new THREE.Vector2((p.x * 0.5 + 0.5) * vw, (-p.y * 0.5 + 0.5) * vh);
  };

  const handlePointerDown = (
    ndcX: number,
    ndcY: number,
    clientX: number,
    clientY: number,
    camera: THREE.Camera,
    interactive: boolean
  ): boolean => {
    if (!interactive) return false;
    if (twist.snapping || moveQueue.length > 0) return true;

    startClientX = clientX;
    startClientY = clientY;
    lastClientX = clientX;
    lastClientY = clientY;

    pointerNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);

    if (hits.length > 0 && hits[0].face) {
      const hit = hits[0];
      const hitFace = hit.face!;
      const cid = hit.object.userData.cubieId as number;
      hitCubieRef = cubies[cid] ?? null;
      hitWorldPoint.copy(hit.point);

      const worldNormal = hitFace.normal.clone().transformDirection(hit.object.matrixWorld);
      const invClusterQuat = clusterGroup.getWorldQuaternion(new THREE.Quaternion()).invert();
      const clusterNormal = worldNormal.applyQuaternion(invClusterQuat);

      const ax = Math.abs(clusterNormal.x);
      const ay = Math.abs(clusterNormal.y);
      const az = Math.abs(clusterNormal.z);
      if (ax >= ay && ax >= az) {
        hitLocalNormal.set(Math.sign(clusterNormal.x), 0, 0);
      } else if (ay >= ax && ay >= az) {
        hitLocalNormal.set(0, Math.sign(clusterNormal.y), 0);
      } else {
        hitLocalNormal.set(0, 0, Math.sign(clusterNormal.z));
      }

      dragMode = 'pending-face';
      isHovering = true;
      return true;
    }

    dragMode = 'orbiting';
    return false;
  };

  const handlePointerMove = (
    ndcX: number,
    ndcY: number,
    clientX: number,
    clientY: number,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
    interactive: boolean
  ): boolean => {
    if (!interactive) {
      isHovering = false;
      dragMode = 'none';
      return false;
    }

    if (dragMode === 'orbiting') {
      const dx = clientX - lastClientX;
      const dy = clientY - lastClientY;
      lastClientX = clientX;
      lastClientY = clientY;

      orbitRy += dx * 0.0075;
      orbitRx = THREE.MathUtils.clamp(orbitRx + dy * 0.0065, -1.25, 1.25);
      applyCubieTransforms();
      return true;
    }

    if (dragMode === 'pending-face' && hitCubieRef) {
      const dx = clientX - startClientX;
      const dy = clientY - startClientY;
      if (Math.hypot(dx, dy) >= 7) {
        const tangents: THREE.Vector3[] = [];
        if (Math.abs(hitLocalNormal.x) < 0.5) tangents.push(new THREE.Vector3(1, 0, 0));
        if (Math.abs(hitLocalNormal.y) < 0.5) tangents.push(new THREE.Vector3(0, 1, 0));
        if (Math.abs(hitLocalNormal.z) < 0.5) tangents.push(new THREE.Vector3(0, 0, 1));

        const clusterWorldQuat = clusterGroup.getWorldQuaternion(new THREE.Quaternion());
        const originScreen = projectWorldPointToScreen(hitWorldPoint, camera, viewportW, viewportH);

        const dragVec = new THREE.Vector2(dx, dy);

        let bestTangent = tangents[0];
        let bestScreenVec = new THREE.Vector2(1, 0);
        let bestAbsDot = -1;

        for (const tLocal of tangents) {
          const tWorld = tLocal.clone().applyQuaternion(clusterWorldQuat);
          const tipScreen = projectWorldPointToScreen(
            hitWorldPoint.clone().addScaledVector(tWorld, 0.5),
            camera,
            viewportW,
            viewportH
          );
          const sDir = tipScreen.sub(originScreen);
          if (sDir.lengthSq() > 1e-4) {
            sDir.normalize();
            const d = Math.abs(dragVec.dot(sDir));
            if (d > bestAbsDot) {
              bestAbsDot = d;
              bestTangent = tLocal;
              bestScreenVec = sDir;
            }
          }
        }

        const rVec = new THREE.Vector3().crossVectors(hitLocalNormal, bestTangent);
        let axisName: AxisName = 'y';
        let axisSign = 1;
        if (Math.abs(rVec.x) > 0.5) {
          axisName = 'x';
          axisSign = Math.sign(rVec.x);
        } else if (Math.abs(rVec.y) > 0.5) {
          axisName = 'y';
          axisSign = Math.sign(rVec.y);
        } else {
          axisName = 'z';
          axisSign = Math.sign(rVec.z);
        }

        twist.active = true;
        twist.snapping = false;
        twist.axis = axisName;
        twist.layer = Math.round(hitCubieRef.gridPos[axisName]);
        twist.angle = 0;

        lockedAxisSign = axisSign;
        lockedScreenDir.copy(bestScreenVec);
        dragMode = 'twisting-face';
      }
      return true;
    }

    if (dragMode === 'twisting-face' && twist.active) {
      const dragVec = new THREE.Vector2(clientX - startClientX, clientY - startClientY);
      const dispPx = dragVec.dot(lockedScreenDir);
      twist.angle = lockedAxisSign * (dispPx / 92) * (Math.PI / 2);
      applyCubieTransforms();
      return true;
    }

    pointerNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    isHovering = hits.length > 0;
    return isHovering;
  };

  const handlePointerUp = () => {
    if (dragMode === 'twisting-face' && twist.active) {
      const halfPi = Math.PI / 2;
      let turns = Math.round(twist.angle / halfPi);
      if (turns === 0 && Math.abs(twist.angle) > 0.24) {
        turns = Math.sign(twist.angle);
      }
      twist.snapping = true;
      twist.targetAngle = turns * halfPi;
    }
    dragMode = 'none';
    hitCubieRef = null;
  };

  const scramble = () => {
    if (moveQueue.length > 0) return;
    const axes: AxisName[] = ['x', 'y', 'z'];
    const layers = [-1, 0, 1];
    let prevAxis: AxisName | null = null;

    for (let i = 0; i < 12; i++) {
      const avail = axes.filter((a) => a !== prevAxis);
      const axis = avail[Math.floor(Math.random() * avail.length)];
      prevAxis = axis;
      const layer = layers[Math.floor(Math.random() * layers.length)];
      const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      moveQueue.push({ axis, layer, dir });
    }
  };

  const resetCube = () => {
    moveQueue.length = 0;
    twist.active = false;
    twist.snapping = false;
    twist.angle = 0;
    for (const c of cubies) {
      c.gridPos.copy(c.homeGrid);
      c.orientation.identity();
    }
    orbitRx = 0.42;
    orbitRy = -0.68;
    applyCubieTransforms();
  };

  const updateTick = (dt: number) => {
    if (twist.active && twist.snapping) {
      const speed = moveQueue.length > 0 ? scrambleSpeed : normalSnapSpeed;
      const diff = twist.targetAngle - twist.angle;
      const step = Math.sign(diff) * speed * dt;
      if (Math.abs(diff) <= Math.abs(step) || Math.abs(diff) < 0.008) {
        const turns = Math.round(twist.targetAngle / (Math.PI / 2));
        commitTwist(twist.axis, twist.layer, turns);
      } else {
        twist.angle += step;
        applyCubieTransforms();
      }
    } else if (!twist.active && moveQueue.length > 0) {
      const next = moveQueue.shift()!;
      twist.active = true;
      twist.snapping = true;
      twist.axis = next.axis;
      twist.layer = next.layer;
      twist.angle = 0;
      twist.targetAngle = next.dir * (Math.PI / 2);
    }
  };

  const setStageParams = (opts: {
    spacing: number;
    sliceEnabled: boolean;
    sliceY: number;
    slicingRigOpacity: number;
    timeSec: number;
    layerRoughness: number;
    colorReveal: number;
    logoStylize: number;
    dropProgress: number;
  }) => {
    currentSpacing = opts.spacing;
    currentDropProgress = opts.dropProgress;
    sharedUniforms.uSliceEnabled.value = opts.sliceEnabled ? 1.0 : 0.0;
    sharedUniforms.uSliceY.value = opts.sliceY;
    sharedUniforms.uLayerRoughness.value = opts.layerRoughness;
    sharedUniforms.uColorReveal.value = opts.colorReveal;
    sharedUniforms.uLogoStylize.value = opts.logoStylize;

    // Update Section 2 Build Plate & Active Z-Slice Scan Plane + Moving Nozzle
    const rigVis = opts.slicingRigOpacity > 0.01;
    slicingRigGroup.visible = rigVis;
    if (rigVis) {
      rigGraphiteMat.opacity = 0.85 * opts.slicingRigOpacity;
      rigFaintMat.opacity = 0.7 * opts.slicingRigOpacity;

      activeSliceGroup.visible = opts.sliceEnabled;
      if (opts.sliceEnabled) {
        const clampedY = THREE.MathUtils.clamp(opts.sliceY, bedY + 0.02, topBuildY);
        activeSliceGroup.position.y = clampedY;
        activeSliceLineMat.opacity = 0.92 * opts.slicingRigOpacity;
        sliceVeilMat.opacity = 0.032 * opts.slicingRigOpacity;

        // Show 3x3 cubie perimeter/infill toolpaths when sliceY intersects any of the 3 cubie tiers
        const inBottomTier = Math.abs(clampedY - -1.16) <= halfCubie + 0.03;
        const inMidTier = Math.abs(clampedY - 0.0) <= halfCubie + 0.03;
        const inTopTier = Math.abs(clampedY - 1.16) <= halfCubie + 0.03;
        const intersectsCubies = inBottomTier || inMidTier || inTopTier;
        cubieToolpathGroup.visible = intersectsCubies;
        toolpathLineMat.opacity = (intersectsCubies ? 0.82 : 0.0) * opts.slicingRigOpacity;

        // Animate micro-nozzle stylus sweeping back-and-forth along the active cubie toolpath!
        const sweepCycle = opts.timeSec * 2.3 + clampedY * 3.8;
        const rowIdx = Math.floor(((sweepCycle % 3) + 3) % 3) - 1; // -1, 0, or +1
        const rowZ = rowIdx * 1.16 + Math.sin(opts.timeSec * 7.5) * 0.28;
        const sweepSpan = 1.56;
        const nozzleX = Math.sin(sweepCycle * Math.PI) * sweepSpan;

        nozzleStylus.position.set(nozzleX, 0.006, rowZ);

        // Trailing active filament deposition line behind the moving nozzle
        const posAttr = traceGeo.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, -sweepSpan, 0.007, rowZ);
        posAttr.setXYZ(1, nozzleX, 0.007, rowZ);
        posAttr.needsUpdate = true;
      }
    }

    applyCubieTransforms();
  };

  const setOrbitAngles = (rx: number, ry: number) => {
    orbitRx = rx;
    orbitRy = ry;
    applyCubieTransforms();
  };

  const getOrbitAngles = () => ({ rx: orbitRx, ry: orbitRy });

  const isBusyOrInteracting = () =>
    isHovering || dragMode !== 'none' || twist.active || moveQueue.length > 0;

  applyCubieTransforms();

  return {
    rootGroup,
    clusterGroup,
    setStageParams,
    syncShaderMatrices,
    setOrbitAngles,
    getOrbitAngles,
    updateTick,
    scramble,
    resetCube,
    handlePointerMove,
    handlePointerDown,
    handlePointerUp,
    isBusyOrInteracting,
  };
}
