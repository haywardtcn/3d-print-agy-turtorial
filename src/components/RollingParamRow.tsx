import React, { useEffect, useRef, useState } from 'react';
import { SliceParamCopy } from '../data/copy';

interface RollingParamRowProps {
  param: SliceParamCopy;
  unlocked: boolean;
}

/**
 * Sequential Slicing Parameter Row:
 * - Fades in when unlocked and remains permanently visible throughout Section 2.
 * - Rolls numbers over 0.5s (500ms) using tabular-nums before locking crisply.
 * - NEVER applies CSS uppercase to scientific units (preserves exact 'µm' casing!).
 */
export const RollingParamRow: React.FC<RollingParamRowProps> = ({ param, unlocked }) => {
  const [displayNum, setDisplayNum] = useState<number>(0);
  const prevUnlockedRef = useRef(false);

  useEffect(() => {
    if (unlocked && !prevUnlockedRef.current) {
      prevUnlockedRef.current = true;
      const start = performance.now();
      const duration = 500; // exact 0.5s rolling-number lock

      let raf = 0;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        // Crisp ease-out quintic lock
        const eased = 1 - Math.pow(1 - t, 4);
        const val = param.target * eased;
        setDisplayNum(val);
        if (t < 1) {
          raf = window.requestAnimationFrame(step);
        } else {
          setDisplayNum(param.target);
        }
      };
      raf = window.requestAnimationFrame(step);
      return () => window.cancelAnimationFrame(raf);
    } else if (!unlocked && prevUnlockedRef.current) {
      prevUnlockedRef.current = false;
      setDisplayNum(0);
    }
  }, [unlocked, param.target]);

  const formatted =
    param.decimals > 0
      ? displayNum.toFixed(param.decimals)
      : String(Math.round(displayNum));

  return (
    <div
      className={`bg-[#FAFAFA]/95 border-l-2 border-[#111111] pl-3.5 pr-4 py-2 transition-all duration-300 ${
        unlocked
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      <div className="flex items-baseline justify-between gap-6">
        <span className="text-[13px] font-tech text-[#404040]">
          {param.label}
        </span>
        <span className="text-[14px] font-tech font-semibold text-[#111111] tabular-nums">
          {formatted} <span>{param.unit}</span>
        </span>
      </div>
      <div className="text-[12px] font-tech text-[#4A4A4A] mt-0.5">
        {param.note}
      </div>
    </div>
  );
};
