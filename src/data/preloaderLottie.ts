// Locally authored Bodymovin v5.7.6 vector animation for STRATA Preloader
// Features:
// 1. Minimalist monochrome architectural wireframe desktop 3D printer
// 2. Continuously spinning top filament spool
// 3. Dynamically connected filament strand locked mathematically to the moving print head intake
// 4. Multi-pass raster printing of dimensional Monoton-inspired 3D "LOADING" wordmark

interface ShapeData {
  i: [number, number][];
  o: [number, number][];
  v: [number, number][];
  c: boolean;
}

const INK: [number, number, number, number] = [0.067, 0.067, 0.067, 1]; // #111111
const GRAPHITE: [number, number, number, number] = [0.26, 0.26, 0.26, 1]; // #424242
const SUBTLE_LINE: [number, number, number, number] = [0.78, 0.78, 0.78, 1]; // #C7C7C7
const PAPER: [number, number, number, number] = [0.98, 0.98, 0.98, 1]; // #FAFAFA

function polyShape(pts: [number, number][], closed = false): ShapeData {
  return {
    v: pts,
    i: pts.map(() => [0, 0]),
    o: pts.map(() => [0, 0]),
    c: closed,
  };
}

function circleShape(cx: number, cy: number, r: number): ShapeData {
  const k = 0.55228475 * r;
  return {
    v: [
      [cx, cy - r],
      [cx + r, cy],
      [cx, cy + r],
      [cx - r, cy],
    ],
    o: [
      [k, 0],
      [0, k],
      [-k, 0],
      [0, -k],
    ],
    i: [
      [-k, 0],
      [0, -k],
      [k, 0],
      [0, k],
    ],
    c: true,
  };
}

function makeStroke(width: number, color = INK, opacity = 100) {
  return {
    ty: 'st',
    c: { a: 0, k: color },
    o: { a: 0, k: opacity },
    w: { a: 0, k: width },
    lc: 2,
    lj: 2,
    ml: 4,
    nm: 'Stroke',
  };
}

function makeFill(color = PAPER, opacity = 100) {
  return {
    ty: 'fl',
    c: { a: 0, k: color },
    o: { a: 0, k: opacity },
    r: 1,
    nm: 'Fill',
  };
}

function makeTransform(px = 0, py = 0) {
  return {
    ty: 'tr',
    p: { a: 0, k: [px, py], ix: 2 },
    a: { a: 0, k: [0, 0], ix: 1 },
    s: { a: 0, k: [100, 100], ix: 3 },
    r: { a: 0, k: 0, ix: 6 },
    o: { a: 0, k: 100, ix: 7 },
    sk: { a: 0, k: 0, ix: 4 },
    sa: { a: 0, k: 0, ix: 5 },
  };
}

function makeGroup(name: string, shapes: unknown[], strokeWidth = 1.35, color = INK, fillPaper = false) {
  const it: unknown[] = [...shapes];
  if (fillPaper) {
    it.push(makeFill(PAPER, 100));
  }
  it.push(makeStroke(strokeWidth, color));
  it.push(makeTransform());
  return {
    ty: 'gr',
    it,
    nm: name,
    bm: 0,
  };
}

function staticPath(name: string, shape: ShapeData) {
  return {
    ty: 'sh',
    ks: { a: 0, k: shape },
    nm: name,
  };
}

function linear1DKeyframes(points: { t: number; v: number }[]) {
  return points.map((pt, idx) => {
    if (idx === points.length - 1) {
      return { t: pt.t, s: [pt.v] };
    }
    return {
      t: pt.t,
      s: [pt.v],
      e: [points[idx + 1].v],
      o: { x: [0], y: [0] },
      i: { x: [1], y: [1] },
    };
  });
}

