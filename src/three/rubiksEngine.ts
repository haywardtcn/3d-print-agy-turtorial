import * as THREE from 'three';
import {
  createCubieBodyMaterial,
  createStickerMaterial,
} from './shaders';

export type AxisName = 'x' | 'y' | 'z';

export interface GridCoord {
  x: number; // -1 | 0 | 1
  y: number; // -1 | 0 | 1
  z: number; // -1 | 0 | 1
}

interface CubieUnit {
  index: number;
  homeGrid: GridCoord;
  logicalGrid: GridCoord;
  logicalQuat: THREE.Quaternion;
  kind: 'center' | 'edge' | 'corner';
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  internalPart: THREE.Group;
  dropSeed: number;
}

interface ActiveTwist {
  axis: AxisName;
  slice: number; // -1 | 0 | 1
  screenDir: THREE.Vector2;
  angle: number;
  targetAngle: number;
  snapping: boolean;
}

interface QueuedMove {
  axis: AxisName;
  slice: number;
  quarters: number;
}

// Classic Rubik's Cube selective colors (strictly revealed ONLY when uColorMix > 0 in Sections 3, 4, 5)
const RUBIK_FACE_COLORS = {
  px: '#D62828', // Right: Red
  nx: '#EA6A15', // Left: Orange
  py: '#F6F6F3', // Up: White
  ny: '#E8BE14', // Down: Yellow
  pz: '#1B5FD6', // Front: Blue
  nz: '#1E8C4C', // Back: Green
} as const;

const CUBIE_SIZE = 0.76;
const CUBIE_PITCH = 0.80;
const HALF_PI = Math.PI / 2;

const AXIS_VECTORS: Record<AxisName, THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

function rotateGridCoord(coord: GridCoord, axis: AxisName, quarters: number): GridCoord {
  const q = ((quarters % 4) + 4) % 4;
  let { x, y, z } = coord;
  for (let i = 0; i < q; i++) {
    if (axis === 'x') {
      // +90 deg around +X: (y, z) -> (-z, y)
      const ny = -z;
      const nz = y;
      y = ny;
      z = nz;
    } else if (axis === 'y') {
      // +90 deg around +Y: (x, z) -> (z, -x)
      const nx = z;
      const nz = -x;
      x = nx;
      z = nz;
    } else {
      // +90 deg around +Z: (x, y) -> (-y, x)
      const nx = -y;
      const ny = x;
      x = nx;
      y = ny;
    }
  }
  return {
    x: Math.round(x),
    y: Math.round(y),
    z: Math.round(z),
  };
}

export interface RubiksEngine {
  rootGroup: THREE.Group;
  setShaderState: (params: {
    buildProgress: number;
    layerStriation: number;
    colorMix: number;
    opacity: number;
    time: number;
  }) => void;
  setAssemblyState: (params: {
    explodeFactor: number;
    dropProgress: number; // 1 = settled, 0 = elevated pre-drop
    interactive: boolean;
  }) => void;
  setOrbitPose: (pitch: number, yaw: number, blendUserOrbit: number) => void;
  resetUserOrbit: () => void;
  scramble: () => void;
  resetCube: () => void;
  update: (dt: number) => void;
  attachPointerEvents: (
    domElement: HTMLElement,
    camera: THREE.Camera,
    onInteract?: (kind: 'twist' | 'orbit') => void
  ) => () => void;
  isHoveringCube: () => boolean;
  dispose: () => void;
}

