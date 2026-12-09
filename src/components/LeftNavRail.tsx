import React from 'react';
import { SectionMeta } from '../data/copy';

interface LeftNavRailProps {
  items: SectionMeta[];
  activeSection: 1 | 2 | 3 | 4 | 5;
  onSelectSection: (index: 1 | 2 | 3 | 4 | 5) => void;
}

/**
 * Single-Source Vertical Navigation Rail (01 - 05):
 * - Chapter numbers appear ONLY here across the entire page.
 * - Active chapter: permanently displays "— 0X TITLE" in high-contrast #111111.
 * - Inactive chapters: show only "0X" (#555555, contrast > 7:1 on #FAFAFA) by default,
 *   and smoothly reveal the chapter title on mouse hover.
 */
export const LeftNavRail: React.FC<LeftNavRailProps> = ({
  items,
  activeSection,
  onSelectSection,
}) => {
  return (
    <nav
      aria-label="Chapter Navigation"
      className="fixed left-5 md:left-10 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-3 pointer-events-none"
    >
      {items.map((item, idx) => {
        const secNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
        const isActive = activeSection === secNum;

        return (
          <button
            key={item.id}
            type="button"
            data-ui-control="true"
            onClick={() => onSelectSection(secNum)}
            aria-current={isActive ? 'step' : undefined}
            className="group pointer-events-auto flex items-center text-left py-1 px-2 bg-[#FAFAFA]/95 border border-transparent hover:border-[#111111]/30 focus:outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#111111] focus-visible:outline-offset-2 transition-colors cursor-pointer w-fit"
          >
            <span
              aria-hidden="true"
              className={`inline-block h-[1px] bg-[#111111] transition-all duration-200 mr-2 ${
                isActive ? 'w-4 opacity-100' : 'w-0 opacity-0 group-hover:w-3 group-hover:opacity-100'
              }`}
            />
            <span
              className={`text-[13px] font-tech tabular-nums transition-colors duration-150 ${
                isActive
                  ? 'text-[#111111] font-semibold'
                  : 'text-[#555555] group-hover:text-[#111111]'
              }`}
            >
              {item.num}
            </span>
            <span
              className={`overflow-hidden whitespace-nowrap text-[13px] font-tech transition-all duration-200 ${
                isActive
                  ? 'max-w-[160px] opacity-100 ml-2.5 text-[#111111] font-medium'
                  : 'max-w-0 opacity-0 ml-0 text-[#111111] group-hover:max-w-[160px] group-hover:opacity-100 group-hover:ml-2.5'
              }`}
            >
              {item.railTitle}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
