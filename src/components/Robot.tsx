interface RobotProps {
  size?: number;
}

export default function Robot({ size = 30 }: RobotProps) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <line x1="16" y1="3.5" x2="16" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="3" r="1.8" fill="currentColor" />
      <rect x="5" y="8" width="22" height="17" rx="6" fill="currentColor" />
      <rect x="2" y="14" width="3" height="6" rx="1.5" fill="currentColor" />
      <rect x="27" y="14" width="3" height="6" rx="1.5" fill="currentColor" />
      <circle cx="11.5" cy="15.5" r="2.6" fill="var(--rb,#0f6b63)" />
      <circle cx="20.5" cy="15.5" r="2.6" fill="var(--rb,#0f6b63)" />
      <path d="M11 21 Q16 24 21 21" stroke="var(--rb,#0f6b63)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}
