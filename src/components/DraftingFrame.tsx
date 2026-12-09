import React from 'react';

interface DraftingFrameProps {
  activeSection: 1 | 2 | 3 | 4 | 5;
  lang: 'zh' | 'en';
  onToggleLang: () => void;
  onJumpSection: (sec: 1 | 2 | 3 | 4 | 5) => void;
}

const SECTION_LABELS: Record<1 | 2 | 3 | 4 | 5, { zh: string; en: string }> = {
  1: { zh: '準備模型', en: 'MODEL PREP' },
  2: { zh: '切片參數', en: 'SLICING PARM' },
  3: { zh: '手工打磨', en: 'HAND SANDING' },
  4: { zh: '成品互動', en: 'PLAYABLE CUBE' },
  5: { zh: '品牌聯絡', en: 'CONTACT' },
};

export const DraftingFrame: React.FC<DraftingFrameProps> = ({
  activeSection,
  lang,
  onToggleLang,
  onJumpSection,
}) => {
  const sections: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      {/* Subtle architectural sheet corner ticks */}
      <div className="absolute left-4 top-4 h-3.5 w-3.5 border-l border-t border-pencil/70 md:left-7 md:top-6" />
      <div className="absolute right-4 top-4 h-3.5 w-3.5 border-r border-t border-pencil/70 md:right-7 md:top-6" />
      <div className="absolute bottom-4 left-4 h-3.5 w-3.5 border-b border-l border-pencil/70 md:bottom-6 md:left-7" />
      <div className="absolute bottom-4 right-4 h-3.5 w-3.5 border-b border-r border-pencil/70 md:bottom-6 md:right-7" />

      {/* Top minimal architectural header datum */}
      <header className="flex items-center justify-between px-6 pt-5 md:px-10 md:pt-7">
        <div className="flex items-center gap-3 text-[10px] tracking-[0.2em] text-graphite uppercase tabular-nums">
          <span className="font-display text-sm tracking-[0.14em] text-ink">
            STRATA
          </span>
          <span className="hidden h-2.5 w-[1px] bg-hairline sm:inline-block" />
          <span className="hidden sm:inline">
            0{activeSection} / 05 — {SECTION_LABELS[activeSection][lang]}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          className="pointer-events-auto border-b border-hairline pb-0.5 text-[10px] tracking-[0.2em] text-graphite uppercase transition-colors hover:border-ink hover:text-ink tabular-nums"
        >
          {lang === 'zh' ? '繁中 / EN' : 'EN / 繁中'}
        </button>
      </header>

      {/* Left vertical drafting elevation scale ticks for 5 chapters */}
      <nav
        aria-label="Story chapters"
        className="pointer-events-auto fixed left-5 top-1/2 hidden -translate-y-1/2 flex-col gap-5 md:left-8 md:flex"
      >
        {sections.map((sec) => {
          const isCurrent = sec === activeSection;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => onJumpSection(sec)}
              className="group flex items-center gap-2.5 text-left focus:outline-none"
              aria-label={`Section 0${sec}: ${SECTION_LABELS[sec][lang]}`}
            >
              <span
                className={`block h-[1px] transition-all duration-300 ${
                  isCurrent
                    ? 'w-6 bg-ink'
                    : 'w-2.5 bg-pencil/60 group-hover:w-4 group-hover:bg-ink'
                }`}
              />
              <span
                className={`text-[10px] tracking-[0.16em] tabular-nums transition-colors ${
                  isCurrent
                    ? 'text-ink font-medium'
                    : 'text-pencil/70 group-hover:text-ink'
                }`}
              >
                0{sec}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
