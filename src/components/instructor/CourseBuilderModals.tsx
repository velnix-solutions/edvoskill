import React, { useEffect, useState } from 'react';
import { BuilderReadinessSummary } from '../../data/courseBuilderData';
import {
  BuilderLessonItem,
  BuilderLessonKind,
  CourseBuilderDraft,
} from '../../types/edvoskill';
import { CourseCoverArt } from '../courses/CourseArtwork';

interface LessonEditorModalProps {
  open: boolean;
  lesson: BuilderLessonItem | null;
  onClose: () => void;
  onSave: (updates: {
    title: string;
    kind: BuilderLessonKind;
    durationLabel: string;
    notes: string;
    freePreview: boolean;
  }) => void;
  onDelete: () => void;
}

export const LessonEditorModal: React.FC<LessonEditorModalProps> = ({
  open,
  lesson,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<BuilderLessonKind>('video');
  const [durationLabel, setDurationLabel] = useState('12m');
  const [notes, setNotes] = useState('');
  const [freePreview, setFreePreview] = useState(false);

  useEffect(() => {
    if (lesson) {
      setTitle(lesson.title);
      setKind(lesson.kind);
      setDurationLabel(lesson.durationLabel);
      setNotes(lesson.notes);
      setFreePreview(lesson.freePreview);
    }
  }, [lesson]);

  if (!open || !lesson) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col">
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <h2 id="lesson-modal-title" className="font-headline text-headline-sm text-on-surface">
            Edit Lesson Content
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lesson editor"
            className="text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSave({
              title: title.trim(),
              kind,
              durationLabel: durationLabel.trim() || '10m',
              notes: notes.trim(),
              freePreview,
            });
          }}
        >
          <div className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="le-title" className="font-label text-label-md text-on-surface">
                Lesson Title
              </label>
              <input
                id="le-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="le-kind" className="font-label text-label-md text-on-surface">
                  Content Type
                </label>
                <select
                  id="le-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as BuilderLessonKind)}
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface focus:border-primary focus:outline-none font-body text-body-sm"
                >
                  <option value="video">Video Lecture</option>
                  <option value="text">Reading &amp; Notes</option>
                  <option value="lab">Guided Lab</option>
                  <option value="quiz">Checkpoint Quiz</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="le-duration" className="font-label text-label-md text-on-surface">
                  Estimated Duration
                </label>
                <input
                  id="le-duration"
                  type="text"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  placeholder="14m"
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface focus:border-primary focus:outline-none font-body text-body-sm tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="le-body" className="font-label text-label-md text-on-surface">
                Lesson Notes &amp; Text Content
              </label>
              <textarea
                id="le-body"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
              />
            </div>

            <div className="rounded-md bg-surface-card border border-outline p-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="font-label text-label-md text-on-surface block">
                  Allow Free Preview
                </span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  Let prospective learners sample this lesson before enrolling
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={freePreview}
                aria-label="Allow Free Preview"
                onClick={() => setFreePreview((prev) => !prev)}
                className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 cursor-pointer transition-colors ${
                  freePreview
                    ? 'bg-primary justify-end'
                    : 'bg-surface-elevated border border-outline justify-start'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full ${
                    freePreview ? 'bg-on-primary' : 'bg-on-surface-muted'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="px-6 py-4 bg-surface-card border-t border-outline flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onDelete}
              className="px-3.5 py-2 rounded-md bg-surface border border-error/40 text-error hover:bg-error/10 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Remove Lesson
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Save Lesson
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface PublishCourseModalProps {
  open: boolean;
  courseTitle: string;
  readiness: BuilderReadinessSummary;
  isPublishing: boolean;
  onClose: () => void;
  onConfirmPublish: () => void;
}

export const PublishCourseModal: React.FC<PublishCourseModalProps> = ({
  open,
  courseTitle,
  readiness,
  isPublishing,
  onClose,
  onConfirmPublish,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <h2 id="publish-modal-title" className="font-headline text-headline-sm text-on-surface">
            Publish Course
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish dialog"
            className="text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <p className="font-body text-body-sm text-on-surface-muted text-pretty">
            {readiness.canPublish
              ? `All required course sections are validated. Publishing makes ${courseTitle} visible to eligible learners under your enrollment settings.`
              : `Complete course title, description, learning objectives, and at least one module lesson before publishing ${courseTitle}.`}
          </p>

          <div className="rounded-md bg-surface-card border border-outline p-3 flex flex-col gap-2">
            {readiness.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 text-body-sm">
                <span className="text-on-surface truncate">{item.label}</span>
                <span
                  className={`font-label text-label-sm whitespace-nowrap shrink-0 ${
                    item.completed ? 'text-success' : 'text-warning'
                  }`}
                >
                  {item.completed ? 'Ready' : 'Incomplete'}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!readiness.canPublish || isPublishing}
              onClick={onConfirmPublish}
              className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPublishing ? 'Publishing...' : 'Confirm Publish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CourseBuilderPreviewModalProps {
  open: boolean;
  draft: CourseBuilderDraft;
  instructorName: string;
  customThumbUrl: string | null;
  onClose: () => void;
}

export const CourseBuilderPreviewModal: React.FC<CourseBuilderPreviewModalProps> = ({
  open,
  draft,
  instructorName,
  customThumbUrl,
  onClose,
}) => {
  if (!open) return null;

  const totalLessons = draft.modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cb-preview-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col">
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
              visibility
            </span>
            <h2 id="cb-preview-title" className="font-headline text-headline-sm text-on-surface">
              Learner Catalog Preview
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course preview"
            className="text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 h-44 rounded-lg overflow-hidden border border-outline">
              {customThumbUrl ? (
                <img
                  src={customThumbUrl}
                  alt={draft.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <CourseCoverArt
                  title={draft.title}
                  category={draft.category}
                  tone={draft.tone}
                  compact
                  hideOverlay
                />
              )}
            </div>
            <div className="md:col-span-7 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2 font-label text-label-md">
                <span className="text-highlight">{draft.category}</span>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <span className="text-secondary">{draft.level}</span>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <span className="text-on-surface-muted tabular-nums">
                  {draft.enrollmentType === 'paid' ? `$${draft.priceUsd}` : 'Free'}
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-on-surface text-balance">
                {draft.title}
              </h3>
              <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                {draft.shortDescription}
              </p>
              <p className="font-label text-label-md text-on-surface-muted tabular-nums">
                Instructor: {instructorName} · {draft.modules.length} modules · {totalLessons}{' '}
                lessons
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-2">
            <h4 className="font-label text-label-lg text-on-surface">Learning Objectives</h4>
            <p className="font-body text-body-sm text-on-surface-muted">{draft.objectives}</p>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="font-label text-label-lg text-on-surface">Curriculum Outline</h4>
            {draft.modules.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">
                No modules configured yet.
              </p>
            ) : (
              draft.modules.map((mod, idx) => (
                <div
                  key={mod.id}
                  className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface">
                      Module 0{idx + 1}: {mod.title}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {mod.lessons.length} lessons
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {mod.lessons.map((les) => (
                      <div
                        key={les.id}
                        className="flex items-center justify-between gap-2 font-body text-body-sm text-on-surface-muted"
                      >
                        <span>{les.title}</span>
                        <span className="font-label text-label-sm tabular-nums whitespace-nowrap shrink-0">
                          {les.freePreview ? 'Free Preview · ' : ''}
                          {les.durationLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-surface-card border-t border-outline flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back to Studio
          </button>
        </div>
      </div>
    </div>
  );
};
