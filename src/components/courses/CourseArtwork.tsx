import React from 'react';

interface CourseCoverArtProps {
  title: string;
  category: string;
  tone: 'primary' | 'secondary';
  compact?: boolean;
  hideOverlay?: boolean;
}

export const CourseCoverArt: React.FC<CourseCoverArtProps> = ({
  title,
  category,
  tone,
  compact = false,
  hideOverlay = false,
}) => {
  const accentHex = tone === 'secondary' ? '#19C6D2' : '#7047FF';
  const secondaryHex = tone === 'secondary' ? '#7047FF' : '#19C6D2';

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-surface-elevated flex flex-col justify-between ${
        hideOverlay ? 'p-0' : compact ? 'p-4' : 'p-5'
      }`}
    >
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${tone}-${compact ? 'sm' : 'lg'}`} cx="78%" cy="22%" r="65%">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
            <stop offset="55%" stopColor={secondaryHex} stopOpacity="0.10" />
            <stop offset="100%" stopColor="#080D1B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="#10182B" />
        <rect width="640" height="360" fill={`url(#glow-${tone}-${compact ? 'sm' : 'lg'})`} />
        <g stroke="#293653" strokeWidth="1" opacity="0.45">
          <line x1="0" y1="72" x2="640" y2="72" />
          <line x1="0" y1="144" x2="640" y2="144" />
          <line x1="0" y1="216" x2="640" y2="216" />
          <line x1="0" y1="288" x2="640" y2="288" />
          <line x1="160" y1="0" x2="160" y2="360" />
          <line x1="320" y1="0" x2="320" y2="360" />
          <line x1="480" y1="0" x2="480" y2="360" />
        </g>
        {/* Architectural UI / Code Architecture Blocks */}
        <rect x="44" y="54" width="248" height="156" rx="12" fill="#151D35" stroke="#293653" />
        <rect x="64" y="78" width="96" height="10" rx="5" fill={accentHex} opacity="0.85" />
        <rect x="64" y="104" width="184" height="8" rx="4" fill="#293653" />
        <rect x="64" y="124" width="142" height="8" rx="4" fill="#293653" />
        <rect x="64" y="156" width="84" height="28" rx="6" fill={secondaryHex} opacity="0.22" stroke={secondaryHex} />

        <rect x="332" y="102" width="256" height="184" rx="14" fill="#151D35" stroke="#293653" />
        <circle cx="372" cy="144" r="18" fill={accentHex} opacity="0.24" stroke={accentHex} />
        <rect x="406" y="134" width="136" height="10" rx="5" fill="#F1F4FF" opacity="0.8" />
        <rect x="406" y="152" width="92" height="8" rx="4" fill="#A6B1CA" opacity="0.55" />
        <path
          d="M364 236 L418 198 L466 220 L548 168"
          fill="none"
          stroke={secondaryHex}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="548" cy="168" r="5" fill={secondaryHex} />
      </svg>

      {!hideOverlay && (
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="font-label text-label-md text-secondary">{category}</span>
          <span className="font-mono text-label-sm text-on-surface-muted tabular-nums">EdvoSkill Track</span>
        </div>
      )}

      {!compact && !hideOverlay && (
        <div className="relative z-10">
          <p className="font-headline text-title-md text-on-surface truncate">{title}</p>
        </div>
      )}
    </div>
  );
};