export function createRubiksEngine(): RubiksEngine {
  const rootGroup = new THREE.Group();

  // Shared custom GLSL materials so uniform updates each frame are O(1) fast!
  const bodyMaterial = createCubieBodyMaterial();
  const stickerMaterials = {
    px: createStickerMaterial(RUBIK_FACE_COLORS.px),
    nx: createStickerMaterial(RUBIK_FACE_COLORS.nx),
    py: createStickerMaterial(RUBIK_FACE_COLORS.py),
    ny: createStickerMaterial(RUBIK_FACE_COLORS.ny),
    pz: createStickerMaterial(RUBIK_FACE_COLORS.pz),
    nz: createStickerMaterial(RUBIK_FACE_COLORS.nz),
  };

  const wireInkMat = new THREE.LineBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.92,
  });
  const wireSubtleMat = new THREE.LineBasicMaterial({
    color: 0x6e6e6e,
    transparent: true,
    opacity: 0.55,
  });
  const guideDashMat = new THREE.LineBasicMaterial({
    color: 0x9a9a9a,
    transparent: true,
    opacity: 0.0,
  });

  // 1. Central 6-Axis Mechanical Spider Core (visible in exploded micro-gap view)
  const coreGroup = new THREE.Group();
  const corePaperMat = new THREE.MeshBasicMaterial({
    color: 0xf4f4f2,
    transparent: true,
    opacity: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const shaftGeoX = new THREE.CylinderGeometry(0.085, 0.085, 1.48, 8);
  shaftGeoX.rotateZ(HALF_PI);
  const shaftGeoY = new THREE.CylinderGeometry(0.085, 0.085, 1.48, 8);
  const shaftGeoZ = new THREE.CylinderGeometry(0.085, 0.085, 1.48, 8);
  shaftGeoZ.rotateX(HALF_PI);

  [shaftGeoX, shaftGeoY, shaftGeoZ].forEach((geo) => {
    coreGroup.add(new THREE.Mesh(geo, corePaperMat));
    coreGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 18), wireInkMat));
  });

  const centerHubGeo = new THREE.OctahedronGeometry(0.26, 0);
  coreGroup.add(new THREE.Mesh(centerHubGeo, corePaperMat));
  coreGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(centerHubGeo), wireInkMat));
  rootGroup.add(coreGroup);

  // Radial architectural projection datum hairlines (shown when exploded)
  const datumPts: THREE.Vector3[] = [
    new THREE.Vector3(-2.35, 0, 0),
    new THREE.Vector3(2.35, 0, 0),
    new THREE.Vector3(0, -2.35, 0),
    new THREE.Vector3(0, 2.35, 0),
    new THREE.Vector3(0, 0, -2.35),
    new THREE.Vector3(0, 0, 2.35),
  ];
  const datumLines = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(datumPts),
    guideDashMat
  );
  rootGroup.add(datumLines);

  // 2. Build 26 Distinct Precision Cubies (6 Center Caps, 12 Edge Cubies, 8 Corner Cubies)
  const bodyGeo = new THREE.BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);
  const bodyEdgesGeo = new THREE.EdgesGeometry(bodyGeo);

  // Inset bevel frame on each cubie face for architectural precision detail
  const tileGeo = new THREE.BoxGeometry(0.62, 0.62, 0.024);
  const tileEdgesGeo = new THREE.EdgesGeometry(tileGeo);

  // Hit-test invisible mesh geometry (slightly tighter to avoid accidental edge overlap)
  const hitGeo = new THREE.BoxGeometry(CUBIE_PITCH * 0.98, CUBIE_PITCH * 0.98, CUBIE_PITCH * 0.98);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const cubies: CubieUnit[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  let idx = 0;
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        if (ix === 0 && iy === 0 && iz === 0) continue;

        const manhattan = Math.abs(ix) + Math.abs(iy) + Math.abs(iz);
        const kind: CubieUnit['kind'] =
          manhattan === 1 ? 'center' : manhattan === 2 ? 'edge' : 'corner';

        const cubieGroup = new THREE.Group();

        // Main cubie body + crisp wireframe
        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMaterial);
        cubieGroup.add(bodyMesh);

        const bodyWire = new THREE.LineSegments(bodyEdgesGeo, wireInkMat);
        cubieGroup.add(bodyWire);

        // Internal mechanical locking feature (stems, torpedo tabs, corner stalks) visible in exploded view
        const internalPart = new THREE.Group();
        const inwardDir = new THREE.Vector3(-ix, -iy, -iz).normalize();
        if (kind === 'center') {
          const stemGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.34, 8);
          // Align cylinder Y axis along inwardDir
          const qAlign = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            inwardDir
          );
          stemGeo.applyQuaternion(qAlign);
          stemGeo.translate(inwardDir.x * 0.44, inwardDir.y * 0.44, inwardDir.z * 0.44);
          internalPart.add(new THREE.Mesh(stemGeo, bodyMaterial));
          internalPart.add(new THREE.LineSegments(new THREE.EdgesGeometry(stemGeo, 15), wireSubtleMat));
        } else if (kind === 'edge') {
          const tabGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
          tabGeo.translate(inwardDir.x * 0.41, inwardDir.y * 0.41, inwardDir.z * 0.41);
          internalPart.add(new THREE.Mesh(tabGeo, bodyMaterial));
          internalPart.add(new THREE.LineSegments(new THREE.EdgesGeometry(tabGeo), wireSubtleMat));
        } else {
          const stalkGeo = new THREE.BoxGeometry(0.19, 0.19, 0.19);
          stalkGeo.translate(inwardDir.x * 0.44, inwardDir.y * 0.44, inwardDir.z * 0.44);
          internalPart.add(new THREE.Mesh(stalkGeo, bodyMaterial));
          internalPart.add(new THREE.LineSegments(new THREE.EdgesGeometry(stalkGeo), wireSubtleMat));
        }
        cubieGroup.add(internalPart);

        // Add precision face tiles on outward-facing directions
        const offset = CUBIE_SIZE / 2 + 0.011;
        const addFaceTile = (
          mat: THREE.ShaderMaterial,
          px: number,
          py: number,
          pz: number,
          rx: number,
          ry: number
        ) => {
          const tileGroup = new THREE.Group();
          const tileMesh = new THREE.Mesh(tileGeo, mat);
          const tileWire = new THREE.LineSegments(tileEdgesGeo, wireInkMat);
          tileGroup.add(tileMesh);
          tileGroup.add(tileWire);
          tileGroup.position.set(px, py, pz);
          tileGroup.rotation.set(rx, ry, 0);
          cubieGroup.add(tileGroup);
        };

        if (ix === 1) addFaceTile(stickerMaterials.px, offset, 0, 0, 0, HALF_PI);
        if (ix === -1) addFaceTile(stickerMaterials.nx, -offset, 0, 0, 0, -HALF_PI);
        if (iy === 1) addFaceTile(stickerMaterials.py, 0, offset, 0, -HALF_PI, 0);
        if (iy === -1) addFaceTile(stickerMaterials.ny, 0, -offset, 0, HALF_PI, 0);
        if (iz === 1) addFaceTile(stickerMaterials.pz, 0, 0, offset, 0, 0);
        if (iz === -1) addFaceTile(stickerMaterials.nz, 0, 0, -offset, 0, Math.PI);

        // Raycast hit box
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.userData.cubieIndex = idx;
        cubieGroup.add(hitMesh);
        hitMeshes.push(hitMesh);

        rootGroup.add(cubieGroup);

        // Deterministic staggered drop order: bottom layer (iy=-1) lands first, top layer (iy=+1) lands last
        const layerRank = (iy + 1) * 0.24; // 0, 0.24, 0.48
        const radialRank = (Math.abs(ix) + Math.abs(iz)) * 0.075;
        const dropSeed = Math.min(0.66, layerRank + radialRank);

        cubies.push({
          index: idx,
          homeGrid: { x: ix, y: iy, z: iz },
          logicalGrid: { x: ix, y: iy, z: iz },
          logicalQuat: new THREE.Quaternion(),
          kind,
          group: cubieGroup,
          hitMesh,
          internalPart,
          dropSeed,
        });
        idx++;
      }
    }
  }

  // Dynamic state
  let explodeFactor = 0.42;
  let dropProgress = 1.0;
  let interactive = false;
  let hoveringCube = false;

  // Base choreography pose vs user interactive orbit offset
  let basePitch = 0.45;
  let baseYaw = -0.68;
  let userPitch = 0;
  let userYaw = 0;
  let targetUserPitch = 0;
  let targetUserYaw = 0;
  let userOrbitWeight = 0;

  let activeTwist: ActiveTwist | null = null;
  const moveQueue: QueuedMove[] = [];

  function setShaderState(params: {
    buildProgress: number;
    layerStriation: number;
    colorMix: number;
    opacity: number;
    time: number;
  }) {
    const allMats = [
      bodyMaterial,
      stickerMaterials.px,
      stickerMaterials.nx,
      stickerMaterials.py,
      stickerMaterials.ny,
      stickerMaterials.pz,
      stickerMaterials.nz,
    ];
    for (const mat of allMats) {
      mat.uniforms.uBuildProgress.value = params.buildProgress;
      mat.uniforms.uLayerStriation.value = params.layerStriation;
      mat.uniforms.uColorMix.value = params.colorMix;
      mat.uniforms.uOpacity.value = params.opacity;
      mat.uniforms.uTime.value = params.time;
    }

    const wireVis = params.buildProgress > 0.02 ? params.opacity : 0;
    wireInkMat.opacity = 0.92 * wireVis;
    wireSubtleMat.opacity = 0.55 * wireVis * Math.min(1, explodeFactor * 3.0);
    corePaperMat.opacity = 0.94 * wireVis;
  }

  function setAssemblyState(params: {
    explodeFactor: number;
    dropProgress: number;
    interactive: boolean;
  }) {
    explodeFactor = params.explodeFactor;
    dropProgress = params.dropProgress;
    interactive = params.interactive;

    const showInternals = explodeFactor > 0.04;
    coreGroup.visible = showInternals;
    datumLines.visible = showInternals;
    guideDashMat.opacity = Math.min(0.45, explodeFactor * 1.1);
    for (const c of cubies) {
      c.internalPart.visible = showInternals;
    }
  }

  function setOrbitPose(pitch: number, yaw: number, blendUserOrbit: number) {
    basePitch = pitch;
    baseYaw = yaw;
    userOrbitWeight = blendUserOrbit;
  }

  function resetUserOrbit() {
    targetUserPitch = 0;
    targetUserYaw = 0;
  }

  function commitTwist(axis: AxisName, slice: number, quarters: number) {
    const normQ = ((quarters % 4) + 4) % 4;
    if (normQ === 0) return;

    const rotQuat = new THREE.Quaternion().setFromAxisAngle(
      AXIS_VECTORS[axis],
      quarters * HALF_PI
    );

    for (const cubie of cubies) {
      if (cubie.logicalGrid[axis] === slice) {
        cubie.logicalGrid = rotateGridCoord(cubie.logicalGrid, axis, quarters);
        cubie.logicalQuat.premultiply(rotQuat).normalize();
      }
    }
  }

  function scramble() {
    if (activeTwist || moveQueue.length > 0) return;
    const axes: AxisName[] = ['x', 'y', 'z'];
    const slices = [-1, 0, 1];
    let lastAxis: AxisName | null = null;
    for (let i = 0; i < 10; i++) {
      const availAxes = axes.filter((a) => a !== lastAxis);
      const axis = availAxes[Math.floor(Math.random() * availAxes.length)];
      const slice = slices[Math.floor(Math.random() * slices.length)];
      const quarters = Math.random() > 0.5 ? 1 : -1;
      moveQueue.push({ axis, slice, quarters });
      lastAxis = axis;
    }
  }

  function resetCube() {
    moveQueue.length = 0;
    activeTwist = null;
    for (const cubie of cubies) {
      cubie.logicalGrid = { ...cubie.homeGrid };
      cubie.logicalQuat.identity();
    }
    targetUserPitch = 0;
    targetUserYaw = 0;
  }

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const twistQuat = new THREE.Quaternion();
  const eulerPose = new THREE.Euler(0, 0, 0, 'YXZ');

  function update(dt: number) {
    // Smoothly damp user orbit offsets
    const damp = 1 - Math.exp(-10 * dt);
    userPitch += (targetUserPitch - userPitch) * damp;
    userYaw += (targetUserYaw - userYaw) * damp;

    const finalPitch = basePitch + userPitch * userOrbitWeight;
    const finalYaw = baseYaw + userYaw * userOrbitWeight;
    eulerPose.set(finalPitch, finalYaw, 0, 'YXZ');
    rootGroup.quaternion.setFromEuler(eulerPose);

    // Process queued scramble moves smoothly
    if (!activeTwist && moveQueue.length > 0) {
      const next = moveQueue.shift()!;
      activeTwist = {
        axis: next.axis,
        slice: next.slice,
        screenDir: new THREE.Vector2(1, 0),
        angle: 0,
        targetAngle: next.quarters * HALF_PI,
        snapping: true,
      };
    }

    // Advance snapping slice twist animation
    if (activeTwist && activeTwist.snapping) {
      const speed = moveQueue.length > 0 ? 22 : 16;
      const snapLerp = 1 - Math.exp(-speed * dt);
      activeTwist.angle += (activeTwist.targetAngle - activeTwist.angle) * snapLerp;

      if (Math.abs(activeTwist.targetAngle - activeTwist.angle) < 0.006) {
        const quarters = Math.round(activeTwist.targetAngle / HALF_PI);
        commitTwist(activeTwist.axis, activeTwist.slice, quarters);
        activeTwist = null;
      }
    }

    // Update every cubie's exact 3D position & quaternion
    const pitchSpacing = CUBIE_PITCH * (1 + explodeFactor);
    for (const cubie of cubies) {
      const { x, y, z } = cubie.logicalGrid;
      tmpPos.set(x * pitchSpacing, y * pitchSpacing, z * pitchSpacing);

      // Extra architectural micro-separation on center caps when exploded
      if (explodeFactor > 0.001 && cubie.kind === 'center') {
        tmpPos.x += x * explodeFactor * 0.28;
        tmpPos.y += y * explodeFactor * 0.28;
        tmpPos.z += z * explodeFactor * 0.28;
      }

      // Staggered physical gravity drop & crisp mechanical snap when entering Section 4
      if (dropProgress < 0.999) {
        const localT = THREE.MathUtils.clamp(
          (dropProgress - cubie.dropSeed) / (1 - cubie.dropSeed),
          0,
          1
        );
        // Physical accelerated fall with slight damped contact rebound
        let heightOffset = 0;
        if (localT < 0.78) {
          const fallNorm = localT / 0.78;
          heightOffset = (1 - fallNorm * fallNorm) * 2.35;
        } else {
          // Subtle crisp damped settle bounce (max 0.075 amplitude)
          const bNorm = (localT - 0.78) / 0.22;
          heightOffset = Math.sin(bNorm * Math.PI) * 0.075 * (1 - bNorm);
        }
        tmpPos.y += heightOffset;
      }

      tmpQuat.copy(cubie.logicalQuat);

      // Apply live or snapping slice rotation
      if (activeTwist && cubie.logicalGrid[activeTwist.axis] === activeTwist.slice) {
        const axisVec = AXIS_VECTORS[activeTwist.axis];
        tmpPos.applyAxisAngle(axisVec, activeTwist.angle);
        twistQuat.setFromAxisAngle(axisVec, activeTwist.angle);
        tmpQuat.premultiply(twistQuat);
      }

      cubie.group.position.copy(tmpPos);
      cubie.group.quaternion.copy(tmpQuat);
    }
  }

  function attachPointerEvents(
    domElement: HTMLElement,
    camera: THREE.Camera,
    onInteract?: (kind: 'twist' | 'orbit') => void
  ) {
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    type DragMode = 'none' | 'orbit' | 'pending_slice' | 'twisting_slice';
    let dragMode: DragMode = 'none';
    let activePointerId: number | null = null;

    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let twistVelocity = 0;

    let pendingCubie: CubieUnit | null = null;
    let pendingHitWorld = new THREE.Vector3();
    let pendingFaceAxis: AxisName = 'z';
    let pendingFaceNormalLocal = new THREE.Vector3(0, 0, 1);

    function updateNdc(clientX: number, clientY: number) {
      const rect = domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function projectWorldToScreen(worldPt: THREE.Vector3): THREE.Vector2 {
      const rect = domElement.getBoundingClientRect();
      const projected = worldPt.clone().project(camera);
      return new THREE.Vector2(
        ((projected.x + 1) * 0.5) * rect.width,
        ((-projected.y + 1) * 0.5) * rect.height
      );
    }

    function handlePointerDown(e: PointerEvent) {
      if (!interactive) return;
      if (e.button !== 0) return;
      if (activeTwist && activeTwist.snapping) return;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);

      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      twistVelocity = 0;

      if (hits.length > 0 && hits[0].face) {
        const hit = hits[0];
        const cubieIdx = hit.object.userData.cubieIndex as number;
        pendingCubie = cubies[cubieIdx];
        pendingHitWorld.copy(hit.point);

        // Compute hit face normal in rootGroup's local coordinate system
        const worldNormal = hit.face!.normal
          .clone()
          .transformDirection(hit.object.matrixWorld)
          .normalize();
        const invRootQuat = rootGroup.quaternion.clone().invert();
        const localNormal = worldNormal.applyQuaternion(invRootQuat);

        // Snap to dominant principal cube face normal (+-X, +-Y, +-Z)
        const ax = Math.abs(localNormal.x);
        const ay = Math.abs(localNormal.y);
        const az = Math.abs(localNormal.z);
        if (ax >= ay && ax >= az) {
          pendingFaceAxis = 'x';
          pendingFaceNormalLocal.set(Math.sign(localNormal.x) || 1, 0, 0);
        } else if (ay >= ax && ay >= az) {
          pendingFaceAxis = 'y';
          pendingFaceNormalLocal.set(0, Math.sign(localNormal.y) || 1, 0);
        } else {
          pendingFaceAxis = 'z';
          pendingFaceNormalLocal.set(0, 0, Math.sign(localNormal.z) || 1);
        }

        dragMode = 'pending_slice';
        domElement.setPointerCapture(e.pointerId);
      } else {
        // On touch screens, let empty-space swipes scroll the page naturally
        if (e.pointerType === 'touch') {
          activePointerId = null;
          return;
        }
        dragMode = 'orbit';
        domElement.setPointerCapture(e.pointerId);
      }
    }

    function handlePointerMove(e: PointerEvent) {
      if (!interactive) {
        hoveringCube = false;
        return;
      }

      if (dragMode === 'none') {
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        hoveringCube = hits.length > 0;
        return;
      }

      if (e.pointerId !== activePointerId) return;

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (dragMode === 'orbit') {
        targetUserYaw += dx * 0.008;
        targetUserPitch = THREE.MathUtils.clamp(
          targetUserPitch + dy * 0.008,
          -1.12,
          1.12
        );
        if (Math.hypot(totalDx, totalDy) > 8) {
          onInteract?.('orbit');
        }
        return;
      }

      if (dragMode === 'pending_slice' && pendingCubie) {
        if (Math.hypot(totalDx, totalDy) < 7) return;

        // Candidate twist axes are the 2 axes perpendicular to pendingFaceAxis
        const allAxes: AxisName[] = ['x', 'y', 'z'];
        const candidates = allAxes.filter((a) => a !== pendingFaceAxis);

        const screenOrigin = projectWorldToScreen(pendingHitWorld);
        let bestAxis: AxisName = candidates[0];
        let bestScreenDir = new THREE.Vector2(1, 0);
        let bestScore = -1;

        for (const candAxis of candidates) {
          // Positive rotation around candAxis moves point on pendingFaceNormalLocal along (A x N)
          const tangentLocal = new THREE.Vector3().crossVectors(
            AXIS_VECTORS[candAxis],
            pendingFaceNormalLocal
          );
          const tangentWorld = tangentLocal
            .clone()
            .applyQuaternion(rootGroup.quaternion)
            .normalize();
          const displacedWorld = pendingHitWorld
            .clone()
            .addScaledVector(tangentWorld, 0.55);
          const screenTip = projectWorldToScreen(displacedWorld);
          const screenVec = screenTip.sub(screenOrigin);
          if (screenVec.lengthSq() < 0.0001) continue;
          screenVec.normalize();

          const score = Math.abs(totalDx * screenVec.x + totalDy * screenVec.y);
          if (score > bestScore) {
            bestScore = score;
            bestAxis = candAxis;
            bestScreenDir = screenVec;
          }
        }

        activeTwist = {
          axis: bestAxis,
          slice: pendingCubie.logicalGrid[bestAxis],
          screenDir: bestScreenDir,
          angle: 0,
          targetAngle: 0,
          snapping: false,
        };
        dragMode = 'twisting_slice';
        onInteract?.('twist');
      }

      if (dragMode === 'twisting_slice' && activeTwist) {
        const projectedPixels =
          totalDx * activeTwist.screenDir.x + totalDy * activeTwist.screenDir.y;
        const deltaPixels =
          dx * activeTwist.screenDir.x + dy * activeTwist.screenDir.y;
        twistVelocity = deltaPixels;
        activeTwist.angle = (projectedPixels / 105) * HALF_PI;
      }
    }

    function finishPointer(e: PointerEvent) {
      if (e.pointerId !== activePointerId) return;
      if (domElement.hasPointerCapture(e.pointerId)) {
        domElement.releasePointerCapture(e.pointerId);
      }

      if (dragMode === 'twisting_slice' && activeTwist) {
        let snapQuarters = Math.round(activeTwist.angle / HALF_PI);
        // Responsive flick support even on short crisp strokes
        if (snapQuarters === 0 && Math.abs(twistVelocity) > 4.5) {
          snapQuarters = Math.sign(twistVelocity);
        } else if (snapQuarters === 0 && Math.abs(activeTwist.angle) > 0.28) {
          snapQuarters = Math.sign(activeTwist.angle);
        }
        activeTwist.targetAngle = snapQuarters * HALF_PI;
        activeTwist.snapping = true;
      }

      dragMode = 'none';
      activePointerId = null;
      pendingCubie = null;
    }

    domElement.addEventListener('pointerdown', handlePointerDown);
    domElement.addEventListener('pointermove', handlePointerMove);
    domElement.addEventListener('pointerup', finishPointer);
    domElement.addEventListener('pointercancel', finishPointer);

    return () => {
      domElement.removeEventListener('pointerdown', handlePointerDown);
      domElement.removeEventListener('pointermove', handlePointerMove);
      domElement.removeEventListener('pointerup', finishPointer);
      domElement.removeEventListener('pointercancel', finishPointer);
    };
  }

  function dispose() {
    bodyGeo.dispose();
    bodyEdgesGeo.dispose();
    tileGeo.dispose();
    tileEdgesGeo.dispose();
    hitGeo.dispose();
    hitMat.dispose();
    bodyMaterial.dispose();
    Object.values(stickerMaterials).forEach((m) => m.dispose());
    wireInkMat.dispose();
    wireSubtleMat.dispose();
    guideDashMat.dispose();
    corePaperMat.dispose();
  }

  return {
    rootGroup,
    setShaderState,
    setAssemblyState,
    setOrbitPose,
    resetUserOrbit,
    scramble,
    resetCube,
    update,
    attachPointerEvents,
    isHoveringCube: () => hoveringCube,
    dispose,
  };
}
