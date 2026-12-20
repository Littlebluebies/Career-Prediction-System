// The sheet's mark set: one stroke weight, drawn on a 20-unit grid, sized by font size.
// Server- and client-safe (no hooks). Decorative unless given a label.

type Props = { className?: string; label?: string };

function Svg({ className = "", label, children, fill = "none" }: Props & { children: React.ReactNode; fill?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill={fill}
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

/** An empty slot's mark: a plus, never a cross. */
export const PlusIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M10 4.5v11M4.5 10h11" />
  </Svg>
);

export const CloseIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M6 6l8 8M14 6l-8 8" />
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

export const ArrowIcon = (p: Props) => (
  <Svg {...p}>
    <path d="M4 10h12M11 5l5 5-5 5" />
  </Svg>
);

const STAR = "M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z";

/** Evidence stars: `level` of three filled (ADR 0016). Always paired with "ระดับ N" text. */
export function Stars({ level, className = "" }: { level: number; className?: string }) {
  return (
    <span className={`inline-flex gap-px ${className}`} aria-hidden>
      {[1, 2, 3].map((n) => (
        <Svg key={n} fill={n <= level ? "currentColor" : "none"} className={n <= level ? "" : "opacity-40"}>
          <path d={STAR} />
        </Svg>
      ))}
    </span>
  );
}
