import * as THREE from 'three';
import { STAGE_CONSTANTS } from './UnifiedStageGrid';
import { createStrataWordmark3D, StrataWordmarkHandle } from './StrataWordmark3D';

export interface HeroPrinterHandle {
  group: THREE.Group;
  wordmark: StrataWordmarkHandle;
  update: (timeSec: number, printElapsedSec: number) => void;
}

// Architectural drafting graphite gray (#8F8F8F) for supporting printer hardware
// so the high-contrast #111111 STRATA 3D wordmark commands immediate figure-ground focus.
const PRINTER_LINE_COLOR = 0x8f8f8f;
const PRINTER_SUBTLE_COLOR = 0xa0a0a0;
const NOZZLE_ACCENT_COLOR = 0x5c5c5c;

function makeArchBox(
  w: number,
  h: number,
  d: number,
  lineColor = PRINTER_LINE_COLOR,
  inkOpacity = 0.85
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, h, d);

  const fillMat = new THREE.MeshBasicMaterial({
    color: 0xfafafa,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const mesh = new THREE.Mesh(geo, fillMat);
  g.add(mesh);

  const edges = new THREE.EdgesGeometry(geo, 15);
  const lineMat = new THREE.LineBasicMaterial({
    color: lineColor,
    transparent: true,
    opacity: inkOpacity,
  });
  g.add(new THREE.LineSegments(edges, lineMat));
  return g;
}

function makeArchCylinder(
  rTop: number,
  rBot: number,
  h: number,
  radialSegs = 24,
  lineColor = PRINTER_LINE_COLOR,
  inkOpacity = 0.82
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, radialSegs);

  const fillMat = new THREE.MeshBasicMaterial({
    color: 0xfafafa,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  g.add(new THREE.Mesh(geo, fillMat));

  const edges = new THREE.EdgesGeometry(geo, 22);
  const lineMat = new THREE.LineBasicMaterial({
    color: lineColor,
    transparent: true,
    opacity: inkOpacity,
  });
  g.add(new THREE.LineSegments(edges, lineMat));
  return g;
}

export function createHeroPrinterGroup(): HeroPrinterHandle {
  const outerGroup = new THREE.Group();
  outerGroup.name = 'HeroDesktopPrinterRoot';

  // Inner assembly scaled to 82% and elevated slightly so the sub-heading sits snugly right below the base plate
  const group = new THREE.Group();
  group.scale.setScalar(0.82);
  group.position.set(0, 0.22, 0);
  outerGroup.add(group);

  const floorY = STAGE_CONSTANTS.FLOOR_Y; // -2.35 local -> world bottom sits cleanly at -2.35 * 0.82 + 0.22 = -1.71
  const baseChassisY = floorY + 0.14;
  const buildPlateTopY = floorY + 0.33;
  const portalHalfW = 2.92;
  const topBeamY = 1.08;
  const colHeight = topBeamY - (floorY + 0.24);

  // 1. Base Chassis & Leveled Precision Build Plate (Graphite sketch lines #8F8F8F)
  const chassis = makeArchBox(6.2, 0.22, 2.25, PRINTER_LINE_COLOR, 0.85);
  chassis.position.set(0, baseChassisY, 0);
  group.add(chassis);

  const footOffsets = [
    [-2.8, -0.92],
    [2.8, -0.92],
    [-2.8, 0.92],
    [2.8, 0.92],
  ];
  for (const [fx, fz] of footOffsets) {
    const foot = makeArchBox(0.32, 0.06, 0.28, PRINTER_SUBTLE_COLOR, 0.78);
    foot.position.set(fx, floorY + 0.03, fz);
    group.add(foot);
  }

  const buildPlate = makeArchBox(5.1, 0.08, 1.68, PRINTER_LINE_COLOR, 0.88);
  buildPlate.position.set(0, buildPlateTopY - 0.04, 0);
  group.add(buildPlate);

  // Subtle registration calibration grid lines on top of the build plate
  const plateTicksPos: number[] = [];
  for (let i = -5; i <= 5; i++) {
    const tx = i * 0.45;
    plateTicksPos.push(tx, buildPlateTopY + 0.002, -0.76, tx, buildPlateTopY + 0.002, 0.76);
  }
  plateTicksPos.push(-2.42, buildPlateTopY + 0.002, 0, 2.42, buildPlateTopY + 0.002, 0);
  const plateTickGeo = new THREE.BufferGeometry();
  plateTickGeo.setAttribute('position', new THREE.Float32BufferAttribute(plateTicksPos, 3));
  const plateTicks = new THREE.LineSegments(
    plateTickGeo,
    new THREE.LineBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.65 })
  );
  group.add(plateTicks);

  // 2. Vertical Z-Columns & Lead Screws (Graphite sketch lines)
  const colCenterY = floorY + 0.24 + colHeight * 0.5;
  const leftCol = makeArchBox(0.17, colHeight, 0.21, PRINTER_LINE_COLOR, 0.82);
  leftCol.position.set(-portalHalfW, colCenterY, 0);
  group.add(leftCol);

  const rightCol = makeArchBox(0.17, colHeight, 0.21, PRINTER_LINE_COLOR, 0.82);
  rightCol.position.set(portalHalfW, colCenterY, 0);
  group.add(rightCol);

  const leadGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-portalHalfW + 0.15, floorY + 0.26, 0),
    new THREE.Vector3(-portalHalfW + 0.15, topBeamY, 0),
    new THREE.Vector3(portalHalfW - 0.15, floorY + 0.26, 0),
    new THREE.Vector3(portalHalfW - 0.15, topBeamY, 0),
  ]);
  group.add(
    new THREE.LineSegments(
      leadGeo,
      new THREE.LineBasicMaterial({ color: PRINTER_SUBTLE_COLOR, transparent: true, opacity: 0.6 })
    )
  );

  // 3. Top Portal Bridge Beam
  const topBeam = makeArchBox(portalHalfW * 2 + 0.34, 0.17, 0.24, PRINTER_LINE_COLOR, 0.85);
  topBeam.position.set(0, topBeamY + 0.085, 0);
  group.add(topBeam);

  // 4. Spool Holder Bracket & Spinning Top Filament Spool (Graphite sketch lines)
  const spoolCenter = new THREE.Vector3(0, topBeamY + 0.74, -0.14);
  const spoolRadius = 0.42;
  const coilRadius = 0.31;

  const bracketGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.32, topBeamY + 0.17, -0.14),
    new THREE.Vector3(-0.08, spoolCenter.y, -0.14),
    new THREE.Vector3(0.32, topBeamY + 0.17, -0.14),
    new THREE.Vector3(0.08, spoolCenter.y, -0.14),
  ]);
  group.add(
    new THREE.LineSegments(
      bracketGeo,
      new THREE.LineBasicMaterial({ color: PRINTER_LINE_COLOR, transparent: true, opacity: 0.82 })
    )
  );

  const spoolSpinner = new THREE.Group();
  spoolSpinner.position.copy(spoolCenter);

  const frontFlange = makeArchCylinder(spoolRadius, spoolRadius, 0.03, 28, PRINTER_LINE_COLOR, 0.85);
  frontFlange.rotation.x = Math.PI / 2;
  frontFlange.position.z = 0.08;
  spoolSpinner.add(frontFlange);

  const backFlange = makeArchCylinder(spoolRadius, spoolRadius, 0.03, 28, PRINTER_SUBTLE_COLOR, 0.72);
  backFlange.rotation.x = Math.PI / 2;
  backFlange.position.z = -0.08;
  spoolSpinner.add(backFlange);

  const filamentCore = makeArchCylinder(coilRadius, coilRadius, 0.13, 24, PRINTER_SUBTLE_COLOR, 0.7);
  filamentCore.rotation.x = Math.PI / 2;
  spoolSpinner.add(filamentCore);

  const spokePts: THREE.Vector3[] = [];
  for (let s = 0; s < 6; s++) {
    const a = (s * Math.PI) / 3;
    spokePts.push(
      new THREE.Vector3(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.098),
      new THREE.Vector3(Math.cos(a) * (spoolRadius - 0.03), Math.sin(a) * (spoolRadius - 0.03), 0.098)
    );
  }
  const spokeGeo = new THREE.BufferGeometry().setFromPoints(spokePts);
  spoolSpinner.add(
    new THREE.LineSegments(
      spokeGeo,
      new THREE.LineBasicMaterial({ color: PRINTER_LINE_COLOR, transparent: true, opacity: 0.82 })
    )
  );
  group.add(spoolSpinner);

  // 5. PRIMARY VISUAL FOCUS: High-contrast #111111 Dimensional 3D "STRATA" Studio Wordmark!
  const wordmark = createStrataWordmark3D(1.0);
  wordmark.group.position.set(0, buildPlateTopY + 0.006, 0.05);
  wordmark.setPrintProgress(0);
  group.add(wordmark.group);

  // 6. Moving X-Gantry Rail & Extruder Print Head (Graphite sketch lines)
  const xGantryGroup = new THREE.Group();
  const xRail = makeArchBox(portalHalfW * 2 - 0.2, 0.08, 0.09, PRINTER_SUBTLE_COLOR, 0.75);
  xGantryGroup.add(xRail);

  const leftCarriage = makeArchBox(0.22, 0.2, 0.24, PRINTER_LINE_COLOR, 0.82);
  leftCarriage.position.set(-portalHalfW, 0, 0);
  xGantryGroup.add(leftCarriage);

  const rightCarriage = makeArchBox(0.22, 0.2, 0.24, PRINTER_LINE_COLOR, 0.82);
  rightCarriage.position.set(portalHalfW, 0, 0);
  xGantryGroup.add(rightCarriage);
  group.add(xGantryGroup);

  const printHeadGroup = new THREE.Group();
  const extruderBlock = makeArchBox(0.3, 0.32, 0.24, PRINTER_LINE_COLOR, 0.88);
  extruderBlock.position.set(0, 0.26, 0.04);
  printHeadGroup.add(extruderBlock);

  const finPts: THREE.Vector3[] = [];
  for (const fy of [0.18, 0.24, 0.3, 0.36]) {
    finPts.push(new THREE.Vector3(-0.12, fy, 0.162), new THREE.Vector3(0.12, fy, 0.162));
  }
  printHeadGroup.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(finPts),
      new THREE.LineBasicMaterial({ color: PRINTER_LINE_COLOR, transparent: true, opacity: 0.8 })
    )
  );

  const coupler = makeArchCylinder(0.036, 0.036, 0.08, 12, PRINTER_LINE_COLOR, 0.86);
  coupler.position.set(0, 0.46, 0.04);
  printHeadGroup.add(coupler);

  const nozzleCone = makeArchCylinder(0.052, 0.008, 0.1, 12, NOZZLE_ACCENT_COLOR, 0.92);
  nozzleCone.position.set(0, 0.05, 0.04);
  printHeadGroup.add(nozzleCone);

  group.add(printHeadGroup);

  // 7. Dynamically Connected 3D Filament Line (Graphite filament feeding nozzle)
  const FILAMENT_SEGS = 28;
  const filamentPositions = new Float32Array((FILAMENT_SEGS + 1) * 3);
  const filamentGeo = new THREE.BufferGeometry();
  filamentGeo.setAttribute('position', new THREE.BufferAttribute(filamentPositions, 3));
  const filamentLine = new THREE.Line(
    filamentGeo,
    new THREE.LineBasicMaterial({ color: 0x767676, transparent: true, opacity: 0.88 })
  );
  group.add(filamentLine);

  const spoolExit = new THREE.Vector3(spoolCenter.x + coilRadius, spoolCenter.y, spoolCenter.z + 0.02);
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const couplerWorld = new THREE.Vector3();

  const update = (timeSec: number, printElapsedSec: number) => {
    const printDuration = 2.45;
    const rawProg = Math.max(0, Math.min(1, printElapsedSec / printDuration));
    const printProg = rawProg < 1 ? rawProg : 1;
    wordmark.setPrintProgress(printProg);

    const halfSpan = wordmark.totalWidth * 0.52;
    let headX = 0;
    let headY = buildPlateTopY + 0.01;

    if (rawProg < 1) {
      const passes = 10;
      const passFloat = rawProg * passes;
      const passIdx = Math.floor(passFloat);
      const passFrac = passFloat - passIdx;
      const dir = passIdx % 2 === 0 ? 1 : -1;
      headX = dir === 1 ? -halfSpan + passFrac * (2 * halfSpan) : halfSpan - passFrac * (2 * halfSpan);
      headY = buildPlateTopY + 0.01 + rawProg * wordmark.totalHeight;

      spoolSpinner.rotation.z = -printElapsedSec * 3.4;
    } else {
      const postT = Math.min(1, (printElapsedSec - printDuration) / 0.65);
      const easeOut = 1 - Math.pow(1 - postT, 3);
      const endSweepX = halfSpan;
      const parkedX = 1.65 + Math.sin(timeSec * 0.7) * 0.08;
      const parkedY = 0.52;

      headX = endSweepX + (parkedX - endSweepX) * easeOut;
      headY = buildPlateTopY + wordmark.totalHeight + (parkedY - (buildPlateTopY + wordmark.totalHeight)) * easeOut;

      spoolSpinner.rotation.z = -printDuration * 3.4 - Math.sin(timeSec * 0.7) * 0.06;
    }

    printHeadGroup.position.set(headX, headY, 0);
    xGantryGroup.position.set(0, headY + 0.26, 0);

    couplerWorld.set(headX, headY + 0.5, 0.04);
    const dy = Math.max(0.35, spoolExit.y - couplerWorld.y);
    p1.set(spoolExit.x + 0.04, spoolExit.y - dy * 0.36, (spoolExit.z + couplerWorld.z) * 0.5);
    p2.set(couplerWorld.x, couplerWorld.y + dy * 0.38, couplerWorld.z);

    const posAttr = filamentGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i <= FILAMENT_SEGS; i++) {
      const t = i / FILAMENT_SEGS;
      const it = 1 - t;
      const b0 = it * it * it;
      const b1 = 3 * it * it * t;
      const b2 = 3 * it * t * t;
      const b3 = t * t * t;

      const x = b0 * spoolExit.x + b1 * p1.x + b2 * p2.x + b3 * couplerWorld.x;
      const y = b0 * spoolExit.y + b1 * p1.y + b2 * p2.y + b3 * couplerWorld.y;
      const z = b0 * spoolExit.z + b1 * p1.z + b2 * p2.z + b3 * couplerWorld.z;
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  };

  return {
    group: outerGroup,
    wordmark,
    update,
  };
}
