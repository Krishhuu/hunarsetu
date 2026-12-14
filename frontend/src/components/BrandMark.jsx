export function BrandMark({ className = 'h-8 w-8' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill="var(--hero-ink-bg)"
        stroke="var(--line)"
        strokeWidth="1"
      />
      {/* Minimalist Setu (Bridge) Arch */}
      <path
        d="M8 24V21C8 15.477 12.477 11 18 11C23.523 11 28 15.477 28 21V24"
        stroke="var(--hero-ink-fg)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12.5 24V20.5C12.5 17.462 14.962 15 18 15C21.038 15 23.5 17.462 23.5 20.5V24"
        stroke="var(--hero-ink-fg)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="18" cy="11" r="2.25" fill="var(--accent-from)" />
    </svg>
  );
}
