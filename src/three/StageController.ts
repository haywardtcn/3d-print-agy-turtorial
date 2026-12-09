import * as THREE from 'three';
import { createUnifiedStageGrid } from './UnifiedStageGrid';
import { createHeroPrinterGroup } from './HeroPrinterGroup';
import { createRubiksCubeAssembly, RubiksCubeHandle } from './RubiksCubeAssembly';
import { createRefiningWorkbenchGroup } from './RefiningWorkbenchGroup';
import { createStrataWordmark3D } from './StrataWordmark3D';

export interface NarrativeState {
  // Exact section breakdown (total page = 620vh -> maxScroll = 520vh):
  // Sec 1 (100vh): scroll 0 .. 100vh
  // Sec 2 (150vh): scroll 100vh .. 250vh
  // Sec 3 (140vh): scroll 250vh .. 390vh
  // Sec 4 (130vh): scroll 390vh .. 520vh
  // Sec 5 (100vh): reached flush at scroll = 520vh
  activeSection: 1 | 2 | 3 | 4 | 5;
  s1Exit: number; // 0 in Hero -> 1 once scrolled into Section 2
  s2Progress: number; // 0..1 inside Section 2
  s3Progress: number; // 0..1 inside Section 3
  s4Progress: number; // 0..1 inside Section 4
  s5Progress: number; // 0..1 entering Section 5
}

export interface StageControllerHandle {
  updateNarrative: (state: NarrativeState) => void;
  startHeroPrint: () => void;
  scrambleCube: () => void;
  resetCube: () => void;
  dispose: () => void;
}

