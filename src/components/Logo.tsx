export function LogoMark({ size = 64, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="SADDAM"
    >
      <defs>
        <linearGradient id="saddamGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe9a3" />
          <stop offset="45%" stopColor="#f5c518" />
          <stop offset="100%" stopColor="#b8860b" />
        </linearGradient>
        <radialGradient id="saddamCore" cx="50%" cy="42%" r="70%">
          <stop offset="0%" stopColor="#1a2a4a" />
          <stop offset="100%" stopColor="#070b16" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#saddamCore)" stroke="url(#saddamGold)" strokeWidth="5" />
      <circle cx="60" cy="60" r="46" fill="none" stroke="url(#saddamGold)" strokeWidth="1.5" opacity="0.55" />
      {/* angular play triangle, double stroke */}
      <path
        d="M45 34 L88 60 L45 86 Z"
        fill="none"
        stroke="url(#saddamGold)"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path d="M52 46 L74 60 L52 74 Z" fill="url(#saddamGold)" />
      {/* S cut accent */}
      <path d="M45 34 L58 34 L45 44 Z" fill="#070b16" opacity="0.9" />
    </svg>
  );
}

export function LogoWord({ size = 64, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <LogoMark size={size} />
      <span
        className="font-black tracking-[0.35em] text-transparent bg-clip-text bg-gradient-to-b from-[#ffe9a3] via-[#f5c518] to-[#c99400]"
        style={{ fontSize: size * 0.3 }}
      >
        SADDAM
      </span>
    </div>
  );
}
