import React, { useEffect, useRef, useState } from 'react';

export interface SlicingParmSpec {
  id: string;
  code: string;
  labelEn: string;
  labelZh: string;
  target: number;
  decimals: number;
  unit: string;
  spinMin: number;
  spinMax: number;
}

interface RollingParmProps {
  spec: SlicingParmSpec;
  /** true once scroll reaches this parameter's slice threshold */
  active: boolean;
  /** true once the parameter locks onto its calibrated value */
  locked: boolean;
  lang: 'zh' | 'en';
}

export const RollingParm: React.FC<RollingParmProps> = ({
  spec,
  active,
  locked,
  lang,
}) => {
  const [displayNum, setDisplayNum] = useState<number>(spec.target);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);

    if (!active) {
      setDisplayNum(spec.spinMin);
      return;
    }

    if (locked) {
      setDisplayNum(spec.target);
      return;
    }

    // Rapid spinning/rolling calibration numbers while parameter is actively tuning
    let lastTick = 0;
    const spin = (now: number) => {
      if (now - lastTick > 42) {
        lastTick = now;
        const rand =
          spec.spinMin + Math.random() * (spec.spinMax - spec.spinMin);
        setDisplayNum(rand);
      }
      rafRef.current = requestAnimationFrame(spin);
    };
    rafRef.current = requestAnimationFrame(spin);

    return () => cancelAnimationFrame(rafRef.current);
  }, [active, locked, spec]);

  const formatted =
    spec.decimals === 0
      ? String(Math.round(displayNum)).padStart(2, '0')
      : displayNum.toFixed(spec.decimals);

  return (
    <div
      className={`transition-opacity duration-500 ${
        active ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex items-baseline justify-between gap-6 border-b border-hairline py-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-1.5 w-1.5 border border-ink transition-colors duration-300 ${
              locked ? 'bg-ink' : 'bg-transparent'
            }`}
          />
          <span className="text-[10px] tracking-[0.16em] text-pencil uppercase">
            {spec.code}
          </span>
          <span className="text-[11px] tracking-[0.1em] text-ink uppercase">
            {lang === 'zh' ? spec.labelZh : spec.labelEn}
          </span>
        </div>

        <div className="flex items-baseline gap-1 tabular-nums">
          <span
            className={`text-sm md:text-base font-medium tracking-[0.06em] ${
              locked ? 'text-ink' : 'text-graphite'
            }`}
          >
            {formatted}
          </span>
          {spec.unit ? (
            <span className="text-[10px] tracking-[0.1em] text-pencil">
              {spec.unit}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
