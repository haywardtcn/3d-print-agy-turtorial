import React, { useEffect, useRef, useState } from 'react';
import lottie from 'lottie-web/build/player/lottie_light';
import type { AnimationItem } from 'lottie-web';
import gsap from 'gsap';
import preloaderPrinterData from '../assets/lottie/preloaderPrinter.json';

interface PreloaderProps {
  webglReady: boolean;
  onComplete: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ webglReady, onComplete }) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const lottieContainerRef = useRef<HTMLDivElement | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [minDurationDone, setMinDurationDone] = useState(false);
  const [layerMm, setLayerMm] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // Mount local Bodymovin Lottie animation (3D Printer + spinning spool + nozzle printing 3D "LOADING")
  useEffect(() => {
    if (!lottieContainerRef.current) return;
    const anim: AnimationItem = lottie.loadAnimation({
      container: lottieContainerRef.current,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: preloaderPrinterData,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
        progressiveLoad: false,
      },
    });

    return () => {
      anim.destroy();
    };
  }, []);

  // Ensure Monoton & IBM Plex Mono fonts are completely ready (prevents any unstyled text flash)
  useEffect(() => {
    let active = true;
    const checkFonts = async () => {
      try {
        if ('fonts' in document) {
          await Promise.all([
            document.fonts.load('400 48px "Monoton"'),
            document.fonts.load('400 14px "IBM Plex Mono"'),
            document.fonts.ready,
          ]);
        }
      } catch {
        // Ignore font observer fallback issues
      }
      if (active) setFontsLoaded(true);
    };
    checkFonts();
    return () => {
      active = false;
    };
  }, []);

  // Let visitor appreciate at least one crisp 3D printer LOADING raster cycle (~2.25s) while ticking Z-height
  useEffect(() => {
    const start = performance.now();
    const totalMs = 2250;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min((now - start) / totalMs, 1);
      setLayerMm(pct * 12.4);
      if (pct < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setMinDurationDone(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Architectural upward curtain reveal once WebGL + Monoton Font + Lottie cycle are ready
  useEffect(() => {
    if (!webglReady || !fontsLoaded || !minDurationDone || dismissed) return;
    if (!overlayRef.current) return;

    const tl = gsap.timeline({
      onComplete: () => {
        setDismissed(true);
        onComplete();
      },
    });

    tl.to(overlayRef.current, {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: 0.9,
      ease: 'power3.inOut',
    });

    return () => {
      tl.kill();
    };
  }, [webglReady, fontsLoaded, minDurationDone, dismissed, onComplete]);

  if (dismissed) return null;

  return (
    <div
      ref={overlayRef}
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper px-6 select-none"
      role="status"
      aria-live="polite"
      aria-label="Preparing 3D module"
    >
      {/* Subtle perimeter architectural drafting frame */}
      <div className="pointer-events-none absolute inset-5 border border-hairline/70" />
      <div className="pointer-events-none absolute left-5 top-5 h-3 w-3 border-l border-t border-ink" />
      <div className="pointer-events-none absolute right-5 top-5 h-3 w-3 border-r border-t border-ink" />
      <div className="pointer-events-none absolute bottom-5 left-5 h-3 w-3 border-b border-l border-ink" />
      <div className="pointer-events-none absolute bottom-5 right-5 h-3 w-3 border-b border-r border-ink" />

      {/* Local Lottie Vector Sketch Animation: Compact 3D Printer + Spinning Spool + 3D "LOADING" */}
      <div
        ref={lottieContainerRef}
        className="w-full max-w-[540px] aspect-[720/460]"
      />

      {/* Minimal tabular Z-layer deposition readout */}
      <div className="mt-2 flex items-center gap-6 border-t border-hairline pt-3 text-[11px] tracking-[0.18em] text-graphite uppercase tabular-nums">
        <span>Z-AXIS {layerMm.toFixed(2)} MM</span>
        <span className="h-2.5 w-[1px] bg-hairline" />
        <span>NOZZLE 0.4MM // 3D MODULE INITIALIZING</span>
      </div>
    </div>
  );
};
