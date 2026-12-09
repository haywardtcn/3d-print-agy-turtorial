import * as THREE from 'three';

function wireBox(
  w: number,
  h: number,
  d: number,
  inkMat: THREE.LineBasicMaterial,
  fillMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, h, d);
  if (fillMat) {
    const mesh = new THREE.Mesh(geo, fillMat);
    g.add(mesh);
  }
  const edges = new THREE.EdgesGeometry(geo);
  const lines = new THREE.LineSegments(edges, inkMat);
  g.add(lines);
  return g;
}

export interface DesktopPrinterRig {
  group: THREE.Group;
  update: (time: number, visibility: number) => void;
  dispose: () => void;
}

export function createDesktopPrinterRig(): DesktopPrinterRig {
  const group = new THREE.Group();

  const inkMat = new THREE.LineBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.9,
  });
  const pencilMat = new THREE.LineBasicMaterial({
    color: 0x8c8c8c,
    transparent: true,
    opacity: 0.55,
  });
  const paperMat = new THREE.MeshBasicMaterial({
    color: 0xfafafa,
    transparent: true,
    opacity: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  // 1. Base Chassis & Heated Build Plate
  const baseChassis = wireBox(4.2, 0.16, 3.4, inkMat, paperMat);
  baseChassis.position.set(0, -1.78, 0);
  group.add(baseChassis);

  const buildPlate = wireBox(3.1, 0.06, 2.6, inkMat, paperMat);
  buildPlate.position.set(0, -1.62, 0.05);
  group.add(buildPlate);

  // Build plate calibration lines
  const plateGridPts: THREE.Vector3[] = [];
  for (let i = -3; i <= 3; i++) {
    plateGridPts.push(new THREE.Vector3(i * 0.45, -1.585, -1.15));
    plateGridPts.push(new THREE.Vector3(i * 0.45, -1.585, 1.25));
  }
  for (let j = -2; j <= 2; j++) {
    plateGridPts.push(new THREE.Vector3(-1.45, -1.585, j * 0.5 + 0.05));
    plateGridPts.push(new THREE.Vector3(1.45, -1.585, j * 0.5 + 0.05));
  }
  const plateGridGeo = new THREE.BufferGeometry().setFromPoints(plateGridPts);
  group.add(new THREE.LineSegments(plateGridGeo, pencilMat));

  // 2. Left & Right Vertical Z-Gantry Columns + Top Beam
  const leftCol = wireBox(0.18, 3.65, 0.22, inkMat, paperMat);
  leftCol.position.set(-1.92, 0.12, -0.25);
  group.add(leftCol);

  const rightCol = wireBox(0.18, 3.65, 0.22, inkMat, paperMat);
  rightCol.position.set(1.92, 0.12, -0.25);
  group.add(rightCol);

  const topBeam = wireBox(4.12, 0.18, 0.26, inkMat, paperMat);
  topBeam.position.set(0, 2.02, -0.25);
  group.add(topBeam);

  // Dual Z-axis lead screws
  const screwPts = [
    new THREE.Vector3(-1.75, -1.7, -0.25),
    new THREE.Vector3(-1.75, 1.92, -0.25),
    new THREE.Vector3(1.75, -1.7, -0.25),
    new THREE.Vector3(1.75, 1.92, -0.25),
  ];
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(screwPts), pencilMat));

  // 3. Top Filament Spool Bracket + Spinning Filament Spool
  const bracketPts = [
    new THREE.Vector3(0.82, 2.11, -0.25),
    new THREE.Vector3(0.95, 2.68, -0.25),
    new THREE.Vector3(1.12, 2.68, -0.25),
    new THREE.Vector3(1.24, 2.11, -0.25),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(bracketPts), inkMat));

  const spoolGroup = new THREE.Group();
  spoolGroup.position.set(1.04, 2.72, -0.14);

  const outerRingGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.16, 24, 1, true);
  outerRingGeo.rotateX(Math.PI / 2);
  spoolGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(outerRingGeo, 12), inkMat));

  const filamentCoilGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.12, 20);
  filamentCoilGeo.rotateX(Math.PI / 2);
  spoolGroup.add(new THREE.Mesh(filamentCoilGeo, paperMat));
  spoolGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(filamentCoilGeo, 10), pencilMat));

  // Radial architectural spokes on the spool so rotation is unmistakable
  const spokePts: THREE.Vector3[] = [];
  for (let s = 0; s < 6; s++) {
    const a = (s * Math.PI) / 3;
    spokePts.push(new THREE.Vector3(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.085));
    spokePts.push(new THREE.Vector3(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.085));
    spokePts.push(new THREE.Vector3(Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.085));
    spokePts.push(new THREE.Vector3(Math.cos(a) * 0.55, Math.sin(a) * 0.55, -0.085));
  }
  spoolGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(spokePts), inkMat));
  group.add(spoolGroup);

  // 4. Moving X-Gantry Beam + Print Head Extruder Nozzle
  const xRailGroup = new THREE.Group();
  const xRailBeam = wireBox(3.72, 0.11, 0.14, inkMat, paperMat);
  xRailBeam.position.set(0, 0, -0.15);
  xRailGroup.add(xRailBeam);

  const nozzleCarriage = new THREE.Group();
  const extruderBody = wireBox(0.36, 0.42, 0.32, inkMat, paperMat);
  extruderBody.position.set(0, 0.04, 0.04);
  nozzleCarriage.add(extruderBody);

  // Cooling heatsink fin lines on extruder
  const finPts: THREE.Vector3[] = [];
  for (let f = -2; f <= 2; f++) {
    finPts.push(new THREE.Vector3(-0.16, 0.04 + f * 0.06, 0.205));
    finPts.push(new THREE.Vector3(0.16, 0.04 + f * 0.06, 0.205));
  }
  nozzleCarriage.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(finPts), pencilMat));

  // Tapered brass nozzle tip (rendered in black architectural wireframe)
  const coneGeo = new THREE.ConeGeometry(0.08, 0.2, 4);
  coneGeo.rotateX(Math.PI);
  coneGeo.rotateY(Math.PI / 4);
  const nozzleCone = new THREE.LineSegments(new THREE.EdgesGeometry(coneGeo), inkMat);
  nozzleCone.position.set(0, -0.27, 0.05);
  nozzleCarriage.add(nozzleCone);

  xRailGroup.add(nozzleCarriage);
  group.add(xRailGroup);

  // Dynamic filament strand connecting rotating spool to moving extruder head
  const strandCurvePts = new Array(16).fill(0).map(() => new THREE.Vector3());
  const strandGeo = new THREE.BufferGeometry().setFromPoints(strandCurvePts);
  const strandLine = new THREE.Line(strandGeo, pencilMat);
  group.add(strandLine);

  // 5. Sketched Wireframe 3D Model Contour in Preparation (on the build plate)
  const prepModelGroup = new THREE.Group();
  prepModelGroup.position.set(0, -0.82, 0.05);

  // Outer architectural bounding wireframe + 3x3 subdivision construction lines
  const boundGeo = new THREE.BoxGeometry(1.42, 1.42, 1.42);
  prepModelGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(boundGeo), inkMat));

  // Internal 3x3 Rubik's Cube slice guide planes (sketch construction lines)
  const slicePts: THREE.Vector3[] = [];
  const h = 0.71;
  [-0.236, 0.236].forEach((s) => {
    // Horizontal slice loops
    slicePts.push(
      new THREE.Vector3(-h, s, -h),
      new THREE.Vector3(h, s, -h),
      new THREE.Vector3(h, s, -h),
      new THREE.Vector3(h, s, h),
      new THREE.Vector3(h, s, h),
      new THREE.Vector3(-h, s, h),
      new THREE.Vector3(-h, s, h),
      new THREE.Vector3(-h, s, -h)
    );
    // Vertical X loops
    slicePts.push(
      new THREE.Vector3(s, -h, -h),
      new THREE.Vector3(s, h, -h),
      new THREE.Vector3(s, h, -h),
      new THREE.Vector3(s, h, h),
      new THREE.Vector3(s, h, h),
      new THREE.Vector3(s, -h, h)
    );
    // Vertical Z loops
    slicePts.push(
      new THREE.Vector3(-h, -h, s),
      new THREE.Vector3(-h, h, s),
      new THREE.Vector3(-h, h, s),
      new THREE.Vector3(h, h, s),
      new THREE.Vector3(h, h, s),
      new THREE.Vector3(h, -h, s)
    );
  });
  // Architectural dimension extension ticks at corners
  [-0.95, 0.95].forEach((ext) => {
    slicePts.push(new THREE.Vector3(ext, -h, h), new THREE.Vector3(ext * 0.76, -h, h));
    slicePts.push(new THREE.Vector3(h, -h, ext), new THREE.Vector3(h, -h, ext * 0.76));
  });
  prepModelGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(slicePts), pencilMat));

  // Active nozzle raster infill lines inside the model-in-preparation
  const activeInfillGroup = new THREE.Group();
  const infillPts: THREE.Vector3[] = [];
  for (let r = -5; r <= 5; r++) {
    const z = r * 0.12;
    infillPts.push(new THREE.Vector3(-0.66, 0, z), new THREE.Vector3(0.66, 0, z));
  }
  activeInfillGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(infillPts), inkMat));
  prepModelGroup.add(activeInfillGroup);

  group.add(prepModelGroup);

  function update(time: number, visibility: number) {
    group.visible = visibility > 0.01;
    if (!group.visible) return;

    inkMat.opacity = 0.88 * visibility;
    pencilMat.opacity = 0.52 * visibility;
    paperMat.opacity = 0.9 * visibility;

    // Continuous filament spool rotation
    spoolGroup.rotation.z = -time * 1.15;

    // Print head sweeps back and forth in layered raster passes over the model-in-preparation
    const cycle = (time * 0.42) % 1; // 0..1 vertical build cycle
    const layerY = -1.16 + cycle * 1.05; // rises layer by layer across the wireframe cube
    const nozzleX = Math.sin(time * 3.8) * 0.68;
    const nozzleZ = Math.cos(time * 1.9) * 0.28 + 0.05;

    xRailGroup.position.y = layerY + 0.37;
    nozzleCarriage.position.set(nozzleX, 0, nozzleZ);

    // Active infill plane tracks current nozzle height inside the wireframe model
    activeInfillGroup.position.y = layerY - prepModelGroup.position.y;

    // Subtle slow architectural turntable breath on the wireframe model
    prepModelGroup.rotation.y = Math.sin(time * 0.35) * 0.08;

    // Update curved filament feed line from spool (0.58, 2.72, -0.14) to extruder top
    const start = new THREE.Vector3(0.54, 2.68, -0.1);
    const mid1 = new THREE.Vector3(0.2 + nozzleX * 0.3, 2.15, 0.05);
    const mid2 = new THREE.Vector3(nozzleX * 0.8, layerY + 1.15, nozzleZ);
    const end = new THREE.Vector3(nozzleX, layerY + 0.62, nozzleZ + 0.04);
    const curve = new THREE.CubicBezierCurve3(start, mid1, mid2, end);
    const pts = curve.getPoints(15);
    const posAttr = strandGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pts.length; i++) {
      posAttr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
    }
    posAttr.needsUpdate = true;
  }

  function dispose() {
    inkMat.dispose();
    pencilMat.dispose();
    paperMat.dispose();
    plateGridGeo.dispose();
    strandGeo.dispose();
  }

  return { group, update, dispose };
}