// Build multi-stripe architectural "LOADING" letter polylines across 5 horizontal height bands
// Total bounding box: x in [172, 468], y in [272, 336] (height = 64)
function buildLoadingLetterPaths(): { band: number; pts: [number, number][] }[] {
  // 7 letters: L, O, A, D, I, N, G
  // Each letter width = 32, gap = 12 -> 7*32 + 6*12 = 224 + 72 = 296 -> xStart = 172..468
  const letters = ['L', 'O', 'A', 'D', 'I', 'N', 'G'] as const;
  const x0 = 172;
  const w = 31;
  const gap = 12.5;
  const yTop = 274;
  const yBot = 334;
  const h = yBot - yTop; // 60

  // Helper to generate triple-stripe Monoton-inspired strokes + isometric depth tick
  // Assigned to 5 vertical print bands (0 = bottom .. 4 = top) so layer-by-layer printing builds upwards!
  const segments: { band: number; pts: [number, number][] }[] = [];

  const addVerticalTriple = (lx: number, yA: number, yB: number) => {
    const offsets = [0, 3.6, 7.2];
    const bands = 5;
    for (let b = 0; b < bands; b++) {
      const f0 = b / bands;
      const f1 = (b + 1) / bands;
      const segY0 = yBot - (yBot - yTop) * f0;
      const segY1 = yBot - (yBot - yTop) * f1;
      const clamp0 = Math.min(Math.max(segY0, Math.min(yA, yB)), Math.max(yA, yB));
      const clamp1 = Math.min(Math.max(segY1, Math.min(yA, yB)), Math.max(yA, yB));
      if (Math.abs(clamp0 - clamp1) > 0.5) {
        for (const dx of offsets) {
          segments.push({
            band: b,
            pts: [
              [lx + dx, clamp0],
              [lx + dx, clamp1],
            ],
          });
        }
      }
    }
  };

  const addHorizontalTriple = (xA: number, xB: number, ly: number, dir: 'up' | 'down' = 'up') => {
    const sign = dir === 'up' ? -1 : 1;
    const offsets = [0, 3.4 * sign, 6.8 * sign];
    for (const dy of offsets) {
      const yy = ly + dy;
      const norm = (yBot - yy) / h;
      const band = Math.max(0, Math.min(4, Math.floor(norm * 5)));
      segments.push({
        band,
        pts: [
          [xA, yy],
          [xB, yy],
        ],
      });
    }
  };

  const addDiagTriple = (xA: number, yA: number, xB: number, yB: number) => {
    const offsets = [-3.2, 0, 3.2];
    const bands = 5;
    for (let b = 0; b < bands; b++) {
      const f0 = b / bands;
      const f1 = (b + 1) / bands;
      const sy0 = yBot - h * f0;
      const sy1 = yBot - h * f1;
      // Parameterize along y from yBot..yTop
      const tA = (sy0 - yA) / (yB - yA);
      const tB = (sy1 - yA) / (yB - yA);
      const c0 = Math.max(0, Math.min(1, Math.min(tA, tB)));
      const c1 = Math.max(0, Math.min(1, Math.max(tA, tB)));
      if (c1 - c0 > 0.01) {
        for (const dx of offsets) {
          segments.push({
            band: b,
            pts: [
              [xA + (xB - xA) * c0 + dx, yA + (yB - yA) * c0],
              [xA + (xB - xA) * c1 + dx, yA + (yB - yA) * c1],
            ],
          });
        }
      }
    }
  };

  letters.forEach((ch, idx) => {
    const lx = x0 + idx * (w + gap);
    const rx = lx + w;

    // Subtle 3D architectural isometric shadow/extrusion base tick (band 0 & band 4)
    segments.push({
      band: 0,
      pts: [
        [lx, yBot],
        [lx + 3.5, yBot - 3.5],
      ],
    });
    segments.push({
      band: 4,
      pts: [
        [rx, yTop],
        [rx + 3.5, yTop - 3.5],
      ],
    });

    switch (ch) {
      case 'L':
        addVerticalTriple(lx, yTop, yBot);
        addHorizontalTriple(lx, rx, yBot, 'up');
        break;
      case 'O':
        addVerticalTriple(lx, yTop, yBot);
        addVerticalTriple(rx - 7.2, yTop, yBot);
        addHorizontalTriple(lx, rx, yTop, 'down');
        addHorizontalTriple(lx, rx, yBot, 'up');
        break;
      case 'A':
        addVerticalTriple(lx, yTop, yBot);
        addVerticalTriple(rx - 7.2, yTop, yBot);
        addHorizontalTriple(lx, rx, yTop, 'down');
        addHorizontalTriple(lx + 7.2, rx - 7.2, yTop + 31, 'down');
        break;
      case 'D':
        addVerticalTriple(lx, yTop, yBot);
        addVerticalTriple(rx - 7.2, yTop + 5, yBot - 5);
        addHorizontalTriple(lx, rx - 3, yTop, 'down');
        addHorizontalTriple(lx, rx - 3, yBot, 'up');
        break;
      case 'I':
        addHorizontalTriple(lx + 3, rx - 3, yTop, 'down');
        addVerticalTriple(lx + (w - 7.2) / 2, yTop, yBot);
        addHorizontalTriple(lx + 3, rx - 3, yBot, 'up');
        break;
      case 'N':
        addVerticalTriple(lx, yTop, yBot);
        addVerticalTriple(rx - 7.2, yTop, yBot);
        addDiagTriple(lx + 6, yTop + 2, rx - 6, yBot - 2);
        break;
      case 'G':
        addVerticalTriple(lx, yTop, yBot);
        addHorizontalTriple(lx, rx, yTop, 'down');
        addHorizontalTriple(lx, rx, yBot, 'up');
        addVerticalTriple(rx - 7.2, yTop + 29, yBot);
        addHorizontalTriple(lx + 14, rx, yTop + 29, 'down');
        break;
    }
  });

  return segments;
}

