import type { ReactNode } from "react";

interface BlockProps {
  label: string;
  color: string;
  // Which side of the drawing stays visible when the block is narrower or shorter than it.
  align: string;
  children: ReactNode;
}

function Block({ label, color, align, children }: BlockProps) {
  return (
    <div className="relative min-h-0 min-w-0 overflow-hidden" style={{ backgroundColor: color }}>
      <svg viewBox="0 0 500 500" preserveAspectRatio={`${align} slice`} className="absolute inset-0 h-full w-full" aria-hidden>
        {children}
      </svg>
      <p className="absolute left-4 top-3 text-sm font-semibold text-[#16191E] sm:left-6 sm:top-5 sm:text-lg lg:left-8 lg:top-7 lg:text-2xl">
        {label}
      </p>
    </div>
  );
}

const shape = (delay: number) => ({ className: "poster-shape", style: { animationDelay: `${delay}ms` } });

/** The 50/30/20 rule as a geometric poster: each block takes exactly its share of the area. */
export default function Poster() {
  return (
    <div className="grid h-full grid-cols-2">
      <Block label="50 Needs" color="#E9B96C" align="xMaxYMid">
        <circle cx="500" cy="250" r="250" fill="#D9A04A" {...shape(0)} />
        <circle cx="500" cy="250" r="125" fill="#16191E" {...shape(120)} />
      </Block>
      <div className="grid min-h-0 grid-rows-[3fr_2fr]">
        <Block label="30 Wants" color="#C0B9FF" align="xMinYMax">
          <circle cx="0" cy="500" r="420" fill="#A49AF5" {...shape(200)} />
          <circle cx="0" cy="500" r="210" fill="#F4F1EA" {...shape(280)} />
        </Block>
        <Block label="20 Savings" color="#FFC8E4" align="xMaxYMax">
          <circle cx="330" cy="330" r="130" fill="#F09CC6" {...shape(360)} />
        </Block>
      </div>
    </div>
  );
}
