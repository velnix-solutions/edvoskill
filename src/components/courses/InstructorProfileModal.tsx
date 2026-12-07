import React from 'react';
import { CATALOG_COURSES } from '../../data/discoverCoursesData';

interface InstructorProfileModalProps {
  open: boolean;
  instructorName: string;
  instructorRole: string;
  instructorBio: string;
  expertise: string[];
  onSelectCourse: (courseId: string) => void;
  onClose: () => void;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const InstructorProfileModal: React.FC<InstructorProfileModalProps> = ({
  open,
  instructorName,
  instructorRole,
  instructorBio,
  expertise,
  onSelectCourse,
  onClose,
}) => {
  if (!open) return null;

  const matchingCourses = CATALOG_COURSES.filter(
    (c) =>
      c.instructor.toLowerCase() === instructorName.replace(/^Dr\.\s+/i, '').toLowerCase() ||
      c.instructor.toLowerCase() === instructorName.toLowerCase()
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="instructor-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/40 text-on-primary-container font-headline text-title-md flex items-center justify-center shrink-0">
              {getInitials(instructorName)}
            </div>
            <div>
              <span className="font-label text-label-md text-secondary">Verified Instructor</span>
              <h2 id="instructor-modal-title" className="font-headline text-headline-sm text-on-surface">
                {instructorName}
              </h2>
              <p className="font-body text-body-sm text-highlight">{instructorRole}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close instructor profile"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">{instructorBio}</p>

        <div className="flex flex-wrap gap-2">
          {expertise.map((skill) => (
            <span
              key={skill}
              className="px-2.5 py-1 rounded-md bg-surface-elevated border border-outline-subtle font-label text-label-md text-on-surface-muted"
            >
              {skill}
            </span>
          ))}
        </div>

        {matchingCourses.length > 0 && (
          <div className="pt-3 border-t border-outline-subtle flex flex-col gap-2.5">
            <span className="font-label text-label-md text-on-surface">Courses by {instructorName}</span>
            {matchingCourses.slice(0, 3).map((course) => (
              <button
                key={course.id}
                type="button"
                onClick={() => {
                  onSelectCourse(course.id);
                  onClose();
                }}
                className="p-3 rounded-md bg-surface-elevated border border-outline-subtle hover:border-primary flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-label text-label-md text-on-surface truncate">{course.title}</p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {course.level} · {course.durationHours} hrs
                  </p>
                </div>
                <span className="font-label text-label-md text-highlight shrink-0">View</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