export function createStageController(
  canvas: HTMLCanvasElement,
  callbacks: {
    onReady: () => void;
    onCubeFocusChange: (focused: boolean) => void;
  }
): StageControllerHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0xfafafa, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfafafa);

  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, -0.2, 8.8);
  camera.lookAt(0, -0.25, 0);

  // 1. Mathematically Unified 3D Architectural Stage Grid
  const stageGrid = createUnifiedStageGrid();
  scene.add(stageGrid.group);

  // 2. Section 1: Hero Desktop 3D Printer printing high-contrast #111111 Monoton "STRATA"
  const heroPrinter = createHeroPrinterGroup();
  scene.add(heroPrinter.group);

  // 3. Sections 2, 4, 5: 27-Part Slicing Build Rig -> Gravity Colored Playable Cube -> Stylized Cube Logo
  const rubiks: RubiksCubeHandle = createRubiksCubeAssembly();
  rubiks.rootGroup.visible = false;
  scene.add(rubiks.rootGroup);

  // 4. Section 3: Boutique Workbench Close-Up of 2 Representative Printed Parts (Corner + Edge Cubie) & Artisan Tools
  const refiningWorkbench = createRefiningWorkbenchGroup();
  refiningWorkbench.group.visible = false;
  scene.add(refiningWorkbench.group);

  // 5. Section 5 Finale: Dimensional 3D "STRATA" Studio Name sliding in from the right to lock beside Colored Cube Logo
  const finaleWordmark = createStrataWordmark3D(0.82);
  finaleWordmark.setPrintProgress(1.0);
  finaleWordmark.group.visible = false;
  scene.add(finaleWordmark.group);

  let narrative: NarrativeState = {
    activeSection: 1,
    s1Exit: 0,
    s2Progress: 0,
    s3Progress: 0,
    s4Progress: 0,
    s5Progress: 0,
  };

  let heroPrintStartedAt: number | null = null;
  let pointerParallaxX = 0;
  let pointerParallaxY = 0;
  let isInteractiveSection4 = false;
  let lastFocusReported = false;
  let userHasCustomOrbit = false;

  const reportFocus = (focused: boolean) => {
    if (focused !== lastFocusReported) {
      lastFocusReported = focused;
      callbacks.onCubeFocusChange(focused);
    }
  };

  const getNdc = (clientX: number, clientY: number) => ({
    x: (clientX / window.innerWidth) * 2 - 1,
    y: -(clientY / window.innerHeight) * 2 + 1,
  });

  const onPointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && target !== canvas && target.closest('button, a, [data-ui-control="true"]')) {
      return;
    }
    if (!isInteractiveSection4) return;

    const ndc = getNdc(e.clientX, e.clientY);
    const hitCube = rubiks.handlePointerDown(
      ndc.x,
      ndc.y,
      e.clientX,
      e.clientY,
      camera,
      true
    );
    if (!hitCube) {
      userHasCustomOrbit = true;
    }
    reportFocus(rubiks.isBusyOrInteracting());
  };

  const onPointerMove = (e: PointerEvent) => {
    const ndc = getNdc(e.clientX, e.clientY);
    pointerParallaxX = ndc.x;
    pointerParallaxY = ndc.y;

    const target = e.target as HTMLElement | null;
    const overUiButton = Boolean(
      target && target !== canvas && target.closest('button, a, [data-ui-control="true"]')
    );

    if (isInteractiveSection4 && !overUiButton) {
      const active = rubiks.handlePointerMove(
        ndc.x,
        ndc.y,
        e.clientX,
        e.clientY,
        camera,
        window.innerWidth,
        window.innerHeight,
        true
      );
      canvas.style.cursor = active ? 'grab' : 'default';
      reportFocus(active || rubiks.isBusyOrInteracting());
    } else {
      canvas.style.cursor = 'default';
      if (!rubiks.isBusyOrInteracting() || overUiButton) {
        reportFocus(false);
      }
    }
  };

  const onPointerUp = () => {
    rubiks.handlePointerUp();
    if (!isInteractiveSection4) {
      reportFocus(false);
    }
  };

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };

  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', onResize);

  let rafId = 0;
  let prevTime = performance.now() * 0.001;
  let readyFired = false;

  const animate = () => {
    rafId = window.requestAnimationFrame(animate);
    const now = performance.now() * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - prevTime));
    prevTime = now;

    const { s1Exit, s2Progress, s3Progress, s4Progress, s5Progress } = narrative;
    const isNarrow = window.innerWidth < 900;

    // Interactive Rubik's Cube mode enabled in Section 4
    const nowInteractive = s4Progress > 0.25 && s5Progress < 0.18;
    if (!nowInteractive && isInteractiveSection4) {
      rubiks.handlePointerUp();
      reportFocus(false);
      canvas.style.cursor = 'default';
    }
    isInteractiveSection4 = nowInteractive;

    if (s4Progress < 0.05) {
      userHasCustomOrbit = false;
    }

    // --- 1. HERO PRINTER CHOREOGRAPHY (Section 1) ---
    const heroVisible = s1Exit < 0.98;
    heroPrinter.group.visible = heroVisible;
    if (heroVisible) {
      const printElapsed = heroPrintStartedAt !== null ? Math.max(0, now - heroPrintStartedAt) : 0;
      heroPrinter.update(now, printElapsed);
      const exitEase = THREE.MathUtils.smoothstep(s1Exit, 0.0, 0.95);
      heroPrinter.group.position.set(0, exitEase * 4.0, -exitEase * 2.4);
      heroPrinter.group.rotation.y = pointerParallaxX * 0.042 * (1 - exitEase);
    }

    // --- 2. SECTION 3 BOUTIQUE REFINING WORKBENCH CLOSE-UP (1 Corner + 1 Edge Cubie + Full-Scale Tools) ---
    const s3Enter = THREE.MathUtils.smoothstep(s3Progress, 0.0, 0.16);
    const s3ExitToS4 = THREE.MathUtils.smoothstep(s4Progress, 0.0, 0.20);
    const s3Presence = s3Enter * (1 - s3ExitToS4);

    const polishFrac = THREE.MathUtils.clamp((s3Progress - 0.10) / 0.78, 0, 1);
    const s3Roughness = 1.0 - polishFrac * 0.96;

    refiningWorkbench.group.visible = s3Presence > 0.01;
    if (refiningWorkbench.group.visible) {
      refiningWorkbench.update(s3Progress, s3Roughness);
      const benchX = isNarrow ? 0.0 : 0.26;
      const enterDropY = (1 - s3Enter) * -2.6;
      const exitDropY = s3ExitToS4 * -3.2;
      refiningWorkbench.group.position.set(benchX, -0.78 + enterDropY + exitDropY, 0);
      refiningWorkbench.group.scale.setScalar(
        (isNarrow ? 0.88 : 1.06) * THREE.MathUtils.lerp(0.88, 1.0, s3Enter)
      );
    }

    // --- 3. RUBIK'S CUBE SLICING (Sec 2) -> GRAVITY COLORED ASSEMBLY (Sec 4) -> STYLIZED LOGO (Sec 5) ---
    const inSec2Window = s1Exit > 0.15 && s3Enter < 0.99;
    const inSec4Or5Window = s4Progress > 0.01;
    const cubeVisible = inSec2Window || inSec4Or5Window;

    rubiks.rootGroup.visible = cubeVisible;
    rubiks.updateTick(dt);

    if (cubeVisible) {
      const enterS2 = THREE.MathUtils.smoothstep(s1Exit, 0.15, 0.85);
      const inS4 = THREE.MathUtils.smoothstep(s4Progress, 0.02, 0.38);
      const inS5 = THREE.MathUtils.smoothstep(s5Progress, 0.05, 0.82);

      if (inSec4Or5Window) {
        // Section 4 (Gravity Drop + First Full Color Reveal) & Section 5 (Stylized Monoton Colored Cube Logo)
        const spacing = THREE.MathUtils.lerp(1.06, 0.945, inS4);
        const colorReveal = THREE.MathUtils.smoothstep(s4Progress, 0.16, 0.42);
        const dropProgress =
          s5Progress < 0.05 ? THREE.MathUtils.smoothstep(s4Progress, 0.02, 0.38) : 1.0;
        const logoStylize = THREE.MathUtils.smoothstep(s5Progress, 0.25, 0.85);

        // Widen horizontal gap between tilted Cube Logo and STRATA so bottom-right cube corner NEVER touches 'S'!
        const logoLockupX = isNarrow ? -1.58 : -2.28;
        const posX = THREE.MathUtils.lerp(0.0, logoLockupX, inS5);
        const posY = THREE.MathUtils.lerp(-0.16, 0.86, inS5);

        const logoScale = isNarrow ? 0.29 : 0.39;
        const scale = THREE.MathUtils.lerp(0.94, logoScale, inS5);

        rubiks.rootGroup.position.set(posX, posY, 0);
        rubiks.rootGroup.scale.setScalar(scale);

        if (!isInteractiveSection4 || !userHasCustomOrbit) {
          const targetRx = THREE.MathUtils.lerp(0.42, 0.5, inS5);
          const targetRy = THREE.MathUtils.lerp(-0.68, -0.76, inS5);
          rubiks.setOrbitAngles(targetRx, targetRy);
        } else if (inS5 > 0.05) {
          const cur = rubiks.getOrbitAngles();
          rubiks.setOrbitAngles(
            THREE.MathUtils.lerp(cur.rx, 0.5, inS5 * 0.22),
            THREE.MathUtils.lerp(cur.ry, -0.76, inS5 * 0.22)
          );
        }

        rubiks.setStageParams({
          spacing,
          sliceEnabled: false,
          sliceY: 10.0,
          slicingRigOpacity: 0.0,
          timeSec: now,
          layerRoughness: 0.03,
          colorReveal,
          logoStylize,
          dropProgress,
        });
        rubiks.syncShaderMatrices();
      } else {
        // Section 2: 27-Part Exploded Build on Wireframe Build Plate with Active Z-Slice Plane & Moving Nozzle!
        const s2X = isNarrow ? 0.0 : 0.72;
        const recedeToS3 = s3Enter;
        const posY = -0.14 + recedeToS3 * 3.6;
        const scale = THREE.MathUtils.lerp(0.74, 0.82, enterS2) * (1 - recedeToS3 * 0.15);

        rubiks.rootGroup.position.set(s2X, posY, 0);
        rubiks.rootGroup.scale.setScalar(scale);

        // Tilted architectural 3/4 view so viewer clearly sees the horizontal Z-Slice toolpath & moving nozzle!
        const s2Ry = -0.62 + s2Progress * 0.52;
        rubiks.setOrbitAngles(0.36, s2Ry);

        // Slice builds bottom-to-top in cluster Y [-1.64 .. +1.66] across s2Progress [0.02 .. 0.83]
        const sliceActive = s2Progress < 0.86;
        const sliceBuildFrac = THREE.MathUtils.clamp((s2Progress - 0.02) / 0.81, 0, 1);
        const sliceY = THREE.MathUtils.lerp(-1.64, 1.66, sliceBuildFrac);

        rubiks.setStageParams({
          spacing: 1.16,
          sliceEnabled: sliceActive,
          sliceY,
          slicingRigOpacity: (1 - recedeToS3) * enterS2,
          timeSec: now,
          layerRoughness: 1.0,
          colorReveal: 0.0,
          logoStylize: 0.0,
          dropProgress: 1.0,
        });
        rubiks.syncShaderMatrices();
      }

      // Section 5: Slide in Hero's 3D "STRATA" Studio Wordmark from the right with clean spacing beside Cube Logo!
      finaleWordmark.group.visible = s5Progress > 0.06;
      if (finaleWordmark.group.visible) {
        const slideT = THREE.MathUtils.smoothstep(s5Progress, 0.12, 0.86);
        const targetWordX = isNarrow ? 0.62 : 0.92;
        const startWordX = 7.6;
        const wordScale = isNarrow ? 0.6 : 0.88;
        finaleWordmark.group.scale.setScalar(wordScale);
        finaleWordmark.group.position.set(
          THREE.MathUtils.lerp(startWordX, targetWordX, slideT),
          0.49,
          0
        );
        finaleWordmark.group.rotation.y = THREE.MathUtils.lerp(-0.16, 0.0, slideT);
      }
    } else {
      finaleWordmark.group.visible = false;
    }

    // --- 4. UNIFIED CONTACT SHADOW CHOREOGRAPHY ---
    if (s1Exit < 0.5) {
      stageGrid.setContactShadow(0, 0, 2.75, 1.15, 0.13 * (1 - s1Exit));
    } else if (s5Progress > 0.2) {
      const t5 = THREE.MathUtils.smoothstep(s5Progress, 0.2, 0.85);
      stageGrid.setContactShadow(-0.15, 0, THREE.MathUtils.lerp(1.6, 2.95, t5), 0.95, 0.11);
    } else if (s3Presence > 0.4) {
      const bx = isNarrow ? 0.0 : 0.26;
      stageGrid.setContactShadow(bx, 0, 2.15, 1.45, 0.14);
    } else {
      const cx = rubiks.rootGroup.position.x;
      const spread = s4Progress > 0.2 ? 1.55 : 1.9;
      stageGrid.setContactShadow(cx, 0, spread, spread * 0.85, 0.13);
    }

    const camTargetX = pointerParallaxX * 0.09 * (isInteractiveSection4 ? 0.25 : 1.0);
    const camTargetY = -0.18 + pointerParallaxY * 0.06;
    camera.position.x += (camTargetX - camera.position.x) * 0.08;
    camera.position.y += (camTargetY - camera.position.y) * 0.08;
    camera.lookAt(0, -0.22, 0);

    renderer.render(scene, camera);

    if (!readyFired) {
      readyFired = true;
      callbacks.onReady();
    }
  };

  animate();

  return {
    updateNarrative: (nextState: NarrativeState) => {
      narrative = nextState;
    },
    startHeroPrint: () => {
      heroPrintStartedAt = performance.now() * 0.001;
    },
    scrambleCube: () => {
      rubiks.scramble();
    },
    resetCube: () => {
      userHasCustomOrbit = false;
      rubiks.resetCube();
    },
    dispose: () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
