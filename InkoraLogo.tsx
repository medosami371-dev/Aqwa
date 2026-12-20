interface InkoraLogoProps {
  compact?: boolean;
  className?: string;
}

export function InkoraLogo({ compact = false, className = '' }: InkoraLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7" fill="#141419" stroke="rgba(244,243,239,0.14)" strokeWidth="1.5" />
        <path
          d="M16 5.5L22.5 18.2L16 26.5L9.5 18.2L16 5.5Z"
          stroke="#F4F3EF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <line x1="16" y1="5.5" x2="16" y2="15.3" stroke="#F4F3EF" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="16" cy="17.5" r="2.1" fill="#E03E52" />
      </svg>
      {!compact && (
        <span className="text-[17px] font-bold tracking-[0.12em] text-[#F4F3EF] leading-none">
          INKORA
        </span>
      )}
    </div>
  );
}
