import React from 'react';
import { Lang } from '../data/copy';

interface HeaderProps {
  lang: Lang;
  onToggleLang: (next: Lang) => void;
  onLogoClick: () => void;
}

/**
 * Minimal Top Header:
 * - Left: Ultra-fine 1px isometric wireframe micro-cube + lightweight Monoton STRATA wordmark
 *         (STRICTLY NO section numbers or titles in header!)
 * - Right: Lightweight Architectural Wireframe language switch (繁 / EN) using 1px solid #111111 underline
 */
export const Header: React.FC<HeaderProps> = ({ lang, onToggleLang, onLogoClick }) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-16 px-6 md:px-10 flex items-center justify-between pointer-events-none">
      <button
        type="button"
        data-ui-control="true"
        onClick={onLogoClick}
        className="group pointer-events-auto bg-[#FAFAFA]/92 px-2.5 py-1.5 flex items-center gap-2.5 text-[#111111] cursor-pointer transition-opacity hover:opacity-80"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <polygon
            points="10,1.6 17.6,6 17.6,14 10,18.4 2.4,14 2.4,6"
            stroke="#111111"
            strokeWidth="1"
          />
          <polygon
            points="10,4.3 15.2,7.3 15.2,12.7 10,15.7 4.8,12.7 4.8,7.3"
            stroke="#111111"
            strokeWidth="0.75"
          />
          <polyline
            points="2.4,6 10,10.4 17.6,6"
            stroke="#111111"
            strokeWidth="0.9"
          />
          <line
            x1="10"
            y1="10.4"
            x2="10"
            y2="18.4"
            stroke="#111111"
            strokeWidth="0.9"
          />
        </svg>
        <span className="font-monoton text-[18px] md:text-[19px] leading-none tracking-[0.08em] text-[#111111]">
          STRATA
        </span>
      </button>

      <div
        data-ui-control="true"
        role="group"
        aria-label="Language switch"
        className="pointer-events-auto flex items-center gap-2 bg-[#FAFAFA]/92 px-2.5 py-1"
      >
        <button
          type="button"
          onClick={() => onToggleLang('zh')}
          className={`px-1 py-0.5 text-[13px] font-tech transition-colors cursor-pointer border-b ${
            lang === 'zh'
              ? 'text-[#111111] font-medium border-[#111111]'
              : 'text-[#555555] hover:text-[#111111] border-transparent'
          }`}
        >
          繁
        </button>
        <span className="text-[12px] font-tech text-[#8A8A8A] select-none" aria-hidden="true">
          /
        </span>
        <button
          type="button"
          onClick={() => onToggleLang('en')}
          className={`px-1 py-0.5 text-[13px] font-tech transition-colors cursor-pointer border-b ${
            lang === 'en'
              ? 'text-[#111111] font-medium border-[#111111]'
              : 'text-[#555555] hover:text-[#111111] border-transparent'
          }`}
        >
          EN
        </button>
      </div>
    </header>
  );
};
