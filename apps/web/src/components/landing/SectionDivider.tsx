'use client';

import { motion } from 'framer-motion';

interface SectionDividerProps {
  chapter: string;
  label: string;
}

/**
 * Intuitive broadsheet chapter break band separating major sections with a
 * drawing brass double rule and centered compass notch.
 */
export function SectionDivider({ chapter, label }: SectionDividerProps) {
  return (
    <div
      aria-hidden="true"
      className="relative bg-[#050506] border-b border-[#F0ECE4]/12 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto border-x border-[#F0ECE4]/10 px-4 sm:px-10 lg:px-14 py-6 sm:py-9">
        <div className="flex items-center gap-3 sm:gap-6">
          <motion.span
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left' }}
            className="h-[1px] min-w-[20px] flex-1 bg-gradient-to-r from-transparent via-[#D4B47C]/45 to-[#D4B47C]/70"
          />

          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 max-w-full">
            <span className="w-1.5 h-1.5 rotate-45 border border-[#D4B47C] bg-[#A61C26] shrink-0" />
            <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-3 text-center min-w-0">
              <span className="font-mono text-[9.5px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.26em] text-[#D4B47C] whitespace-nowrap">
                {chapter}
              </span>
              <span className="hidden sm:inline text-[#F0ECE4]/25">·</span>
              <span className="font-mono text-[9.5px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.22em] text-[#98938B] break-words">
                {label}
              </span>
            </div>
            <span className="w-1.5 h-1.5 rotate-45 border border-[#D4B47C] bg-[#A61C26] shrink-0" />
          </div>

          <motion.span
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'right' }}
            className="h-[1px] min-w-[20px] flex-1 bg-gradient-to-l from-transparent via-[#D4B47C]/45 to-[#D4B47C]/70"
          />
        </div>
      </div>
    </div>
  );
}
