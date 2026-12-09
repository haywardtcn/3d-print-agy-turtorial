import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowDown, Check, Copy, RefreshDouble, Undo } from 'iconoir-react';
import { COPY, Lang } from './data/copy';
import { Preloader } from './components/Preloader';
import { Header } from './components/Header';
import { LeftNavRail } from './components/LeftNavRail';
import { RollingParamRow } from './components/RollingParamRow';
import {
  createStageController,
  NarrativeState,
  StageControllerHandle,
} from './three/StageController';

gsap.registerPlugin(ScrollTrigger);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('zh');
  const [webglReady, setWebglReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);

  const [activeSection, setActiveSection] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [s2Progress, setS2Progress] = useState(0);
  const [s3Progress, setS3Progress] = useState(0);
  const [s5Progress, setS5Progress] = useState(0);
  const [isCubeFocused, setIsCubeFocused] = useState(false);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<StageControllerHandle | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const t = COPY[lang];

  // 1. Wait for web fonts (Monoton + IBM Plex Mono + Noto Sans TC) with clean fallback timeout
  useEffect(() => {
    let mounted = true;
    const fallback = window.setTimeout(() => {
      if (mounted) setFontsReady(true);
    }, 1100);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (mounted) {
          window.clearTimeout(fallback);
          setFontsReady(true);
        }
      });
    } else {
      setFontsReady(true);
    }

    return () => {
      mounted = false;
      window.clearTimeout(fallback);
    };
  }, []);

  // 2. Initialize Three.js Unified Architectural Stage
  useEffect(() => {
    if (!canvasRef.current) return;

    const controller = createStageController(canvasRef.current, {
      onReady: () => setWebglReady(true),
      onCubeFocusChange: (focused) => setIsCubeFocused(focused),
    });
    stageRef.current = controller;

    return () => {
      controller.dispose();
      stageRef.current = null;
    };
  }, []);

  // 3. Initialize Lenis smooth scroll + GSAP ScrollTrigger narrative driver
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const computeNarrativeFromScroll = () => {
      const vh = Math.max(1, window.innerHeight);
      // Total height = 100 + 150 + 140 + 130 + 100 = 620vh -> maxScroll = 520vh (v in [0 .. 5.2])
      const v = window.scrollY / vh;

      // Section 1 -> 2 exit
      const s1Exit = clamp01((v - 0.12) / 0.78);

      // Section 2 (sticky pinned during v in [1.00 .. 1.50]):
      // Complete 100% of PARM locks and 3D slicing BEFORE v = 1.47 so zero text scrolls off early!
      const s2Prog = clamp01((v - 0.62) / 0.83);

      // Section 3 (sticky pinned during v in [2.50 .. 2.90]):
      // Complete 3 collision-free artisan sanding strokes cleanly while centered in viewport
      const s3Prog = clamp01((v - 2.08) / 0.80);

      // Section 4 (sticky pinned during v in [3.90 .. 4.20]):
      // Gravity drop & first full Rubik's Cube color reveal
      const s4Prog = clamp01((v - 3.38) / 0.68);

      // Section 5 (docks flush at bottom v = 5.20, zero overscroll):
      // Stylized Monoton colored cube logo + sliding 3D STRATA + laser-printed Contact block
      const s5Prog = clamp01((v - 4.38) / 0.78);

      let sec: 1 | 2 | 3 | 4 | 5 = 1;
      if (v < 0.72) sec = 1;
      else if (v < 2.05) sec = 2;
      else if (v < 3.42) sec = 3;
      else if (v < 4.55) sec = 4;
      else sec = 5;

      const state: NarrativeState = {
        activeSection: sec,
        s1Exit,
        s2Progress: s2Prog,
        s3Progress: s3Prog,
        s4Progress: s4Prog,
        s5Progress: s5Prog,
      };

      stageRef.current?.updateNarrative(state);
      setActiveSection(sec);
      setS2Progress(s2Prog);
      setS3Progress(s3Prog);
      setS5Progress(s5Prog);
    };

    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: computeNarrativeFromScroll,
    });

    window.addEventListener('resize', computeNarrativeFromScroll);
    computeNarrativeFromScroll();

    return () => {
      st.kill();
      window.removeEventListener('resize', computeNarrativeFromScroll);
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handlePreloaderFinished = useCallback(() => {
    setPreloaderDone(true);
    stageRef.current?.startHeroPrint();
  }, []);

  const scrollToSection = useCallback((sec: 1 | 2 | 3 | 4 | 5) => {
    const vh = window.innerHeight;
    // Exact pinned focal scroll offsets in vh units
    const targetVhMap: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0.0,
      2: 1.44,
      3: 2.68,
      4: 3.96,
      5: 5.2,
    };
    const targetPx = targetVhMap[sec] * vh;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetPx, { duration: 1.1 });
    } else {
      window.scrollTo({ top: targetPx, behavior: 'smooth' });
    }
  }, []);

  const handleCopyEmail = useCallback(async () => {
    const email = COPY[lang].contact.email;
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = email;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }, [lang]);

  // Live surface roughness Ra value in exact 'µm' casing for Section 3 (18.4 µm -> 0.6 µm)
  const polishProgress = clamp01((s3Progress - 0.1) / 0.78);
  const currentRaValue = (18.4 - polishProgress * 17.8).toFixed(1);

  // Laser-print raster reveal progress for Section 5 Contact Us block (0 -> 1)
  const laserReveal = clamp01((s5Progress - 0.22) / 0.68);
  const laserClipTopPct = Math.round((1 - laserReveal) * 100);

  return (
    <>
      {!preloaderDone && (
        <Preloader
          isReady={webglReady && fontsReady}
          lang={lang}
          onFinished={handlePreloaderFinished}
        />
      )}

      {/* Fixed Full-Viewport Unified Three.js Architectural Stage */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 w-screen h-screen block"
      />

      {/* Minimal Top Header (Wordmark Left, Language Switch Right — Zero Section Numbers) */}
      <Header
        lang={lang}
        onToggleLang={setLang}
        onLogoClick={() => scrollToSection(1)}
      />

      {/* Single-Source Vertical Navigation Rail (01 - 05) */}
      <LeftNavRail
        items={t.nav}
        activeSection={activeSection}
        onSelectSection={scrollToSection}
      />

      {/* Five-Act Architectural Narrative Container (Exact 620vh Total Height, Flush Bottom) */}
      <main className="relative z-10 w-full pointer-events-none">
        {/* ===================================================================
            SECTION 1 — HERO: MODEL PREPARATION (100vh, Open Stage, Zero Overlap)
            =================================================================== */}
        <section
          id="section-01"
          className="relative h-screen w-full flex flex-col justify-end"
        >
          {/* Concise single-line positioning caption tucked naturally right below printer base plate */}
          <div className="w-full pb-[14vh] sm:pb-[15.5vh] px-6 flex items-end justify-center">
            <p className="bg-[#FAFAFA]/95 px-4 py-1.5 border-t border-b border-[#111111]/25 text-[13px] font-tech text-[#404040] tracking-wide text-center">
              {t.hero.caption}
            </p>
          </div>

          {/* Non-blocking Scroll Cue on the Far Right Edge */}
          <button
            type="button"
            data-ui-control="true"
            onClick={() => scrollToSection(2)}
            className="pointer-events-auto absolute right-6 md:right-10 bottom-8 bg-[#FAFAFA] border border-[#111111] px-3.5 py-2 flex items-center gap-2 text-[13px] font-tech text-[#111111] hover:bg-[#111111] hover:text-[#FAFAFA] transition-colors cursor-pointer"
          >
            <span>{t.hero.scrollCue}</span>
            <ArrowDown width={15} height={15} strokeWidth={1.35} />
          </button>
        </section>

        {/* ===================================================================
            SECTION 2 — SLICING & PARAMETER SETUP (150vh + sticky top-0 h-screen)
            =================================================================== */}
        <section id="section-02" className="relative h-[150vh] w-full">
          <div className="sticky top-0 h-screen w-full flex flex-col justify-between">
            {/* Monumental Monoton Heading (Zero pre-heading, zero sub-heading clutter) */}
            <div className="pt-16 md:pt-20 px-6 flex justify-center">
              <h2 className="font-monoton text-[32px] sm:text-[40px] md:text-[48px] leading-none text-[#111111] bg-[#FAFAFA]/90 px-4 py-1">
                {t.slicing.heading}
              </h2>
            </div>

            {/* 5 Sequential Rolling Slicing Parameters (All remain visible in 100vh) */}
            <div className="pb-8 md:pb-12 pl-6 sm:pl-36 md:pl-44 pr-6 w-full max-w-[480px] sm:max-w-[540px]">
              <div className="flex flex-col gap-2.5">
                {t.slicing.params.map((param, idx) => {
                  const threshold = 0.04 + idx * 0.16; // 0.04, 0.20, 0.36, 0.52, 0.68
                  return (
                    <RollingParamRow
                      key={param.id}
                      param={param}
                      unlocked={s2Progress >= threshold}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3 — PRINTING & MANUAL HAND SANDING (140vh + sticky top-0 h-screen)
            =================================================================== */}
        <section id="section-03" className="relative h-[140vh] w-full">
          <div className="sticky top-0 h-screen w-full flex flex-col justify-between">
            {/* Monumental Monoton Heading */}
            <div className="pt-16 md:pt-20 px-6 flex justify-center">
              <h2 className="font-monoton text-[32px] sm:text-[40px] md:text-[48px] leading-none text-[#111111] bg-[#FAFAFA]/90 px-4 py-1">
                {t.sanding.heading}
              </h2>
            </div>

            {/* Boutique Artisan Finishing Telemetry (Exact 'µm' casing — ZERO uppercase!) */}
            <div className="pb-8 md:pb-12 pl-6 sm:pl-36 md:pl-44 pr-6 w-full max-w-[560px]">
              <div className="bg-[#FAFAFA]/95 border border-[#111111] p-4 flex flex-col gap-2.5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12px] font-tech text-[#404040]">
                    {t.sanding.processLabel}
                  </span>
                  <span className="text-[13px] font-tech font-medium text-[#111111]">
                    {t.sanding.processValue}
                  </span>
                </div>

                <div className="h-[1px] w-full bg-[#111111]/15" />

                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[13px] font-tech text-[#404040]">
                    {t.sanding.roughnessLabel}
                  </span>
                  {/* Strictly preserve lowercase 'µm' — never apply uppercase class! */}
                  <span className="text-[15px] font-tech font-semibold text-[#111111] tabular-nums">
                    {currentRaValue} µm
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[13px] font-tech text-[#404040]">
                    {t.sanding.toleranceLabel}
                  </span>
                  <span className="text-[13px] font-tech font-medium text-[#111111] tabular-nums">
                    {t.sanding.toleranceValue}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 4 — GRAVITY DROP & INTERACTIVE COLORED RUBIK'S CUBE (130vh)
            =================================================================== */}
        <section id="section-04" className="relative h-[130vh] w-full">
          <div className="sticky top-0 h-screen w-full flex flex-col justify-between items-center">
            {/* Monumental Monoton Heading — Always remains visible in Focus Mode */}
            <div className="pt-16 md:pt-20 px-6 flex flex-col items-center gap-2">
              <h2 className="font-monoton text-[32px] sm:text-[40px] md:text-[48px] leading-none text-[#111111] bg-[#FAFAFA]/90 px-4 py-1">
                {t.assembled.heading}
              </h2>

              {/* Auxiliary Hint — Automatically fades out during Cube Hover / Interaction Focus Mode */}
              <p
                className={`bg-[#FAFAFA]/95 px-3.5 py-1 border border-[#111111]/20 text-[13px] font-tech text-[#404040] text-center transition-opacity duration-200 ${
                  isCubeFocused ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {t.assembled.hint}
              </p>
            </div>

            {/* High-Contrast Playable Controls (Opaque #FAFAFA backing, 1px solid #111111) */}
            <div
              data-ui-control="true"
              onPointerEnter={() => setIsCubeFocused(false)}
              className={`pointer-events-auto pb-8 md:pb-11 px-6 flex items-center gap-4 transition-opacity duration-200 ${
                isCubeFocused ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <button
                type="button"
                onClick={() => stageRef.current?.scrambleCube()}
                className="arch-btn px-5 py-2.5 flex items-center gap-2 font-medium"
              >
                <RefreshDouble width={15} height={15} strokeWidth={1.35} />
                <span>{t.assembled.scramble}</span>
              </button>

              <button
                type="button"
                onClick={() => stageRef.current?.resetCube()}
                className="arch-btn px-5 py-2.5 flex items-center gap-2 font-medium"
              >
                <Undo width={15} height={15} strokeWidth={1.35} />
                <span>{t.assembled.reset}</span>
              </button>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 5 — FINALE: STYLIZED LOGO & LASER-PRINTED CONTACT (100vh Flush)
            =================================================================== */}
        <section
          id="section-05"
          className="relative h-screen w-full flex flex-col justify-end items-center"
        >
          {/* Lower Safe Zone (52%..90% vh) below the 3D [Colored Cube Logo + STRATA] Lockup */}
          <div className="w-full max-w-[640px] px-6 pb-12 md:pb-14 flex flex-col items-center">
            <div className="relative w-full flex flex-col items-center">
              {/* Active Horizontal Laser / Nozzle Scan Hairline during print-in */}
              {laserReveal > 0.02 && laserReveal < 0.98 && (
                <div
                  aria-hidden="true"
                  style={{ bottom: `${Math.round(laserReveal * 100)}%` }}
                  className="laser-scan-bar absolute left-8 right-8 h-[1.5px] bg-[#111111] z-20 pointer-events-none"
                />
              )}

              {/* Bottom-to-Top Layered Raster Print Reveal Block */}
              <div
                style={{
                  clipPath: `inset(${laserClipTopPct}% -12px -12px -12px)`,
                }}
                className="w-full flex flex-col items-center text-center transition-[clip-path] duration-75"
              >
                <h2 className="font-monoton text-[32px] sm:text-[42px] md:text-[50px] leading-none text-[#111111] bg-[#FAFAFA]/95 px-5 py-1.5">
                  {t.contact.heading}
                </h2>

                <p className="mt-3 bg-[#FAFAFA]/95 px-4 py-1 text-[13px] md:text-[14px] font-tech text-[#404040]">
                  {t.contact.commissionLine}
                </p>

                {/* High-Contrast Email & Dimensional Wireframe Copy Button */}
                <div
                  data-ui-control="true"
                  className="pointer-events-auto mt-6 flex flex-col sm:flex-row items-center gap-3.5 bg-[#FAFAFA] border border-[#111111] p-2.5 sm:pl-5 sm:pr-2.5 sm:py-2"
                >
                  <a
                    href={`mailto:${t.contact.email}`}
                    className="text-[14px] md:text-[15px] font-tech font-medium text-[#111111] hover:underline tracking-wide"
                  >
                    {t.contact.email}
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label={t.contact.copyBtn}
                    className="arch-wire-box px-4 py-2 flex items-center gap-2 text-[13px] font-tech font-medium text-[#111111] hover:bg-[#111111] hover:text-[#FAFAFA] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check width={15} height={15} strokeWidth={1.35} />
                        <span>{t.contact.copiedBtn}</span>
                      </>
                    ) : (
                      <>
                        <Copy width={15} height={15} strokeWidth={1.35} />
                        <span>{t.contact.copyBtn}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-6 bg-[#FAFAFA]/90 px-3 py-0.5 text-[12px] font-tech text-[#4A4A4A] tracking-[0.14em]">
                  {t.contact.studioSpec}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
};
