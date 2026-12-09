import React from 'react';

interface NozzlePrintTextProps {
  /** 0 to 1 layer-by-layer deposition progress (0 = unprinted, 1 = complete) */
  progress: number;
  children: React.ReactNode;
  className?: string;
}

/**
 * Layer-by-layer 3D Nozzle / Laser Raster Print Reveal wrapper.
 * Reveals dimensional typography from bottom layer to top layer (or top-down laser pass)
 * accompanied by a reciprocating horizontal print head scan line & nozzle crosshair.
 */
export const NozzlePrintText: React.FC<NozzlePrintTextProps> = ({
  progress,
  children,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const topClipPct = (1 - clamped) * 100;
  const isPrinting = clamped > 0.015 && clamped < 0.985;

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Ghosted ultra-faint architectural pencil construction blueprint underneath */}
      <div className="opacity-[0.08] select-none pointer-events-none" aria-hidden="true">
        {children}
      </div>

      {/* Layer-by-layer deposited 3D ink structure */}
      <div
        className="absolute inset-0"
        style={{
          clipPath: `inset(${topClipPct.toFixed(1)}% 0% 0% 0%)`,
        }}
      >
        {children}
      </div>

      {/* Active Reciprocating Print Head Nozzle / Laser Scan Line */}
      {isPrinting ? (
        <div
          className="pointer-events-none absolute left-0 right-0 z-10 h-[1px] bg-ink/80"
          style={{ top: `${topClipPct.toFixed(1)}%` }}
          aria-hidden="true"
        >
          {/* Moving nozzle deposition tip */}
          <div className="animate-nozzle-x absolute -top-[5px] h-[10px] w-[1px] bg-ink">
            <div className="absolute -left-[4px] top-[5px] h-[1px] w-[9px] bg-ink" />
            <div className="absolute -left-[2px] -top-[4px] h-[4px] w-[5px] border border-ink bg-paper" />
          </div>
        </div>
      ) : null}
    </div>
  );
};
