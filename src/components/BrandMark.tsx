export default function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1.5" y="1.5" width="33" height="33" rx="11" fill="var(--accent)" />
      <rect
        x="6.5"
        y="8.5"
        width="23"
        height="19"
        rx="6"
        fill="var(--accent-ink)"
        fillOpacity="0.16"
        stroke="var(--accent-ink)"
        strokeOpacity="0.42"
        strokeWidth="1.4"
      />
      <rect x="9.5" y="11.5" width="17" height="13" rx="4" fill="var(--accent-ink)" />
      <path d="M16.2 14.7L21.6 18L16.2 21.3V14.7Z" fill="var(--accent)" />
    </svg>
  );
}
