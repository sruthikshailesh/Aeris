interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

/**
 * Minimal geometric Aeris mark: open atmospheric horizon with two airflow lines.
 * Flat single-weight strokes that inherit theme ink color + condition accent.
 */
export function Logo({ className = '', showWordmark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Horizon arc */}
        <path
          d="M5 12.5a7 7 0 0 1 13.6-2.3"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Primary barometric accent dot */}
        <circle cx="18.6" cy="10.2" r="2.1" fill="var(--aeris-accent, #82C9E8)" />
        {/* Two clean airflow lines */}
        <path
          d="M3.5 16h12.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M6.5 19.5h13.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.65"
        />
      </svg>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-tight text-[#F4F6F7]">
          Aeris
        </span>
      )}
    </span>
  );
}
