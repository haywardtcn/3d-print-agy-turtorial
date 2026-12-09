import * as THREE from 'three';

export interface StrataWordmarkHandle {
  group: THREE.Group;
  setPrintProgress: (normProgress: number) => void;
  totalWidth: number;
  totalHeight: number;
  minY: number;
  maxY: number;
}

/**
 * Builds a true 3D multi-stripe architectural "STRATA" wordmark echoing the Monoton display font.
 * Uses continuous mitered 2D ribbon extrusions per parallel lane so corners of S / T / R / A
 * are razor-sharp and completely free of overlapping box-cap wireframe clutter.
 */
export function createStrataWordmark3D(scale = 1.0): StrataWordmarkHandle {
  const group = new THREE.Group();
  group.name = 'StrataWordmark3D';

  const wordHeight = 1.02 * scale;
  const letterW = 0.62 * scale;
  const letterGap = 0.18 * scale;
  const depth = 0.21 * scale;
  const barThick = 0.031 * scale;
  const stripeStep = 0.064 * scale; // Clean 1:1 stripe-to-air ratio echoing Monoton

  const letters = ['S', 'T', 'R', 'A', 'T', 'A'] as const;
  const totalWidth = letters.length * letterW + (letters.length - 1) * letterGap;
  const startX = -totalWidth * 0.5;

  const minY = 0;
  const maxY = wordHeight;

  const uPrintY = { value: maxY + 0.1 };
  const uActiveScan = { value: 0.0 };

  const ribbonGeometries: THREE.BufferGeometry[] = [];
  const edgePositions: number[] = [];

  // Extrude a continuous mitered 2D polyline ribbon with zero internal joint end-caps
  const addPolylineRibbon = (pts: [number, number][], zDepth = depth, thick = barThick) => {
    if (pts.length < 2) return;
    const hw = thick * 0.5;
    const n = pts.length;

    const segNormals: [number, number][] = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dy) || 1;
      segNormals.push([-dy / len, dx / len]);
    }

    const leftPts: [number, number][] = [];
    const rightPts: [number, number][] = [];

    for (let i = 0; i < n; i++) {
      let mx = 0;
      let my = 0;

      if (i === 0) {
        mx = segNormals[0][0] * hw;
        my = segNormals[0][1] * hw;
      } else if (i === n - 1) {
        mx = segNormals[n - 2][0] * hw;
        my = segNormals[n - 2][1] * hw;
      } else {
        const n0 = segNormals[i - 1];
        const n1 = segNormals[i];
        let bx = n0[0] + n1[0];
        let by = n0[1] + n1[1];
        const bLen = Math.hypot(bx, by);
        if (bLen < 1e-4) {
          mx = n1[0] * hw;
          my = n1[1] * hw;
        } else {
          bx /= bLen;
          by /= bLen;
          const dot = Math.max(0.38, bx * n1[0] + by * n1[1]);
          const miterLen = hw / dot;
          mx = bx * miterLen;
          my = by * miterLen;
        }
      }

      leftPts.push([pts[i][0] + mx, pts[i][1] + my]);
      rightPts.push([pts[i][0] - mx, pts[i][1] - my]);
    }

    const shape = new THREE.Shape();
    shape.moveTo(leftPts[0][0], leftPts[0][1]);
    for (let i = 1; i < n; i++) {
      shape.lineTo(leftPts[i][0], leftPts[i][1]);
    }
    for (let i = n - 1; i >= 0; i--) {
      shape.lineTo(rightPts[i][0], rightPts[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: zDepth,
      bevelEnabled: false,
      steps: 1,
    });
    geo.translate(0, 0, -zDepth * 0.5);
    ribbonGeometries.push(geo);

    const edges = new THREE.EdgesGeometry(geo, 24);
    const posAttr = edges.getAttribute('position');
    for (let i = 0; i < posAttr.count; i++) {
      edgePositions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
    }
    edges.dispose();
  };

  const halfBar = barThick * 0.56;

  letters.forEach((ch, idx) => {
    const lx = startX + idx * (letterW + letterGap);
    const rx = lx + letterW;
    const mx = (lx + rx) * 0.5;
    const yBot = 0.02 * scale;
    const yTop = wordHeight - 0.02 * scale;
    const yMid = wordHeight * 0.52;
    const s = stripeStep;

    switch (ch) {
      case 'S': {
        // 3 mutually disjoint parallel serpentine lanes (zero corner crossings!)
        addPolylineRibbon([
          [rx, yTop],
          [lx, yTop],
          [lx, yMid - s],
          [rx - 2 * s, yMid - s],
          [rx - 2 * s, yBot + 2 * s],
          [lx, yBot + 2 * s],
        ]);
        addPolylineRibbon([
          [rx, yTop - s],
          [lx + s, yTop - s],
          [lx + s, yMid],
          [rx - s, yMid],
          [rx - s, yBot + s],
          [lx, yBot + s],
        ]);
        addPolylineRibbon([
          [rx, yTop - 2 * s],
          [lx + 2 * s, yTop - 2 * s],
          [lx + 2 * s, yMid + s],
          [rx, yMid + s],
          [rx, yBot],
          [lx, yBot],
        ]);
        break;
      }

      case 'T': {
        // 3 top horizontal lanes
        for (let k = 0; k < 3; k++) {
          addPolylineRibbon([
            [lx, yTop - k * s],
            [rx, yTop - k * s],
          ]);
        }
        // 3 vertical stem lanes abutting cleanly beneath the 3rd top stripe
        const stemTop = yTop - 2 * s - halfBar;
        for (const k of [-1, 0, 1]) {
          addPolylineRibbon([
            [mx + k * s, stemTop],
            [mx + k * s, yBot],
          ]);
        }
        break;
      }

      case 'R': {
        // 3 concentric stem + upper P-bowl lanes (bowl return abuts inner stem cleanly!)
        const innerStemRight = lx + 2 * s + halfBar;
        for (let k = 0; k < 3; k++) {
          addPolylineRibbon([
            [lx + k * s, yBot],
            [lx + k * s, yTop - k * s],
            [rx - k * s, yTop - k * s],
            [rx - k * s, yMid + k * s],
            [innerStemRight, yMid + k * s],
          ]);
        }
        // 3 parallel diagonal legs starting cleanly below outer bowl bar
        const legTopY = yMid - halfBar;
        for (let k = 0; k < 3; k++) {
          const topX = mx - 0.04 * scale + k * s * 1.06;
          const botX = rx - (2 - k) * s * 1.06;
          addPolylineRibbon([
            [topX, legTopY],
            [botX, yBot],
          ]);
        }
        break;
      }

      case 'A': {
        // 3 concentric nested arch lanes
        for (let k = 0; k < 3; k++) {
          addPolylineRibbon([
            [lx + k * s, yBot],
            [lx + k * s, yTop - k * s],
            [rx - k * s, yTop - k * s],
            [rx - k * s, yBot],
          ]);
        }
        // 3 clean horizontal crossbar stripes strictly inside the inner arch opening
        const innerLeft = lx + 2 * s + halfBar;
        const innerRight = rx - 2 * s - halfBar;
        for (let k = 0; k < 3; k++) {
          const cy = yMid - 0.02 * scale - (k - 1) * s * 0.88;
          addPolylineRibbon([
            [innerLeft, cy],
            [innerRight, cy],
          ]);
        }
        break;
      }
    }
  });

  // Merge all mitered ribbon geometries into one wordmark mesh in local [0..wordHeight] coordinates
  const mergedPositions: number[] = [];
  const mergedNormals: number[] = [];

  for (const g of ribbonGeometries) {
    const nonIndexed = g.index ? g.toNonIndexed() : g;
    const pos = nonIndexed.getAttribute('position');
    const norm = nonIndexed.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      mergedPositions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      mergedNormals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
    }
    if (nonIndexed !== g) nonIndexed.dispose();
    g.dispose();
  }

  const wordGeo = new THREE.BufferGeometry();
  wordGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPositions, 3));
  wordGeo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNormals, 3));

  const wordMat = new THREE.ShaderMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    uniforms: {
      uPrintY,
      uActiveScan,
    },
    vertexShader: /* glsl */ `
      varying float vY;
      varying vec3 vNorm;
      void main() {
        vY = position.y;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPrintY;
      uniform float uActiveScan;
      varying float vY;
      varying vec3 vNorm;
      void main() {
        if (vY > uPrintY) discard;

        // Subtle architectural monochrome facet shading (#FAFAFA front, #EFEFEF side depth)
        float light = clamp(dot(vNorm, normalize(vec3(0.35, 0.7, 0.85))), 0.0, 1.0);
        vec3 base = mix(vec3(0.905), vec3(0.985), light);

        // Subtle printed horizontal micro-layer texture
        float layerLine = sin(vY * 140.0) * 0.5 + 0.5;
        base -= (1.0 - layerLine) * 0.022;

        // Razor-sharp 1px nozzle active raster edge (never muddy gradient!)
        if (uActiveScan > 0.5 && (uPrintY - vY) < 0.016) {
          base = vec3(0.067);
        }

        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });

  const wordMesh = new THREE.Mesh(wordGeo, wordMat);
  group.add(wordMesh);

  // High-contrast #111111 precision wireframe edges so STRATA always dominates visual hierarchy
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));

  const edgeMat = new THREE.ShaderMaterial({
    uniforms: {
      uPrintY,
    },
    vertexShader: /* glsl */ `
      varying float vY;
      void main() {
        vY = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPrintY;
      varying float vY;
      void main() {
        if (vY > uPrintY) discard;
        gl_FragColor = vec4(0.067, 0.067, 0.067, 0.98);
      }
    `,
  });

  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  group.add(edgeLines);

  const setPrintProgress = (normProgress: number) => {
    const clamped = Math.max(0, Math.min(1, normProgress));
    if (clamped >= 0.999) {
      uPrintY.value = maxY + 0.08;
      uActiveScan.value = 0.0;
    } else {
      uPrintY.value = minY + clamped * (maxY + 0.01);
      uActiveScan.value = clamped > 0.005 ? 1.0 : 0.0;
    }
  };

  return {
    group,
    setPrintProgress,
    totalWidth,
    totalHeight: wordHeight,
    minY,
    maxY,
  };
}
