import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowDown, RefreshDouble, Shuffle } from 'iconoir-react';
import {
  SpatialCanvas,
  SpatialCanvasHandle,
  StageTimelineState,
} from './components/SpatialCanvas';
import { Preloader } from './components/Preloader';
import { NozzlePrintText } from './components/NozzlePrintText';
import { RollingParm, SlicingParmSpec } from './components/RollingParm';
import { SandingSketchDiagram } from './components/SandingSketchDiagram';
import { WireframeCopyButton } from './components/WireframeCopyButton';
import { DraftingFrame } from './components/DraftingFrame';

gsap.registerPlugin(ScrollTrigger);

const SLICING_PARMS: SlicingParmSpec[] = [
  {
    id: 'layer',
    code: 'PARM.01',
    labelEn: 'LAYER HEIGHT',
    labelZh: '層高精度',
    target: 0.12,
    decimals: 2,
    unit: 'MM',
    spinMin: 0.06,
    spinMax: 0.32,
  },
  {
    id: 'infill',
    code: 'PARM.02',
    labelEn: 'GYROID INFILL',
    labelZh: '填充密度',
    target: 25,
    decimals: 0,
    unit: '%',
    spinMin: 10,
    spinMax: 85,
  },
  {
    id: 'clearance',
    code: 'PARM.03',
    labelEn: 'MICRO CLEARANCE',
    labelZh: '組件公差',
    target: 0.18,
    decimals: 2,
    unit: 'MM',
    spinMin: 0.05,
    spinMax: 0.45,
  },
  {
    id: 'nozzle',
    code: 'PARM.04',
    labelEn: 'NOZZLE TEMP',
    labelZh: '噴頭溫度',
    target: 205,
    decimals: 0,
    unit: '°C',
    spinMin: 180,
    spinMax: 245,
  },
  {
    id: 'walls',
    code: 'PARM.05',
    labelEn: 'WALL LOOPS',
    labelZh: '外壁圈數',
    target: 3,
    decimals: 0,
    unit: 'X',
    spinMin: 1,
    spinMax: 8,
  },
  {
    id: 'speed',
    code: 'PARM.06',
    labelEn: 'OUTER WALL',
    labelZh: '外壁流速',
    target: 45,
    decimals: 0,
    unit: 'MM/S',
    spinMin: 20,
    spinMax: 120,
  },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Quantized + smoothed build progression so each time one of the 6 parms locks in,
 * the 3D Rubik's Cube surges upward layer-by-layer in beat-synced nozzle passes.
 */
function computeSteppedBuild(rawProgress: number): number {
  const steps = 6;
  const scaled = clamp01(rawProgress) * steps;
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  // Hold slightly while number spins, then surge print layers smoothly as parameter locks
  const shapedFrac = clamp01((frac - 0.18) / 0.72);
  const eased = shapedFrac * shapedFrac * (3 - 2 * shapedFrac);
  return clamp01((idx + eased) / steps);
}

export const App: React.FC = () => {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  const [webglReady, setWebglReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeSection, setActiveSection] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Hero 3D printer nozzle reveal progress (0 -> 1 after Preloader curtain lifts)
  const [heroPrintProgress, setHeroPrintProgress] = useState(0);
  const [heroIntroProgress, setHeroIntroProgress] = useState(0);

  // Section 2, 3, 4, 5 reactive UI progress values
  const [sec1Fade, setSec1Fade] = useState(1);
  const [sec2Progress, setSec2Progress] = useState(0);
  const [sec3Progress, setSec3Progress] = useState(0);
  const [sec4Progress, setSec4Progress] = useState(0);
  const [sec5SlideProgress, setSec5SlideProgress] = useState(0);
  const [sec5LaserProgress, setSec5LaserProgress] = useState(0);
  const [hasInteractedCube, setHasInteractedCube] = useState(false);

  const spatialRef = useRef<SpatialCanvasHandle | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const sec1Ref = useRef<HTMLElement | null>(null);
  const sec2Ref = useRef<HTMLElement | null>(null);
  const sec3Ref = useRef<HTMLElement | null>(null);
  const sec4Ref = useRef<HTMLElement | null>(null);
  const sec5Ref = useRef<HTMLElement | null>(null);
  const logoSlotRef = useRef<HTMLDivElement | null>(null);

  // Mutable 60fps timeline ref read directly by Three.js requestAnimationFrame loop
  const timelineRef = useRef<StageTimelineState>({
    activeSection: 1,
    s1Exit: 0,
    s2Build: 0,
    s3Enter: 0,
    s3Sanding: 0,
    s4Drop: 0,
    s5LogoDrop: 0,
  });

  const handleWebglReady = useCallback(() => {
    setWebglReady(true);
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  const handleCubeInteract = useCallback(() => {
    setHasInteractedCube(true);
  }, []);

  // Trigger Section 1 Hero 3D Printer Nozzle Title & Intro Print once Preloader unveils
  useEffect(() => {
    if (!preloaderDone) return;
    const state = { title: 0, intro: 0 };
    const tl = gsap.timeline();
    tl.to(state, {
      title: 1,
      duration: 1.35,
      ease: 'none',
      onUpdate: () => setHeroPrintProgress(state.title),
    }).to(
      state,
      {
        intro: 1,
        duration: 0.75,
        ease: 'none',
        onUpdate: () => setHeroIntroProgress(state.intro),
      },
      '-=0.35'
    );
    return () => {
      tl.kill();
    };
  }, [preloaderDone]);

  // Lenis Smooth Scroll + GSAP ScrollTrigger 5-Section Narrative Choreography
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Section 1 -> Section 2 Exit & Transition
      if (sec1Ref.current) {
        ScrollTrigger.create({
          trigger: sec1Ref.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;
            timelineRef.current.s1Exit = p;
            setSec1Fade(1 - clamp01(p * 1.65));
            if (p < 0.55) {
              timelineRef.current.activeSection = 1;
              setActiveSection(1);
            }
          },
        });
      }

      // Section 2: Slicing Parameters & Exploded Micro-Gap Cube Generation
      if (sec2Ref.current) {
        ScrollTrigger.create({
          trigger: sec2Ref.current,
          start: 'top 65%',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;
            setSec2Progress(p);
            timelineRef.current.s2Build = computeSteppedBuild(p);
            if (p > 0.08 && p < 0.98) {
              timelineRef.current.activeSection = 2;
              setActiveSection(2);
            }
          },
        });
      }

      // Section 3: Machine Printing & Manual Hand Sanding + Selective Color Trigger
      if (sec3Ref.current) {
        ScrollTrigger.create({
          trigger: sec3Ref.current,
          start: 'top 75%',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;
            const enterP = clamp01(p / 0.28);
            const sandP = clamp01((p - 0.16) / 0.76);
            timelineRef.current.s3Enter = enterP;
            timelineRef.current.s3Sanding = sandP;
            setSec3Progress(p);
            if (p > 0.14 && p < 0.98) {
              timelineRef.current.activeSection = 3;
              setActiveSection(3);
            }
          },
        });
      }

      // Section 4: Gravity Drop Assembly & Playable 3x3 Rubik's Cube Showcase
      if (sec4Ref.current) {
        ScrollTrigger.create({
          trigger: sec4Ref.current,
          start: 'top 80%',
          end: 'top 10%',
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;
            timelineRef.current.s4Drop = p;
            setSec4Progress(p);
          },
        });

        ScrollTrigger.create({
          trigger: sec4Ref.current,
          start: 'top 45%',
          end: 'bottom 55%',
          onEnter: () => {
            timelineRef.current.activeSection = 4;
            setActiveSection(4);
          },
          onEnterBack: () => {
            timelineRef.current.activeSection = 4;
            setActiveSection(4);
          },
        });
      }

      // Section 5: Drop-to-Logo + Right-Sliding 3D Studio Name + Laser-Printed Contact
      if (sec5Ref.current) {
        ScrollTrigger.create({
          trigger: sec5Ref.current,
          start: 'top 85%',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const p = self.progress;
            const dropP = clamp01(p / 0.52);
            const slideP = clamp01((p - 0.14) / 0.44);
            const laserP = clamp01((p - 0.44) / 0.46);

            timelineRef.current.s5LogoDrop = dropP;
            setSec5SlideProgress(slideP);
            setSec5LaserProgress(laserP);

            if (p > 0.22) {
              timelineRef.current.activeSection = 5;
              setActiveSection(5);
            }
          },
        });
      }
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
    };
  }, []);

  const handleJumpSection = useCallback((sec: 1 | 2 | 3 | 4 | 5) => {
    const map = {
      1: sec1Ref.current,
      2: sec2Ref.current,
      3: sec3Ref.current,
      4: sec4Ref.current,
      5: sec5Ref.current,
    };
    const target = map[sec];
    if (target && lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.2 });
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));
  }, []);

  // Derived visibility for peripheral UI overlays so open negative space is always >55%
  const sec2Visible = sec2Progress > 0.03 && sec3Progress < 0.18;
  const sec3Visible = sec3Progress > 0.16 && sec4Progress < 0.35;
  const sec4Visible = sec4Progress > 0.55 && sec5SlideProgress < 0.15;

  return (
    <div className="relative min-h-screen w-full bg-paper text-ink">
      {/* Mandatory Full-Screen Lottie Preloader (Compact 3D Printer + Spinning Spool + 3D "LOADING") */}
      <Preloader
        webglReady={webglReady}
        onComplete={handlePreloaderComplete}
      />

      {/* Fixed Single-Stage WebGL Architectural Canvas */}
      <SpatialCanvas
        ref={spatialRef}
        timelineRef={timelineRef}
        logoSlotRef={logoSlotRef}
        onReady={handleWebglReady}
        onCubeInteract={handleCubeInteract}
      />

      {/* Ultra-Fine Architectural Sheet Perimeter Frame & Navigation Ticks */}
      <DraftingFrame
        activeSection={activeSection}
        lang={lang}
        onToggleLang={toggleLang}
        onJumpSection={handleJumpSection}
      />

      {/* 5-Chapter Seamless Spatial Storytelling Scroll Track */}
      <main className="pointer-events-none relative z-10 w-full">
        {/* =================================================================
            SECTION 1 — HERO: MODEL PREPARATION
            Single-stage open composition (STRICTLY NO TWO-COLUMN LAYOUT), 60%+ negative space
        ================================================================= */}
        <section
          ref={sec1Ref}
          id="section-1"
          className="relative flex h-[125vh] w-full flex-col items-center justify-between px-6 pt-[11vh] pb-10"
        >
          <div
            style={{ opacity: sec1Fade }}
            className="flex flex-col items-center text-center"
          >
            <div className="mb-2 flex items-center gap-3 text-[10px] tracking-[0.24em] text-pencil uppercase tabular-nums">
              <span className="inline-block h-[1px] w-5 bg-pencil" />
              <span>
                {lang === 'zh'
                  ? '01 // 模型準備 · NOZZLE EXTRUSION'
                  : '01 // MODEL PREPARATION'}
              </span>
              <span className="inline-block h-[1px] w-5 bg-pencil" />
            </div>

            {/* 3D Studio Name / Hero Headline printed layer-by-layer by reciprocating nozzle */}
            <NozzlePrintText progress={heroPrintProgress}>
              <h1 className="monoton-3d-lg text-5xl sm:text-7xl md:text-8xl leading-none select-none">
                STRATA
              </h1>
            </NozzlePrintText>

            {/* Concise one-line studio intro printed sequentially */}
            <div className="mt-3">
              <NozzlePrintText progress={heroIntroProgress}>
                <p className="text-xs sm:text-[13px] tracking-[0.22em] text-graphite uppercase">
                  {lang === 'zh'
                    ? '客製化小型 3D 產品打印工藝室'
                    : 'BESPOKE SMALL-PRODUCT 3D PRINT ATELIER'}
                </p>
              </NozzlePrintText>
            </div>
          </div>

          {/* Open central stage reserved for live 3D Desktop Printer & Wireframe Cube-in-Prep */}
          <div
            style={{ opacity: sec1Fade }}
            className="mb-[22vh] flex flex-col items-center gap-2 text-[10px] tracking-[0.2em] text-pencil uppercase"
          >
            <span>
              {lang === 'zh' ? '向下滾動進入切片工序' : 'SCROLL TO SLICE'}
            </span>
            <ArrowDown width={14} height={14} strokeWidth={1.25} className="text-ink" />
          </div>
        </section>

        {/* =================================================================
            SECTION 2 — SLICING & PARAMETER PREPARATION
            Fading parms + rolling numbers synchronized beat-by-beat with exploded micro-gap cube
        ================================================================= */}
        <section
          ref={sec2Ref}
          id="section-2"
          className="relative h-[245vh] w-full"
        >
          <div className="sticky top-0 flex h-screen w-full flex-col justify-between px-6 py-16 md:px-16 md:py-20">
            {/* Minimal Chapter Heading */}
            <div
              className={`flex flex-col items-start transition-opacity duration-500 md:ml-8 ${
                sec2Visible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <span className="text-[10px] tracking-[0.22em] text-pencil uppercase tabular-nums">
                {lang === 'zh'
                  ? '02 // 切片參數與微拆解結構'
                  : '02 // SLICING & EXPLODED SUB-ASSEMBLY'}
              </span>
              <h2 className="monoton-3d mt-1 text-2xl sm:text-3xl md:text-4xl">
                SLICING
              </h2>
            </div>

            {/* Peripheral Architectural Parameter Readouts (leaves central 3D cube in wide negative space) */}
            <div
              className={`grid w-full grid-cols-1 gap-x-12 md:grid-cols-2 items-end transition-opacity duration-500 md:px-8 ${
                sec2Visible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {/* Left 3 parameters */}
              <div className="w-full max-w-[270px] space-y-1">
                {SLICING_PARMS.slice(0, 3).map((parm, idx) => {
                  const fadeThreshold = 0.04 + idx * 0.14;
                  const lockThreshold = fadeThreshold + 0.11;
                  return (
                    <RollingParm
                      key={parm.id}
                      spec={parm}
                      active={sec2Progress >= fadeThreshold}
                      locked={sec2Progress >= lockThreshold}
                      lang={lang}
                    />
                  );
                })}
              </div>

              {/* Right 3 parameters */}
              <div className="mt-2 w-full max-w-[270px] space-y-1 justify-self-end md:mt-0">
                {SLICING_PARMS.slice(3, 6).map((parm, idx) => {
                  const globalIdx = idx + 3;
                  const fadeThreshold = 0.04 + globalIdx * 0.14;
                  const lockThreshold = fadeThreshold + 0.11;
                  return (
                    <RollingParm
                      key={parm.id}
                      spec={parm}
                      active={sec2Progress >= fadeThreshold}
                      locked={sec2Progress >= lockThreshold}
                      lang={lang}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            SECTION 3 — PRINTING & MANUAL HAND SANDING (SELECTIVE COLOR EMERGENCE)
            No human hands: only precision handheld finishing tools smoothing layers + unveiling color
        ================================================================= */}
        <section
          ref={sec3Ref}
          id="section-3"
          className="relative h-[220vh] w-full"
        >
          <div className="sticky top-0 flex h-screen w-full flex-col justify-between px-6 py-16 md:px-16 md:py-20">
            <div
              className={`flex flex-col items-start transition-opacity duration-500 md:ml-8 ${
                sec3Visible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <span className="text-[10px] tracking-[0.22em] text-pencil uppercase tabular-nums">
                {lang === 'zh'
                  ? '03 // 職人手工打磨與上色'
                  : '03 // MANUAL SANDING & SURFACE REFINEMENT'}
              </span>
              <h2 className="monoton-3d mt-1 text-2xl sm:text-3xl md:text-4xl">
                FINISHING
              </h2>
              <p className="mt-1.5 text-xs tracking-[0.16em] text-graphite">
                {lang === 'zh'
                  ? '細目砂紙與修邊銼刀往復推磨，褪去打印層紋並顯現方塊本色'
                  : 'HANDHELD ABRASIVE TOOLING SMOOTHS LAYER RIDGES INTO PURE COLOR'}
              </p>
            </div>

            {/* Bottom-left architectural sketch Lottie tool inset (transparent drafting hairlines, zero card box) */}
            <div
              className={`flex items-end justify-between transition-opacity duration-500 md:px-8 ${
                sec3Visible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <SandingSketchDiagram
                sandingProgress={clamp01((sec3Progress - 0.16) / 0.76)}
                lang={lang}
              />

              <div className="hidden text-right text-[10px] tracking-[0.18em] text-pencil uppercase tabular-nums sm:block">
                <div>26 PRECISION SUB-PARTS</div>
                <div className="mt-1 text-ink">
                  {Math.round(clamp01((sec3Progress - 0.16) / 0.76) * 100)}% POLISHED
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            SECTION 4 — GRAVITY DROP ASSEMBLY & PLAYABLE 3x3 RUBIK'S CUBE SHOWCASE
            Mouse-draggable slice twisting (rows/columns/faces) + 360 orbit in generous negative space
        ================================================================= */}
        <section
          ref={sec4Ref}
          id="section-4"
          className="relative h-[175vh] w-full"
        >
          <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-between px-6 py-16 md:py-20">
            {/* Top minimal title & single-line direct manipulation prompt */}
            <div
              className={`flex flex-col items-center text-center transition-opacity duration-500 ${
                sec4Visible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <span className="text-[10px] tracking-[0.22em] text-pencil uppercase tabular-nums">
                {lang === 'zh'
                  ? '04 // 重力落定組裝 · 真實互動成品'
                  : '04 // GRAVITY ASSEMBLY & PLAYABLE PRODUCT'}
              </span>
              <h2 className="monoton-3d mt-1 text-2xl sm:text-3xl md:text-4xl">
                ASSEMBLED
              </h2>
              <p className="mt-2 text-xs tracking-[0.16em] text-graphite">
                {lang === 'zh'
                  ? '滑鼠按住方塊表面上下左右扭轉單層 · 拖曳留白處自由旋轉視角'
                  : 'DRAG ANY CUBE FACE TO TWIST LAYERS · DRAG NEGATIVE SPACE TO ORBIT'}
              </p>
            </div>

            {/* Bottom minimal hairline controls (0px radius, iconoir strokeWidth={1.25}) */}
            <div
              className={`flex items-center gap-8 border-t border-hairline pt-3 transition-opacity duration-500 ${
                sec4Visible
                  ? 'opacity-100 pointer-events-auto'
                  : 'opacity-0 pointer-events-none'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setHasInteractedCube(true);
                  spatialRef.current?.scrambleCube();
                }}
                className="group flex items-center gap-2 text-[11px] tracking-[0.18em] text-graphite uppercase transition-colors hover:text-ink"
              >
                <Shuffle
                  width={14}
                  height={14}
                  strokeWidth={1.25}
                  className="text-ink transition-transform group-hover:scale-110"
                />
                <span>{lang === 'zh' ? '隨機打亂' : 'SCRAMBLE'}</span>
              </button>

              <span className="h-3 w-[1px] bg-hairline" />

              <button
                type="button"
                onClick={() => spatialRef.current?.resetCube()}
                className="group flex items-center gap-2 text-[11px] tracking-[0.18em] text-graphite uppercase transition-colors hover:text-ink"
              >
                <RefreshDouble
                  width={14}
                  height={14}
                  strokeWidth={1.25}
                  className="text-ink transition-transform group-hover:rotate-90"
                />
                <span>{lang === 'zh' ? '還原方塊' : 'RESET CUBE'}</span>
              </button>

              {hasInteractedCube ? (
                <>
                  <span className="hidden h-3 w-[1px] bg-hairline sm:inline-block" />
                  <span className="hidden text-[10px] tracking-[0.16em] text-pencil uppercase sm:inline">
                    {lang === 'zh' ? '軸向阻尼已啟用' : 'LIVE 3×3 KINEMATICS'}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </section>

        {/* =================================================================
            SECTION 5 — FINALE: DROP-TO-LOGO BRAND LOCKUP & LASER-PRINTED CONTACT
            Colored Rubik's Cube drops into Logo slot + 3D Studio Name slides in from right
            + Laser-printed "CONTACT US", email, and 3D Wireframe Copy Button
        ================================================================= */}
        <section
          ref={sec5Ref}
          id="section-5"
          className="relative h-[185vh] w-full"
        >
          <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center px-6">
            {/* Brand Lockup Stage: [3D Colored Rubik's Cube Logo Slot] + [Right-Sliding 3D Monoton STRATA] */}
            <div className="flex items-center justify-center gap-4 sm:gap-7">
              {/* Target anchor slot where WebGL 3D Colored Rubik's Cube drops and settles */}
              <div
                ref={logoSlotRef}
                className="h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 shrink-0 relative"
                aria-label="STRATA 3D Colored Rubik's Cube Logo"
              >
                {/* Subtle architectural registration brackets framing the 3D Rubik's Cube Logo once landed */}
                <div
                  style={{ opacity: sec5SlideProgress }}
                  className="pointer-events-none absolute inset-1 transition-opacity duration-300"
                >
                  <span className="absolute left-0 top-0 h-2 w-2 border-l border-t border-pencil/60" />
                  <span className="absolute right-0 top-0 h-2 w-2 border-r border-t border-pencil/60" />
                  <span className="absolute bottom-0 left-0 h-2 w-2 border-b border-l border-pencil/60" />
                  <span className="absolute bottom-0 right-0 h-2 w-2 border-b border-r border-pencil/60" />
                </div>
              </div>

              {/* Hero's 3D Monoton Studio Name sliding smoothly in from the right */}
              <div className="overflow-visible">
                <div
                  style={{
                    opacity: sec5SlideProgress,
                    transform: `translate3d(${((1 - sec5SlideProgress) * 18).toFixed(2)}vw, 0, 0)`,
                  }}
                  className="will-change-transform"
                >
                  <div className="monoton-3d-lg text-4xl sm:text-6xl md:text-7xl leading-none select-none">
                    STRATA
                  </div>
                  <div className="mt-1.5 text-[10px] sm:text-[11px] tracking-[0.24em] text-graphite uppercase">
                    {lang === 'zh'
                      ? '小型客製化 3D 打印工作室'
                      : 'BESPOKE SMALL-BATCH 3D STUDIO'}
                  </div>
                </div>
              </div>
            </div>

            {/* Architectural datum divider line */}
            <div
              style={{
                transform: `scaleX(${sec5SlideProgress.toFixed(3)})`,
              }}
              className="my-10 h-[1px] w-full max-w-[420px] origin-center bg-hairline"
            />

            {/* Laser / Nozzle Line-Printed CONTACT US + Email + 3D Wireframe Copy Button */}
            <div className="pointer-events-auto flex flex-col items-center text-center">
              <NozzlePrintText
                progress={clamp01(sec5LaserProgress / 0.62)}
              >
                <h2 className="monoton-3d text-3xl sm:text-4xl md:text-5xl leading-tight select-none">
                  CONTACT US
                </h2>
              </NozzlePrintText>

              <div className="mt-6">
                <NozzlePrintText
                  progress={clamp01((sec5LaserProgress - 0.35) / 0.65)}
                >
                  <div className="px-3 py-1">
                    <WireframeCopyButton
                      email="hello@stratalab.studio"
                      lang={lang}
                    />
                  </div>
                </NozzlePrintText>
              </div>
            </div>

            {/* Minimal footer architectural colophon */}
            <footer
              style={{ opacity: clamp01((sec5LaserProgress - 0.6) / 0.4) }}
              className="absolute bottom-6 flex items-center gap-4 text-[10px] tracking-[0.2em] text-pencil uppercase tabular-nums"
            >
              <span>STRATA ATELIER</span>
              <span className="h-2 w-[1px] bg-hairline" />
              <span>0.12MM PRECISION</span>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
