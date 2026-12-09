import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import {
  createContactShadowMaterial,
  createDraftingGridMaterial,
} from '../three/shaders';
import {
  createDesktopPrinterRig,
  createFinishingToolsRig,
} from '../three/printerRig';
import { createRubiksEngine } from '../three/rubiksEngine';

export interface StageTimelineState {
  activeSection: 1 | 2 | 3 | 4 | 5;
  s1Exit: number;
  s2Build: number;
  s3Enter: number;
  s3Sanding: number;
  s4Drop: number;
  s5LogoDrop: number;
}

export interface SpatialCanvasHandle {
  scrambleCube: () => void;
  resetCube: () => void;
}

interface SpatialCanvasProps {
  timelineRef: React.MutableRefObject<StageTimelineState>;
  logoSlotRef: React.RefObject<HTMLDivElement | null>;
  onReady?: () => void;
  onCubeInteract?: (kind: 'twist' | 'orbit') => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const SpatialCanvas = React.forwardRef<SpatialCanvasHandle, SpatialCanvasProps>(
  function SpatialCanvas({ timelineRef, logoSlotRef, onReady, onCubeInteract }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const rubiksRef = useRef<ReturnType<typeof createRubiksEngine> | null>(null);

    useImperativeHandle(ref, () => ({
      scrambleCube: () => {
        rubiksRef.current?.scramble();
      },
      resetCube: () => {
        rubiksRef.current?.resetCube();
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      // Renderer setup: pure paper-white #FAFAFA canvas
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.setClearColor(0xfafafa, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(
        34,
        container.clientWidth / container.clientHeight,
        0.1,
        100
      );
      camera.position.set(0, 1.45, 9.6);
      camera.lookAt(0, 0, 0);

      // ======================================================================
      // Overlapping Architectural Perspective Grids
      // ======================================================================
      // 1. Primary ground perspective grid plane
      const floorGridMat = createDraftingGridMaterial('#D5D5D5', '#A3A3A3', 12.5);
      const floorGridGeo = new THREE.PlaneGeometry(28, 28);
      const floorGrid = new THREE.Mesh(floorGridGeo, floorGridMat);
      floorGrid.rotation.x = -Math.PI / 2;
      floorGrid.position.y = -2.08;
      scene.add(floorGrid);

      // 2. Secondary overlapping tilted perspective datum grid (creates architectural spatial depth)
      const backGridMat = createDraftingGridMaterial('#E3E3E3', '#C4C4C4', 11.0);
      backGridMat.uniforms.uOpacity.value = 0.55;
      const backGridGeo = new THREE.PlaneGeometry(26, 20);
      const backGrid = new THREE.Mesh(backGridGeo, backGridMat);
      backGrid.position.set(0, 0.65, -4.4);
      backGrid.rotation.set(0.08, -0.18, 0.0);
      scene.add(backGrid);

      // 3. Soft Physical Contact Shadow Plane
      const shadowMat = createContactShadowMaterial();
      const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
      const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.set(0, -2.07, 0);
      scene.add(contactShadow);

      // ======================================================================
      // 3D Actors: Desktop Printer (Sec 1), Rubik's Engine (Sec 2-5), Sanding Tools (Sec 3)
      // ======================================================================
      const printerRig = createDesktopPrinterRig();
      printerRig.group.position.set(0, -0.34, 0);
      printerRig.group.rotation.set(0.06, -0.38, 0);
      scene.add(printerRig.group);

      const rubiks = createRubiksEngine();
      rubiksRef.current = rubiks;
      scene.add(rubiks.rootGroup);

      const finishingTools = createFinishingToolsRig();
      scene.add(finishingTools.group);

      // Pointer events for Section 4 playable 3x3 Rubik's Cube
      const detachPointers = rubiks.attachPointerEvents(
        renderer.domElement,
        camera,
        onCubeInteract
      );

      // Resize observer
      function handleResize() {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        // Adjust camera Z slightly on narrow mobile viewports so cube & printer retain 50%+ negative space
        const mobileFactor = w < 640 ? 1.24 : w < 1024 ? 1.08 : 1.0;
        camera.position.z = 9.6 * mobileFactor;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
      handleResize();
      window.addEventListener('resize', handleResize);

      // Pre-compile shaders on first frame before signaling Preloader ready
      renderer.compile(scene, camera);
      let signaledReady = false;

      const clock = new THREE.Clock();
      let rafId = 0;

      // Scratch vectors for Section 5 exact DOM logo-slot world projection
      const ndcVec = new THREE.Vector3();
      const rayDir = new THREE.Vector3();
      const logoWorldPos = new THREE.Vector3(-1.8, 0.45, 0);

      function computeLogoWorldTarget(): { pos: THREE.Vector3; scale: number } {
        const slotEl = logoSlotRef.current;
        if (!slotEl || !container) {
          return { pos: logoWorldPos.set(-1.6, 0.5, 0), scale: 0.34 };
        }
        const canvasRect = container.getBoundingClientRect();
        const slotRect = slotEl.getBoundingClientRect();
        if (slotRect.width === 0 || canvasRect.width === 0) {
          return { pos: logoWorldPos.set(-1.6, 0.5, 0), scale: 0.34 };
        }

        const cx = slotRect.left + slotRect.width * 0.5 - canvasRect.left;
        const cy = slotRect.top + slotRect.height * 0.5 - canvasRect.top;

        const ndcX = (cx / canvasRect.width) * 2 - 1;
        const ndcY = -(cy / canvasRect.height) * 2 + 1;

        ndcVec.set(ndcX, ndcY, 0.5).unproject(camera);
        rayDir.copy(ndcVec).sub(camera.position).normalize();

        // Intersect ray with z = 0 world plane
        const t = -camera.position.z / rayDir.z;
        logoWorldPos.copy(camera.position).addScaledVector(rayDir, t);

        // Compute world height at z = 0 to match slotRect.width cleanly
        const dist = camera.position.distanceTo(logoWorldPos);
        const visibleWorldHeight =
          2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
        const slotWorldWidth = (slotRect.width / canvasRect.height) * visibleWorldHeight;
        // Assembled 3x3 cube diagonal/width is ~2.45 world units
        const targetScale = THREE.MathUtils.clamp(slotWorldWidth / 2.85, 0.22, 0.44);

        return { pos: logoWorldPos, scale: targetScale };
      }

      function animate() {
        rafId = requestAnimationFrame(animate);

        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();
        const tl = timelineRef.current;

        // 1. Section 1 Desktop Printer Rig
        const printerVis = 1 - smoothstep(0.05, 0.72, tl.s1Exit);
        printerRig.group.position.y = -0.52 + tl.s1Exit * 0.65;
        printerRig.group.scale.setScalar(0.86 - tl.s1Exit * 0.08);
        printerRig.update(elapsed, printerVis);

        // 2. Rubik's Cube Shader & Assembly Choreography (Sections 2 -> 5)
        const cubeAppear = smoothstep(0.28, 0.85, tl.s1Exit);
        const buildProgress =
          tl.s1Exit < 0.3
            ? 0
            : THREE.MathUtils.clamp(0.08 + tl.s2Build * 0.92, 0, 1);

        // Layer ridges: 1.0 raw 3D printed in Sec 2 -> sanded smooth to 0.05 in Sec 3
        const layerStriation = THREE.MathUtils.lerp(
          1.0,
          0.05,
          smoothstep(0.05, 0.92, tl.s3Sanding)
        );

        // Strict Selective Color Rule: 0.0 in Sec 1 & 2 -> emerges 0..1 ONLY in Sec 3..5
        const colorMix = smoothstep(0.18, 0.95, tl.s3Sanding);

        // Exploded micro-gap: 0.44 in Sec 2 -> 0.24 workbench cluster in Sec 3 -> snaps to 0.0 in Sec 4
        const sec2To3Explode = THREE.MathUtils.lerp(0.44, 0.24, smoothstep(0, 1, tl.s3Enter));
        const explodeFactor = sec2To3Explode * (1 - smoothstep(0.15, 0.86, tl.s4Drop));

        // Staggered gravity drop when transitioning from Sec 3 -> Sec 4
        const dropProgress =
          tl.s3Enter < 0.5 ? 1.0 : smoothstep(0.02, 0.92, tl.s4Drop);

        const isInteractive = tl.s4Drop > 0.85 && tl.s5LogoDrop < 0.08;

        rubiks.setShaderState({
          buildProgress: tl.s3Enter > 0.05 ? 1.0 : buildProgress,
          layerStriation,
          colorMix,
          opacity: cubeAppear,
          time: elapsed,
        });

        rubiks.setAssemblyState({
          explodeFactor,
          dropProgress,
          interactive: isInteractive,
        });

        // Base sculptural rotation across sections + full user orbit control in Section 4
        const autoYaw =
          -0.66 +
          tl.s2Build * 0.55 +
          tl.s3Sanding * 0.48 +
          Math.sin(elapsed * 0.28) * 0.04 * (1 - smoothstep(0, 0.5, tl.s4Drop));
        const autoPitch =
          0.44 - tl.s3Enter * 0.06 + tl.s4Drop * 0.06;

        const userOrbitBlend =
          smoothstep(0.65, 1.0, tl.s4Drop) * (1 - smoothstep(0.0, 0.65, tl.s5LogoDrop));
        rubiks.setOrbitPose(autoPitch, autoYaw, userOrbitBlend);

        // Root position & scale across Sections 2 -> 4 -> Section 5 Drop-to-Logo
        const stageCenterY =
          THREE.MathUtils.lerp(-0.06, 0.22, smoothstep(0, 1, tl.s3Enter)) *
            (1 - smoothstep(0, 0.85, tl.s4Drop)) +
          -0.08 * smoothstep(0, 0.85, tl.s4Drop);

        if (tl.s5LogoDrop <= 0.002) {
          rubiks.rootGroup.position.set(0, stageCenterY, 0);
          rubiks.rootGroup.scale.setScalar(0.96);
        } else {
          // Physical gravity drop from Section 4 stage center into Section 5 3D Brand Logo slot!
          const t5 = smoothstep(0.0, 0.82, tl.s5LogoDrop);
          const { pos: targetPos, scale: targetScale } = computeLogoWorldTarget();

          const x = THREE.MathUtils.lerp(0, targetPos.x, t5);
          // Accelerated downward drop arc with subtle physical landing settle
          const gravityDip = -Math.sin(t5 * Math.PI) * 0.52;
          const y = THREE.MathUtils.lerp(stageCenterY, targetPos.y, t5 * t5) + gravityDip;
          const z = THREE.MathUtils.lerp(0, targetPos.z, t5);
          const s = THREE.MathUtils.lerp(0.96, targetScale, t5);

          rubiks.rootGroup.position.set(x, y, z);
          rubiks.rootGroup.scale.setScalar(s);
        }

        rubiks.update(dt);

        // 3. Section 3 Handheld Finishing Tools (No human hands!)
        const toolsVis =
          smoothstep(0.18, 0.55, tl.s3Enter) *
          (1 - smoothstep(0.0, 0.32, tl.s4Drop));
        finishingTools.group.position.copy(rubiks.rootGroup.position);
        finishingTools.update(elapsed, toolsVis, tl.s3Sanding);

        // 4. Grounded Contact Shadow tracking active actor
        if (tl.s1Exit < 0.5) {
          contactShadow.position.set(0, -2.07, 0);
          contactShadow.scale.setScalar(1.15);
          shadowMat.uniforms.uIntensity.value = 0.14;
          shadowMat.uniforms.uSharpness.value = 0.45;
        } else if (tl.s5LogoDrop < 0.05) {
          contactShadow.position.set(rubiks.rootGroup.position.x, -2.07, 0);
          const shadowScale = THREE.MathUtils.lerp(1.22, 0.86, smoothstep(0, 1, tl.s4Drop));
          contactShadow.scale.setScalar(shadowScale);
          shadowMat.uniforms.uIntensity.value = THREE.MathUtils.lerp(
            0.12,
            0.24,
            smoothstep(0.2, 1, tl.s4Drop)
          );
          shadowMat.uniforms.uSharpness.value = THREE.MathUtils.lerp(
            0.3,
            0.88,
            smoothstep(0.2, 1, tl.s4Drop)
          );
        } else {
          const t5 = smoothstep(0, 0.82, tl.s5LogoDrop);
          contactShadow.position.set(
            rubiks.rootGroup.position.x,
            THREE.MathUtils.lerp(-2.07, rubiks.rootGroup.position.y - 0.65, t5),
            0
          );
          contactShadow.scale.setScalar(THREE.MathUtils.lerp(0.86, 0.36, t5));
          shadowMat.uniforms.uIntensity.value = THREE.MathUtils.lerp(0.24, 0.16, t5);
        }

        // Subtle perspective grid parallax
        floorGrid.position.z = -(tl.s2Build * 0.4 + tl.s4Drop * 0.4);
        backGrid.position.y = 0.65 + (tl.s1Exit + tl.s3Enter) * 0.25;

        // Cursor feedback when hovering playable Rubik's Cube in Section 4
        if (isInteractive) {
          renderer.domElement.style.cursor = rubiks.isHoveringCube() ? 'grab' : 'move';
        } else {
          renderer.domElement.style.cursor = 'default';
        }

        renderer.render(scene, camera);

        if (!signaledReady) {
          signaledReady = true;
          onReady?.();
        }
      }

      animate();

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        detachPointers();
        printerRig.dispose();
        finishingTools.dispose();
        rubiks.dispose();
        floorGridGeo.dispose();
        floorGridMat.dispose();
        backGridGeo.dispose();
        backGridMat.dispose();
        shadowGeo.dispose();
        shadowMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [timelineRef, logoSlotRef, onReady, onCubeInteract]);

    return (
      <div
        ref={containerRef}
        className="fixed inset-0 z-0 h-screen w-screen overflow-hidden bg-paper"
        aria-hidden="true"
      />
    );
  }
);
