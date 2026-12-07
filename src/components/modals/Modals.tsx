import React from 'react';
import {
  CourseReference,
  CourseSummary,
  LegalDocType,
  SkillRecommendation,
} from '../../types/edvoskill';

interface CitationModalProps {
  reference: CourseReference | null;
  onClose: () => void;
}

export const CitationModal: React.FC<CitationModalProps> = ({ reference, onClose }) => {
  if (!reference) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="citation-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {reference.icon}
              </span>
            </span>
            <div>
              <h2 id="citation-modal-title" className="font-title text-title-md text-on-surface">
                {reference.sourceTitle}
              </h2>
              <p className="font-body text-body-sm text-secondary">{reference.location}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close citation"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-muted bg-surface-elevated border border-outline-subtle rounded-lg p-4">
          {reference.excerpt}
        </p>

        {reference.codeSnippet && (
          <pre className="p-4 rounded-lg bg-background border border-outline-subtle font-mono text-xs text-secondary overflow-x-auto leading-relaxed">
            <code>{reference.codeSnippet}</code>
          </pre>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors duration-150 cursor-pointer"
          >
            Back to Tutor
          </button>
        </div>
      </div>
    </div>
  );
};

interface CourseDetailModalProps {
  course: CourseSummary | null;
  recommendation: SkillRecommendation | null;
  isEnrolled: boolean;
  onEnroll: (id: string) => void;
  onClose: () => void;
}

export const CourseDetailModal: React.FC<CourseDetailModalProps> = ({
  course,
  recommendation,
  isEnrolled,
  onEnroll,
  onClose,
}) => {
  const item = course || recommendation;
  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-label text-label-md uppercase tracking-wider text-secondary">
              {course ? `${course.level} · ${course.duration}` : recommendation?.meta}
            </span>
            <h2 id="course-modal-title" className="font-headline text-headline-md text-on-surface mt-1">
              {item.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
              Instructor: {item.instructor}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close course preview"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-muted">{item.description}</p>

        <div className="bg-surface-elevated border border-outline-subtle rounded-lg p-4 flex flex-col gap-2">
          <span className="font-label text-label-md text-highlight">Included Modules</span>
          <ul className="flex flex-col gap-1.5">
            {item.syllabus.map((mod) => (
              <li key={mod} className="flex items-center gap-2 font-body text-body-sm text-on-surface">
                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                  check_circle
                </span>
                {mod}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
          >
            Close
          </button>
          {recommendation && (
            <button
              type="button"
              onClick={() => {
                onEnroll(recommendation.id);
                onClose();
              }}
              className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors duration-150 cursor-pointer"
            >
              {isEnrolled ? 'Added to Learning Path' : 'Add to Learning Path'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface LegalModalProps {
  doc: LegalDocType | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;

  const isPrivacy = doc === 'privacy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="legal-modal-title" className="font-headline text-headline-md text-on-surface">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h2>
          <button
            type="button"
            aria-label="Close legal document"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
          {isPrivacy
            ? 'Velnix Solutions respects learner and institutional privacy. Course discussions, EdvoAI tutor queries, and assessment telemetry remain isolated within your enrolled cohort workspace and are never used to train external public models.'
            : 'Use of the EdvoSkill platform is governed by Velnix Solutions institutional licensing and academic integrity standards. Verified credentials are issued upon completion of required coursework and rubric assessments.'}
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
