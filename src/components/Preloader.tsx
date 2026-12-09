import React, { useEffect, useMemo, useRef, useState } from 'react';
import lottie, { AnimationItem } from 'lottie-web';
import { createPreloaderLottieData } from '../data/preloaderLottie';
import { COPY, Lang } from '../data/copy';

interface PreloaderProps {
  isReady: boolean;
  lang: Lang;
  onFinished: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ isReady, lang, onFinished }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const acceleratedRef = useRef(false);
  const completedRef = useRef(false);
  const mountTimeRef = useRef<number>(performance.now());

  const [progressPct, setProgressPct] = useState(0);
  const [phase, setPhase] = useState<'printing' | 'accelerating' | 'complete'>('printing');
  const [exiting, setExiting] = useState(false);

  const animationData = useMemo(() => createPreloaderLottieData(), []);

  useEffect(() => {
    if (!containerRef.current) return;
    mountTimeRef.current = performance.now();

    const anim = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop: false,
      autoplay: true,
      animationData,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
        progressiveLoad: false,
      },
    });

    // Nominal speed ~0.92x so normal pass feels tactile before ready acceleration
    anim.setSpeed(0.92);
    animRef.current = anim;

    const handleEnterFrame = () => {
      if (!anim.totalFrames) return;
      const pct = Math.min(100, Math.round((anim.currentFrame / anim.totalFrames) * 100));
      setProgressPct(pct);
    };

    const handleComplete = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      setProgressPct(100);
      setPhase('complete');

      // Hold ~250ms on the complete "LOADING" frame, then unveil Hero smoothly
      window.setTimeout(() => {
        setExiting(true);
        window.setTimeout(() => {
          onFinished();
        }, 420);
      }, 250);
    };

    anim.addEventListener('enterFrame', handleEnterFrame);
    anim.addEventListener('complete', handleComplete);

    return () => {
      anim.removeEventListener('enterFrame', handleEnterFrame);
      anim.removeEventListener('complete', handleComplete);
      anim.destroy();
      animRef.current = null;
    };
  }, [animationData, onFinished]);

  // Smoothly accelerate playback to 2.8x once WebGL + fonts are ready (never cut mid-drawing!)
  useEffect(() => {
    if (!isReady || acceleratedRef.current) return;

    const elapsed = performance.now() - mountTimeRef.current;
    // Let normal printing run at least 650ms so the user appreciates the connected spool-to-nozzle motion
    const delay = Math.max(0, 650 - elapsed);

    const timer = window.setTimeout(() => {
      if (acceleratedRef.current || completedRef.current) return;
      acceleratedRef.current = true;
      setPhase('accelerating');
      if (animRef.current) {
        animRef.current.setSpeed(2.85);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isReady]);

  const statusText = COPY[lang].preloaderStatus[phase];

  return (
    <div
      aria-label="Loading STRATA 3D Studio"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAFAFA] transition-opacity duration-400 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-[620px] px-6 flex flex-col items-center">
        <div
          ref={containerRef}
          className="w-full aspect-[640/400]"
        />

        <div className="w-full max-w-[440px] mt-2 pt-3 border-t border-[#111111]/20 flex items-center justify-between text-[13px] font-tech">
          <span className="text-[#404040] tracking-wide">{statusText}</span>
          <span className="text-[#111111] font-medium tabular-nums">
            {String(progressPct).padStart(3, '0')} %
          </span>
        </div>
      </div>
    </div>
  );
};