export function createPreloaderLottieData() {
  // Synchronized motion timeline (frames 0 .. 180 @ 60fps)
  // Print head nozzle tip coordinates (headX, headY)
  const timeline: { t: number; x: number; y: number }[] = [
    { t: 0, x: 164, y: 334 },
    { t: 8, x: 164, y: 334 },
    // Pass 0 (Band 0: bottom layer L -> R)
    { t: 40, x: 476, y: 334 },
    { t: 44, x: 476, y: 320 },
    // Pass 1 (Band 1: lower-mid R -> L)
    { t: 74, x: 164, y: 320 },
    { t: 78, x: 164, y: 306 },
    // Pass 2 (Band 2: middle L -> R)
    { t: 108, x: 476, y: 306 },
    { t: 112, x: 476, y: 292 },
    // Pass 3 (Band 3: upper-mid R -> L)
    { t: 140, x: 164, y: 292 },
    { t: 144, x: 164, y: 276 },
    // Pass 4 (Band 4: top cap & depth ticks L -> R)
    { t: 172, x: 476, y: 276 },
    { t: 180, x: 476, y: 264 },
  ];

  // Spool center is (320, 52), wound filament radius = 24 -> right feed tangent exit at (344, 54)
  // Print head filament intake fitting in local Print Head coords is (0, -40) -> world (x, y - 40)
  const spoolFeedX = 344;
  const spoolFeedY = 54;
  const couplerOffsetY = -40;

  const filamentKeyframes = timeline.map((kf, idx) => {
    const targetX = kf.x;
    const targetY = kf.y + couplerOffsetY;
    const dx = targetX - spoolFeedX;
    const dy = targetY - spoolFeedY;

    const shape: ShapeData = {
      v: [
        [spoolFeedX, spoolFeedY],
        [targetX, targetY],
      ],
      i: [
        [0, 0],
        [-dx * 0.16, -Math.max(36, dy * 0.34)],
      ],
      o: [
        [0, Math.max(36, dy * 0.34)],
        [0, 0],
      ],
      c: false,
    };

    if (idx === timeline.length - 1) {
      return { t: kf.t, s: [shape] };
    }
    return {
      t: kf.t,
      s: [shape],
      o: { x: [0], y: [0] },
      i: { x: [1], y: [1] },
    };
  });

  // Build 5 band layers for dimensional "LOADING" wordmark
  const allLetterSegs = buildLoadingLetterPaths();
  const bandTimings: { band: number; start: number; end: number; reverse: boolean }[] = [
    { band: 0, start: 8, end: 40, reverse: false },
    { band: 1, start: 44, end: 74, reverse: true },
    { band: 2, start: 78, end: 108, reverse: false },
    { band: 3, start: 112, end: 140, reverse: true },
    { band: 4, start: 144, end: 172, reverse: false },
  ];

  const wordmarkLayers = bandTimings.map(({ band, start, end, reverse }, bIdx) => {
    let segs = allLetterSegs.filter((s) => s.band === band);
    // Order segments in direction of print head sweep so sequential trim reveals right behind the nozzle!
    segs = segs.sort((a, b) => {
      const ax = (a.pts[0][0] + a.pts[1][0]) * 0.5;
      const bx = (b.pts[0][0] + b.pts[1][0]) * 0.5;
      return reverse ? bx - ax : ax - bx;
    });

    const pathItems = segs.map((s, sIdx) => {
      const pts = reverse && s.pts[0][0] < s.pts[1][0] ? [s.pts[1], s.pts[0]] : s.pts;
      return staticPath(`seg_${band}_${sIdx}`, polyShape(pts as [number, number][], false));
    });

    const trimItem = {
      ty: 'tm',
      s: { a: 0, k: 0 },
      e: {
        a: 1,
        k: linear1DKeyframes([
          { t: 0, v: 0 },
          { t: start, v: 0 },
          { t: end, v: 100 },
          { t: 180, v: 100 },
        ]),
      },
      o: { a: 0, k: 0 },
      m: 2, // Trim Multiple Shapes: Individually / Sequentially (2 = sequentially in Bodymovin!)
      nm: 'Trim Paths',
    };

    return {
      ddd: 0,
      ind: 10 + bIdx,
      ty: 4,
      nm: `LOADING Band ${band}`,
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [0, 0, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      ao: 0,
      shapes: [
        {
          ty: 'gr',
          it: [...pathItems, trimItem, makeStroke(1.25, INK, 100), makeTransform()],
          nm: `BandGroup_${band}`,
          bm: 0,
        },
      ],
      ip: 0,
      op: 180,
      st: 0,
      bm: 0,
    };
  });

  // Layer 1: Print Head Carriage (topmost so nozzle sits crisply on active line)
  const printHeadLayer = {
    ddd: 0,
    ind: 1,
    ty: 4,
    nm: 'Print Head',
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: {
        s: true,
        x: {
          a: 1,
          k: linear1DKeyframes(timeline.map((kf) => ({ t: kf.t, v: kf.x }))),
        },
        y: {
          a: 1,
          k: linear1DKeyframes(timeline.map((kf) => ({ t: kf.t, v: kf.y }))),
        },
      },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      // Extruder block (opaque paper fill so gantry rail doesn't bleed through)
      makeGroup(
        'Extruder Body',
        [
          staticPath(
            'CarriageBox',
            polyShape(
              [
                [-13, -36],
                [13, -36],
                [13, -11],
                [-13, -11],
              ],
              true
            )
          ),
          // Top filament PTFE coupler at exact (0, -40) .. (0, -36)
          staticPath(
            'IntakeCoupler',
            polyShape(
              [
                [-3.5, -40],
                [3.5, -40],
                [3.5, -36],
                [-3.5, -36],
              ],
              true
            )
          ),
        ],
        1.35,
        INK,
        true
      ),
      // Heatsink horizontal fins & precision nozzle cone
      makeGroup(
        'Nozzle & Fins',
        [
          staticPath('Fin1', polyShape([[-9, -30], [9, -30]])),
          staticPath('Fin2', polyShape([[-9, -25], [9, -25]])),
          staticPath('Fin3', polyShape([[-9, -20], [9, -20]])),
          staticPath('HeatBreak', polyShape([[-5, -11], [5, -11], [5, -7], [-5, -7]], true)),
          staticPath('NozzleTip', polyShape([[-4.5, -7], [4.5, -7], [0, 0]], true)),
        ],
        1.2,
        INK,
        false
      ),
    ],
    ip: 0,
    op: 180,
    st: 0,
    bm: 0,
  };

  // Layer 2: Connected Filament Strand (mathematically locked to (headX, headY - 40))
  const filamentLayer = {
    ddd: 0,
    ind: 2,
    ty: 4,
    nm: 'Connected Filament',
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: { a: 0, k: [0, 0, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      {
        ty: 'gr',
        it: [
          {
            ty: 'sh',
            ks: {
              a: 1,
              k: filamentKeyframes,
            },
            nm: 'DynamicFilamentPath',
          },
          makeStroke(1.35, INK, 100),
          makeTransform(),
        ],
        nm: 'FilamentGroup',
        bm: 0,
      },
    ],
    ip: 0,
    op: 180,
    st: 0,
    bm: 0,
  };

  // Layer 3: Moving Horizontal X-Gantry Rail (tracks headY - 24)
  const xGantryLayer = {
    ddd: 0,
    ind: 3,
    ty: 4,
    nm: 'X Gantry Rail',
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: {
        s: true,
        x: { a: 0, k: 0 },
        y: {
          a: 1,
          k: linear1DKeyframes(timeline.map((kf) => ({ t: kf.t, v: kf.y - 24 }))),
        },
      },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      makeGroup(
        'GantryBars',
        [
          staticPath('TopRail', polyShape([[126, -3], [514, -3]])),
          staticPath('BotRail', polyShape([[126, 3], [514, 3]])),
          staticPath('LeftSlider', polyShape([[121, -8], [131, -8], [131, 8], [121, 8]], true)),
          staticPath('RightSlider', polyShape([[509, -8], [519, -8], [519, 8], [509, 8]], true)),
        ],
        1.1,
        GRAPHITE,
        true
      ),
    ],
    ip: 0,
    op: 180,
    st: 0,
    bm: 0,
  };

  // Layer 4: Continuously Spinning Top Filament Spool at (320, 52)
  const spokeShapes = [0, 60, 120, 180, 240, 300].map((deg, idx) => {
    const rad = (deg * Math.PI) / 180;
    return staticPath(
      `Spoke_${idx}`,
      polyShape([
        [Math.cos(rad) * 9, Math.sin(rad) * 9],
        [Math.cos(rad) * 32, Math.sin(rad) * 32],
      ])
    );
  });

  const spoolLayer = {
    ddd: 0,
    ind: 4,
    ty: 4,
    nm: 'Filament Spool',
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: {
        a: 1,
        k: linear1DKeyframes([
          { t: 0, v: 0 },
          { t: 180, v: 540 },
        ]),
      },
      p: { a: 0, k: [320, 52, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      makeGroup('SpoolOuter', [staticPath('OuterFlange', circleShape(0, 0, 34))], 1.35, INK, true),
      makeGroup(
        'FilamentWindings',
        [
          staticPath('Coil1', circleShape(0, 0, 24)),
          staticPath('Coil2', circleShape(0, 0, 20.5)),
          staticPath('Coil3', circleShape(0, 0, 17)),
        ],
        0.95,
        GRAPHITE,
        false
      ),
      makeGroup(
        'SpoolHubAndSpokes',
        [staticPath('InnerHub', circleShape(0, 0, 9)), staticPath('AxleHole', circleShape(0, 0, 3.2)), ...spokeShapes],
        1.1,
        INK,
        false
      ),
    ],
    ip: 0,
    op: 180,
    st: 0,
    bm: 0,
  };

  // Layer 5: Desktop 3D Printer Architectural Frame & Drafting Stage Lines
  const printerFrameLayer = {
    ddd: 0,
    ind: 30,
    ty: 4,
    nm: 'Printer Architectural Frame',
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: { a: 0, k: [0, 0, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      // Spool arm bracket (connects top crossbar to spool center (320, 52))
      makeGroup(
        'SpoolArm',
        [
          staticPath('ArmLeft', polyShape([[298, 102], [315, 52]])),
          staticPath('ArmRight', polyShape([[342, 102], [325, 52]])),
        ],
        1.15,
        GRAPHITE,
        false
      ),
      // Main Gantry Portal & Build Plate
      makeGroup(
        'PortalFrame',
        [
          // Top horizontal beam
          staticPath('TopBeam', polyShape([[118, 102], [522, 102], [522, 112], [118, 112]], true)),
          // Left Z column
          staticPath('LeftCol', polyShape([[122, 112], [130, 112], [130, 342], [122, 342]], true)),
          // Right Z column
          staticPath('RightCol', polyShape([[510, 112], [518, 112], [518, 342], [510, 342]], true)),
          // Build plate top precision surface (y = 336)
          staticPath('BuildSurface', polyShape([[144, 336], [496, 336], [504, 342], [136, 342]], true)),
          // Base chassis plinth
          staticPath('BaseChassis', polyShape([[108, 342], [532, 342], [532, 360], [108, 360]], true)),
          // Foot pads
          staticPath('FootL', polyShape([[118, 360], [140, 360], [140, 366], [118, 366]], true)),
          staticPath('FootR', polyShape([[500, 360], [522, 360], [522, 366], [500, 366]], true)),
        ],
        1.35,
        INK,
        true
      ),
      // Subtle architectural drafting ticks & horizon reference hairlines
      makeGroup(
        'DraftingTicks',
        [
          staticPath('LeadScrewL', polyShape([[136, 114], [136, 340]])),
          staticPath('LeadScrewR', polyShape([[504, 114], [504, 340]])),
          staticPath('HorizonL', polyShape([[36, 360], [102, 360]])),
          staticPath('HorizonR', polyShape([[538, 360], [604, 360]])),
          staticPath('ScaleTick1', polyShape([[172, 348], [172, 354]])),
          staticPath('ScaleTick2', polyShape([[320, 346], [320, 355]])),
          staticPath('ScaleTick3', polyShape([[468, 348], [468, 354]])),
        ],
        0.85,
        SUBTLE_LINE,
        false
      ),
    ],
    ip: 0,
    op: 180,
    st: 0,
    bm: 0,
  };

  return {
    v: '5.7.6',
    fr: 60,
    ip: 0,
    op: 180,
    w: 640,
    h: 400,
    nm: 'STRATA_CONNECTED_PRELOADER',
    ddd: 0,
    assets: [],
    layers: [
      printHeadLayer,
      filamentLayer,
      ...wordmarkLayers,
      xGantryLayer,
      spoolLayer,
      printerFrameLayer,
    ],
  };
}