/**
 * Section 3: 3D Architectural Wireframe Handheld Finishing Tools (NO HUMAN HANDS!)
 * - Precision Sanding Block oscillating over the top face
 * - Fine Needle File / Polishing Stick deburring the front-right bevel edge
 */
export interface FinishingToolsRig {
  group: THREE.Group;
  update: (time: number, visibility: number, sandingProgress: number) => void;
  dispose: () => void;
}

export function createFinishingToolsRig(): FinishingToolsRig {
  const group = new THREE.Group();

  const inkMat = new THREE.LineBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0,
  });
  const pencilMat = new THREE.LineBasicMaterial({
    color: 0x7a7a7a,
    transparent: true,
    opacity: 0,
  });
  const paperMat = new THREE.MeshBasicMaterial({
    color: 0xfafafa,
    transparent: true,
    opacity: 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  // Tool 1: Handheld Precision Sanding Block (No hands, pure architectural tool)
  const sandingBlock = new THREE.Group();
  const blockMain = wireBox(1.25, 0.32, 0.58, inkMat, paperMat);
  sandingBlock.add(blockMain);

  // Clamped abrasive sandpaper pad beneath block + grit cross-hatch
  const padBox = wireBox(1.3, 0.06, 0.61, inkMat, paperMat);
  padBox.position.y = -0.19;
  sandingBlock.add(padBox);

  // Ergonomic side grip groove lines on the sanding block
  const groovePts: THREE.Vector3[] = [
    new THREE.Vector3(-0.58, 0.02, 0.295),
    new THREE.Vector3(0.58, 0.02, 0.295),
    new THREE.Vector3(-0.58, -0.05, 0.295),
    new THREE.Vector3(0.58, -0.05, 0.295),
  ];
  for (let g = -5; g <= 5; g++) {
    groovePts.push(
      new THREE.Vector3(g * 0.11, -0.222, -0.28),
      new THREE.Vector3(g * 0.11 + 0.05, -0.222, 0.28)
    );
  }
  sandingBlock.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(groovePts), pencilMat));
  group.add(sandingBlock);

  // Tool 2: Fine Needle File / Deburring Polishing Stick (No hands!)
  const needleFile = new THREE.Group();
  // Tapered flat file blade
  const blade = wireBox(1.15, 0.05, 0.14, inkMat, paperMat);
  blade.position.x = -0.35;
  needleFile.add(blade);

  // File teeth cross-strokes
  const teethPts: THREE.Vector3[] = [];
  for (let t = -8; t <= 2; t++) {
    const tx = t * 0.09 - 0.12;
    teethPts.push(new THREE.Vector3(tx, 0.028, -0.065), new THREE.Vector3(tx + 0.04, 0.028, 0.065));
  }
  needleFile.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(teethPts), pencilMat));

  // Machinist knurled cylindrical handle (octagonal architectural wireframe)
  const handleGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.75, 8);
  handleGeo.rotateZ(Math.PI / 2);
  const handleMesh = new THREE.Mesh(handleGeo, paperMat);
  handleMesh.position.x = 0.62;
  needleFile.add(handleMesh);
  const handleLines = new THREE.LineSegments(new THREE.EdgesGeometry(handleGeo, 15), inkMat);
  handleLines.position.x = 0.62;
  needleFile.add(handleLines);
  group.add(needleFile);

  // Architectural reciprocating motion guide vectors
  const guidePts = [
    new THREE.Vector3(-1.25, 1.82, 0.35),
    new THREE.Vector3(1.25, 1.82, -0.35),
    new THREE.Vector3(1.15, 0.45, 1.45),
    new THREE.Vector3(1.75, 1.15, 0.65),
  ];
  const guideLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(guidePts), pencilMat);
  group.add(guideLines);

  function update(time: number, visibility: number, sandingProgress: number) {
    group.visible = visibility > 0.01;
    if (!group.visible) return;

    inkMat.opacity = 0.94 * visibility;
    pencilMat.opacity = 0.56 * visibility;
    paperMat.opacity = 0.93 * visibility;

    // Rhythmic manual sanding reciprocation across top cubies
    const stroke1 = Math.sin(time * 4.6 + sandingProgress * 4.0);
    sandingBlock.position.set(stroke1 * 0.62, 1.72, -stroke1 * 0.24 + 0.12);
    sandingBlock.rotation.set(0.06, 0.36, -0.05);

    // Rhythmic deburring file stroke along front-right edge chamfer
    const stroke2 = Math.cos(time * 5.2 + sandingProgress * 5.0);
    needleFile.position.set(1.42 + stroke2 * 0.22, 0.72 + stroke2 * 0.28, 1.02 - stroke2 * 0.25);
    needleFile.rotation.set(0.28, -0.62, 0.52);
  }

  function dispose() {
    inkMat.dispose();
    pencilMat.dispose();
    paperMat.dispose();
  }

  return { group, update, dispose };
}
