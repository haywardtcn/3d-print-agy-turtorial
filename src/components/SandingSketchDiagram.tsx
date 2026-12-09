import React, { useEffect, useRef } from 'react';
import lottie from 'lottie-web/build/player/lottie_light';
import type { AnimationItem } from 'lottie-web';
import sandingToolsData from '../assets/lottie/sandingTools.json';

interface SandingSketchDiagramProps {
  sandingProgress: number;
  lang: 'zh' | 'en';
}

/**
 * Architectural vector sketch diagram (powered by local Bodymovin Lottie JSON)
 * showing handheld precision sanding block & needle file (NO human hands)
 * smoothing coarse printed layer striations.
 */
export const SandingSketchDiagram: React.FC<SandingSketchDiagramProps> = ({
  sandingProgress,
  lang,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const anim: AnimationItem = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: sandingToolsData,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
      },
    });

    return () => {
      anim.destroy();
    };
  }, []);

  // Surface roughness Ra drops from 12.4 um (raw FDM print) down to 0.8 um (hand-polished)
  const roughnessRa = (12.4 - sandingProgress * 11.6).toFixed(1);
  const gritStage =
    sandingProgress < 0.35
      ? '400# DEBURR'
      : sandingProgress < 0.72
      ? '800# WET SAND'
      : '1500# MATTE FINISH';

  return (
    <div className="w-full max-w-[330px] border-t border-b border-hairline/90 bg-paper/75 backdrop-blur-[1px] py-2.5">
      <div className="flex items-center justify-between px-1 text-[10px] tracking-[0.15em] text-pencil uppercase tabular-nums">
        <span>{lang === 'zh' ? '手工修邊與細目打磨' : 'MANUAL TOOLING'}</span>
        <span>{gritStage}</span>
      </div>

      <div
        ref={containerRef}
        className="w-full aspect-[640/300]"
        aria-label="Architectural sketch of sanding block and needle file smoothing 3D printed cubie layers"
      />

      <div className="flex items-center justify-between border-t border-hairline/70 pt-2 px-1 text-[10px] tracking-[0.14em] text-graphite uppercase tabular-nums">
        <span>{lang === 'zh' ? '表面粗糙度' : 'SURFACE ROUGHNESS'}</span>
        <span className="text-ink font-medium">Ra {roughnessRa} μm</span>
      </div>
    </div>
  );
};
