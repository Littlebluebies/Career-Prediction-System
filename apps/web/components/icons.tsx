// The record's mark set: one stroke weight, drawn on a 20-unit grid, sized by font size.
// Server- and client-safe (no hooks). Decorative unless given a label.

type Props = { className?: string; label?: string };

function Svg({ className = "", label, children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block size-[1em] shrink-0 align-[-0.125em] ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </svg>
  );
}

export const CheckIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M4.5 10.5l3.5 3.5 7.5-8" />
  </Svg>
);

/** A skill not yet found in the resume: an open ring, never a cross. */
export const OpenIcon = (p: Props) => (
  <Svg {...p}>
    <circle cx="10" cy="10" r="5.5" />
  </Svg>
);

export const AlertIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M10 3.5l7 12.5H3z" />
    <path d="M10 8.5v3.5M10 14.2v.1" />
  </Svg>
);

export const DownloadIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12" />
  </Svg>
);

export const ChevronIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M8 5l5 5-5 5" />
  </Svg>
);

/**
 * The record's seal: issued on the rank-1 family. `draw` plays the ring once (static under
 * reduced motion). The rank word sits beside it as real text (14px floor), not inside.
 */
export function Seal({ rank = 1, draw = true, className = "" }: { rank?: number; draw?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 112 112" className={`shrink-0 text-primary ${className}`} aria-hidden>
      <circle cx="56" cy="56" r="50" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2" />
      <circle
        className={draw ? "seal-ring" : undefined}
        cx="56"
        cy="56"
        r="48"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        transform="rotate(-90 56 56)"
      />
      <circle cx="56" cy="56" r="40" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
      <text x="56" y="70" textAnchor="middle" fill="currentColor" fontSize="40" fontWeight="700">
        {rank}
      </text>
    </svg>
  );
}
