import React, { useRef, useState } from 'react';
import { WorkspaceLesson } from '../../types/edvoskill';

interface LessonVideoPlayerProps {
  lesson: WorkspaceLesson;
  isPlaying: boolean;
  currentSeconds: number;
  onTogglePlay: () => void;
  onSeekPercent: (pct: number) => void;
  onAnnounce: (msg: string) => void;
}

export function formatTimeMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LessonVideoPlayer: React.FC<LessonVideoPlayerProps> = ({
  lesson,
  isPlaying,
  currentSeconds,
  onTogglePlay,
  onSeekPercent,
  onAnnounce,
}) => {
  const playerWrapperRef = useRef<HTMLElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [speed, setSpeed] = useState('1');
  const [quality, setQuality] = useState('1080p');
  const [pipActive, setPipActive] = useState(false);

  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((currentSeconds / Math.max(1, lesson.durationSeconds)) * 100))
  );

  const handleFullscreen = () => {
    const el = playerWrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
      onAnnounce('Exited fullscreen player.');
    } else {
      void el.requestFullscreen?.().catch(() => {
        onAnnounce('Fullscreen preview toggled.');
      });
    }
  };

  return (
    <section
      ref={playerWrapperRef}
      aria-label="Lesson video player"
      className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col"
    >
      {/* 16:9 Architectural Lesson Stage */}
      <div className="relative min-h-[220px] sm:aspect-video bg-background flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-surface grid-blueprint opacity-70 pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 24% 25%, rgba(112, 71, 255, 0.22), transparent 52%), radial-gradient(circle at 80% 75%, rgba(25, 198, 210, 0.16), transparent 55%)',
          }}
        />

        {/* Slide & Live Code Architecture Visual */}
        <div className="relative z-10 w-full max-w-4xl px-5 sm:px-8 py-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 flex flex-col gap-2.5 text-left">
            <span className="font-label text-label-md text-secondary">
              {lesson.moduleLabel} · {quality} · {speed}x
            </span>
            <h2 className="font-headline text-title-md sm:text-headline-sm text-on-surface text-balance">
              {lesson.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              {isPlaying ? 'Playing lecture walkthrough' : 'Paused at interactive checkpoint'}
            </p>
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
                <span>{isPlaying ? 'Pause Lecture' : 'Resume Lecture'}</span>
              </button>
              {pipActive && (
                <span className="font-label text-label-md text-secondary">Mini view active</span>
              )}
            </div>
          </div>

          <div className="hidden md:block md:col-span-7 rounded-lg bg-surface-card/95 border border-outline shadow-2xl overflow-hidden">
            <div className="px-3.5 py-2 border-b border-outline-subtle bg-surface-elevated flex items-center justify-between gap-2">
              <span className="font-mono text-label-md text-highlight truncate">{lesson.codePreviewTitle}</span>
              <span className="font-label text-label-md text-secondary tabular-nums">
                {formatTimeMMSS(currentSeconds)}
              </span>
            </div>
            <pre className="p-4 font-mono text-[12px] sm:text-[13px] text-on-surface whitespace-pre-wrap break-words leading-relaxed">
              <code>{lesson.codeLines.join('\n')}</code>
            </pre>
          </div>
        </div>

        {/* Live Captions Preview (shown when CC is active) */}
        {captionsOn && (
          <div className="absolute bottom-4 inset-x-4 flex justify-center pointer-events-none z-20">
            <p className="px-3.5 py-1.5 rounded-md bg-background/90 border border-outline font-body text-body-sm text-on-surface text-center max-w-xl">
              {lesson.captionExcerpt}
            </p>
          </div>
        )}
      </div>

      {/* Video Control Bar */}
      <div className="bg-surface border-t border-outline px-4 py-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <label htmlFor="video-scrubber" className="sr-only">
            Video playback timeline
          </label>
          <input
            id="video-scrubber"
            type="range"
            min={0}
            max={100}
            value={progressPct}
            onChange={(e) => onSeekPercent(Number(e.target.value))}
            className="w-full h-1.5 rounded-full accent-primary bg-surface-elevated cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              aria-pressed={isPlaying}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight cursor-pointer transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMuted((prev) => {
                  const next = !prev;
                  onAnnounce(next ? 'Audio muted.' : 'Audio unmuted.');
                  return next;
                });
              }}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              aria-pressed={isMuted}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isMuted ? 'volume_off' : 'volume_up'}
              </span>
            </button>

            <span className="font-label text-label-md text-on-surface tabular-nums">
              {formatTimeMMSS(currentSeconds)} / {lesson.durationLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCaptionsOn((prev) => {
                  const next = !prev;
                  onAnnounce(next ? 'Captions enabled.' : 'Captions disabled.');
                  return next;
                });
              }}
              aria-label="Toggle captions"
              aria-pressed={captionsOn}
              className={`px-2.5 py-1 rounded-md border font-label text-label-md cursor-pointer transition-colors ${
                captionsOn
                  ? 'bg-primary-container text-on-primary-container border-primary'
                  : 'bg-surface-elevated border-outline text-on-surface-muted hover:text-on-surface'
              }`}
            >
              CC
            </button>

            <label htmlFor="speed-select" className="sr-only">
              Playback speed
            </label>
            <select
              id="speed-select"
              value={speed}
              onChange={(e) => {
                setSpeed(e.target.value);
                onAnnounce(`Playback speed set to ${e.target.value}x.`);
              }}
              className="px-2.5 py-1 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <option value="1">1.0x</option>
              <option value="1.25">1.25x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2.0x</option>
            </select>

            <label htmlFor="quality-select" className="sr-only">
              Video quality
            </label>
            <select
              id="quality-select"
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="hidden sm:block px-2.5 py-1 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <option value="1080p">1080p</option>
              <option value="720p">720p</option>
              <option value="auto">Auto</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setPipActive((prev) => !prev);
                onAnnounce('Picture-in-picture mode toggled.');
              }}
              aria-label="Picture in picture"
              aria-pressed={pipActive}
              className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-md border cursor-pointer ${
                pipActive
                  ? 'bg-primary-container border-primary text-on-primary-container'
                  : 'bg-surface-elevated border-outline text-on-surface-muted hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                picture_in_picture_alt
              </span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen"
              className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                fullscreen
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
