import React from 'react';
import { LiveClassroomSlide } from '../../types/edvoskill';

interface LiveSlideStageProps {
  instructorName: string;
  instructorInitials: string;
  deckFilename: string;
  slides: LiveClassroomSlide[];
  slideIndex: number;
  isExpanded: boolean;
  poorConnection: boolean;
  onPrevSlide: () => void;
  onNextSlide: () => void;
  onToggleExpand: () => void;
}

export const LiveSlideStage: React.FC<LiveSlideStageProps> = ({
  instructorName,
  instructorInitials,
  deckFilename,
  slides,
  slideIndex,
  isExpanded,
  poorConnection,
  onPrevSlide,
  onNextSlide,
  onToggleExpand,
}) => {
  const slide = slides[slideIndex] || slides[0];

  return (
    <div className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
      {/* Screen Share Top Bar */}
      <div className="px-4 py-2 bg-surface-elevated border-b border-outline-subtle flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-label text-label-md text-secondary">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            present_to_all
          </span>
          <span>
            {instructorName} is presenting: {deckFilename}
          </span>
        </span>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-md bg-surface-card border border-outline px-1.5 py-0.5">
            <button
              type="button"
              onClick={onPrevSlide}
              disabled={slideIndex === 0}
              aria-label="Previous slide"
              className="p-0.5 text-on-surface-muted hover:text-on-surface disabled:opacity-40 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <span className="font-label text-label-md text-on-surface tabular-nums px-1">
              {slideIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={onNextSlide}
              disabled={slideIndex >= slides.length - 1}
              aria-label="Next slide"
              className="p-0.5 text-on-surface-muted hover:text-on-surface disabled:opacity-40 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Exit expanded presentation' : 'Fullscreen presentation'}
            aria-pressed={isExpanded}
            className="text-on-surface-muted hover:text-on-surface cursor-pointer p-1 rounded-md hover:bg-surface-card"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isExpanded ? 'fullscreen_exit' : 'fullscreen'}
            </span>
          </button>
        </div>
      </div>

      {/* Primary Presentation Canvas */}
      <div className="relative sm:aspect-video bg-background overflow-hidden p-4 sm:p-6 lg:p-8 flex flex-col justify-between gap-4 sm:gap-0">
        {/* Subtle dark architectural grid background */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          viewBox="0 0 960 540"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="live-slide-glow" cx="82%" cy="18%" r="60%">
              <stop offset="0%" stopColor="#7047FF" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#19C6D2" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#080D1B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="960" height="540" fill="#080D1B" />
          <rect width="960" height="540" fill="url(#live-slide-glow)" />
          <g stroke="#1E2942" strokeWidth="1">
            <line x1="0" y1="108" x2="960" y2="108" />
            <line x1="0" y1="216" x2="960" y2="216" />
            <line x1="0" y1="324" x2="960" y2="324" />
            <line x1="0" y1="432" x2="960" y2="432" />
            <line x1="192" y1="0" x2="192" y2="540" />
            <line x1="384" y1="0" x2="384" y2="540" />
            <line x1="576" y1="0" x2="576" y2="540" />
            <line x1="768" y1="0" x2="768" y2="540" />
          </g>
        </svg>

        {/* Slide Header */}
        <div className="relative z-10 flex flex-col gap-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-label-sm uppercase tracking-widest text-secondary">
              {slide.tag}
            </span>
            {poorConnection && (
              <span className="px-2 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm">
                720p Adaptive
              </span>
            )}
          </div>
          <h2 className="font-headline text-headline-sm sm:text-headline-md text-on-background leading-snug">
            {slide.title}
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted hidden sm:block">
            {slide.subtitle}
          </p>
        </div>

        {/* Interactive Relational Schema Comparison Grid */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center sm:my-auto py-1 sm:py-2">
          {/* Before Table */}
          <div className="md:col-span-5 rounded-md bg-surface-card/95 border border-outline p-3 sm:p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 border-b border-outline-subtle pb-1.5">
              <span className="font-mono text-label-md text-warning truncate">
                {slide.beforeTableName}
              </span>
              <span className="font-label text-label-sm text-on-surface-muted shrink-0">Before</span>
            </div>
            <ul className="flex flex-col gap-1">
              {slide.beforeColumns.map((col) => (
                <li
                  key={col}
                  className="font-mono text-body-sm text-on-surface-muted flex items-center gap-1.5 truncate"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" aria-hidden="true" />
                  <span className="truncate">{col}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Arrow Separator */}
          <div className="hidden md:flex md:col-span-1 justify-center">
            <span
              className="w-8 h-8 rounded-full bg-primary/20 border border-primary/50 text-highlight flex items-center justify-center"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </span>
          </div>

          {/* After Normalized Tables */}
          <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {slide.afterTables.map((tbl) => (
              <div
                key={tbl.name}
                className="rounded-md bg-surface-elevated/95 border border-secondary/45 p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-1 border-b border-outline-subtle pb-1">
                  <span className="font-mono text-label-md text-secondary truncate">{tbl.name}</span>
                  <span className="material-symbols-outlined text-[14px] text-success shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                </div>
                <ul className="flex flex-col gap-0.5">
                  {tbl.columns.map((col) => (
                    <li key={col} className="font-mono text-label-md text-on-surface truncate">
                      {col}
                    </li>
                  ))}
                </ul>
                <span className="font-label text-label-sm text-on-surface-muted pt-0.5 truncate">
                  {tbl.keyLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Slide Footer Note */}
        <div className="relative z-10 hidden sm:flex items-center justify-between gap-4 pr-44 border-t border-outline-subtle pt-2.5">
          <div className="min-w-0">
            <span className="font-label text-label-md text-highlight mr-2">{slide.ruleHeading}:</span>
            <span className="font-body text-body-sm text-on-surface-muted">{slide.ruleSummary}</span>
          </div>
        </div>

        {/* Instructor Picture-in-Picture Tile */}
        <div className="relative sm:absolute sm:bottom-3 sm:right-3 z-20 w-full sm:w-44 rounded-md bg-surface-card border border-secondary overflow-hidden shadow-2xl">
          <div className="relative w-full h-16 sm:h-24 bg-gradient-to-br from-surface-elevated via-surface-card to-background flex items-center justify-center">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-secondary/20 border border-secondary text-secondary font-headline text-title-md flex items-center justify-center">
              {instructorInitials}
            </div>
            <span className="absolute top-1.5 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/80 font-label text-label-sm text-secondary">
              Host
            </span>
          </div>
          <div className="px-2.5 py-1 bg-surface flex items-center justify-between gap-1 border-t border-outline-subtle">
            <span className="font-label text-label-md text-on-surface truncate">{instructorName}</span>
            <span
              className="material-symbols-outlined text-[14px] text-secondary shrink-0"
              aria-hidden="true"
            >
              graphic_eq
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
