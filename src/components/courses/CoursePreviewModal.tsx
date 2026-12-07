import React, { useEffect, useState } from 'react';
import { CourseLessonItem } from '../../types/edvoskill';
import { CourseCoverArt } from './CourseArtwork';

interface CoursePreviewModalProps {
  open: boolean;
  courseTitle: string;
  category: string;
  tone: 'primary' | 'secondary';
  previewLessons: CourseLessonItem[];
  initialLesson: CourseLessonItem | null;
  isEnrolled: boolean;
  onSelectLesson: (lesson: CourseLessonItem) => void;
  onEnrollOrContinue: () => void;
  onClose: () => void;
}

function formatSeconds(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const CoursePreviewModal: React.FC<CoursePreviewModalProps> = ({
  open,
  courseTitle,
  category,
  tone,
  previewLessons,
  initialLesson,
  isEnrolled,
  onSelectLesson,
  onEnrollOrContinue,
  onClose,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!open) {
      setIsPlaying(false);
      setElapsedSeconds(0);
    }
  }, [open, initialLesson?.id]);

  useEffect(() => {
    if (!open || !isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, isPlaying]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeLesson = initialLesson || previewLessons[0];
  const durationLabel = activeLesson?.duration || '03:45';
  const lessonTitle = activeLesson?.title || 'Welcome to the Course';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-outline-subtle flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-label text-label-md text-highlight">Course Preview</p>
            <h2 id="preview-modal-title" className="font-headline text-headline-sm text-on-surface truncate">
              {lessonTitle}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close preview modal"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-elevated border border-outline text-on-surface hover:bg-surface cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="relative aspect-video bg-background flex flex-col items-center justify-center overflow-hidden">
          <div className="absolute inset-0 opacity-45">
            <CourseCoverArt title={courseTitle} category={category} tone={tone} compact />
          </div>
          <div className="relative z-10 flex flex-col items-center gap-3 text-center p-6">
            <button
              type="button"
              aria-pressed={isPlaying}
              aria-label={isPlaying ? 'Pause lesson preview' : 'Play lesson preview'}
              onClick={() => setIsPlaying((prev) => !prev)}
              className="w-16 h-16 rounded-full bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight flex items-center justify-center cursor-pointer shadow-lg shadow-primary/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
            <p className="px-3 py-1 rounded-md bg-surface-card/90 border border-outline font-label text-label-md text-on-surface tabular-nums">
              {isPlaying ? 'Playing' : 'Paused'} · {formatSeconds(elapsedSeconds)} / {durationLabel}
            </p>
          </div>
        </div>

        {previewLessons.length > 0 && (
          <div className="px-5 py-3 bg-surface border-t border-outline-subtle flex flex-wrap items-center gap-2">
            <span className="font-label text-label-md text-on-surface-muted mr-1">Free Previews:</span>
            {previewLessons.map((lesson, idx) => {
              const isSelected = activeLesson?.id === lesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setElapsedSeconds(0);
                    onSelectLesson(lesson);
                  }}
                  className={`px-2.5 py-1 rounded-md border font-label text-label-md cursor-pointer transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-elevated border-outline hover:border-primary text-on-surface'
                  }`}
                >
                  0{idx + 1}. {lesson.title} ({lesson.duration})
                </button>
              );
            })}
          </div>
        )}

        <div className="px-5 py-3 bg-surface-elevated border-t border-outline-subtle flex items-center justify-between gap-3">
          <span className="font-body text-body-sm text-on-surface-muted">Audio &amp; captions supported</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnrollOrContinue();
            }}
            className="px-4 py-1.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md shrink-0 whitespace-nowrap cursor-pointer"
          >
            {isEnrolled ? 'Continue Learning' : 'Enroll Now'}
          </button>
        </div>
      </div>
    </div>
  );
};
