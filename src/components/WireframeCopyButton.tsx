import React, { useState } from 'react';
import { Check, Copy } from 'iconoir-react';

interface WireframeCopyButtonProps {
  email: string;
  lang: 'zh' | 'en';
}

/**
 * Dimensional 3D Isometric Wireframe Copy Button (strictly monochrome, 0px radius)
 * Uses iconoir-react strokeWidth={1.25} + real clipboard copy feedback.
 */
export const WireframeCopyButton: React.FC<WireframeCopyButtonProps> = ({
  email,
  lang,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary input
      const input = document.createElement('input');
      input.value = email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="inline-flex flex-col items-center gap-2.5">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <a
          href={`mailto:${email}`}
          className="border-b border-ink/40 pb-0.5 text-sm md:text-base tracking-[0.14em] text-ink transition-colors hover:border-ink"
        >
          {email}
        </a>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={
            copied
              ? lang === 'zh'
                ? '已複製聯絡電郵'
                : 'Email copied'
              : lang === 'zh'
              ? '複製聯絡電郵'
              : 'Copy contact email'
          }
          className="group relative inline-flex h-11 w-11 items-center justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-ink"
        >
          {/* 3D Isometric Extruded Architectural Wireframe Frame */}
          <svg
            viewBox="0 0 48 48"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Soft architectural cast shadow */}
            <polygon
              points="10,12 46,12 46,44 10,44"
              fill="rgba(17,17,17,0.06)"
            />
            {/* Back isometric extruded wireframe plane */}
            <rect
              x="9"
              y="3"
              width="34"
              height="34"
              fill="none"
              stroke="#8C8C8C"
              strokeWidth="0.75"
            />
            {/* 4 corner isometric depth connector struts */}
            <line x1="3" y1="9" x2="9" y2="3" stroke="#8C8C8C" strokeWidth="0.75" />
            <line x1="37" y1="9" x2="43" y2="3" stroke="#8C8C8C" strokeWidth="0.75" />
            <line x1="3" y1="43" x2="9" y2="37" stroke="#8C8C8C" strokeWidth="0.75" />
            <line x1="37" y1="43" x2="43" y2="37" stroke="#8C8C8C" strokeWidth="0.75" />
            {/* Front drafting plane */}
            <rect
              x="3"
              y="9"
              width="34"
              height="34"
              fill={copied ? '#111111' : '#FAFAFA'}
              stroke="#111111"
              strokeWidth="1"
              className="transition-transform duration-150 group-hover:translate-x-[1.5px] group-hover:-translate-y-[1.5px] group-active:translate-x-[3px] group-active:-translate-y-[3px]"
            />
          </svg>

          {/* Iconoir fine line icon centered on front plane */}
          <span
            className={`relative -ml-[6px] mt-[6px] flex items-center justify-center transition-transform duration-150 group-hover:translate-x-[1.5px] group-hover:-translate-y-[1.5px] group-active:translate-x-[3px] group-active:-translate-y-[3px] ${
              copied ? 'text-paper' : 'text-ink'
            }`}
          >
            {copied ? (
              <Check width={17} height={17} strokeWidth={1.25} />
            ) : (
              <Copy width={17} height={17} strokeWidth={1.25} />
            )}
          </span>
        </button>
      </div>

      {/* Crisp minimal hairline confirmation feedback */}
      <div
        className={`flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase transition-opacity duration-300 tabular-nums ${
          copied ? 'opacity-100 text-ink' : 'opacity-0 text-pencil'
        }`}
        aria-live="polite"
      >
        <span className="inline-block h-[1px] w-4 bg-ink" />
        <span>
          {lang === 'zh' ? '已複製至剪貼簿 // COPIED' : 'COPIED TO CLIPBOARD'}
        </span>
        <span className="inline-block h-[1px] w-4 bg-ink" />
      </div>
    </div>
  );
};
