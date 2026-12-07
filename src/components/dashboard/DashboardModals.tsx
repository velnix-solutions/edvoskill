import React, { useEffect, useState } from 'react';
import { AI_COPILOT_PROMPTS } from '../../data/dashboardData';
import {
  DashboardCourse,
  DashboardTask,
  LiveClassSession,
  RecommendedCourse,
} from '../../types/edvoskill';

interface ActiveLessonModalProps {
  course: DashboardCourse | null;
  onAdvanceLesson: (courseId: string) => void;
  onOpenWorkspace?: (courseId: string) => void;
  onClose: () => void;
}

export const ActiveLessonModal: React.FC<ActiveLessonModalProps> = ({
  course,
  onAdvanceLesson,
  onOpenWorkspace,
  onClose,
}) => {
  if (!course) return null;
  const percent = Math.round((course.completedLessons / course.totalLessons) * 100);
  const isFinished = course.completedLessons >= course.totalLessons;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-label text-label-md text-secondary">{course.category}</span>
            <h2 id="lesson-modal-title" className="font-headline text-headline-md text-on-surface mt-1">
              {course.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
              Instructor: {course.instructor} · {course.completedLessons}/{course.totalLessons} lessons ({percent}%)
            </p>
          </div>
          <button
            type="button"
            aria-label="Close lesson view"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="rounded-lg bg-surface-elevated border border-outline-subtle p-4 flex flex-col gap-2">
          <span className="font-label text-label-md text-highlight">Up Next</span>
          <p className="font-title text-title-md text-on-surface">{course.nextLesson}</p>
          <p className="font-body text-body-sm text-on-surface-muted">
            Interactive lab walkthrough and concept check included in this module.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
          >
            Close
          </button>
          {onOpenWorkspace && (
            <button
              type="button"
              onClick={() => {
                onOpenWorkspace(course.id);
                onClose();
              }}
              className="px-4 py-2 rounded-md bg-secondary text-on-secondary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
            >
              Open Lesson Workspace
            </button>
          )}
          <button
            type="button"
            disabled={isFinished}
            onClick={() => {
              onAdvanceLesson(course.id);
              onClose();
            }}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 font-label text-label-md transition-colors cursor-pointer"
          >
            {isFinished ? 'Course Completed' : 'Complete Current Lesson'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface TaskActionModalProps {
  task: DashboardTask | null;
  onCompleteTask: (taskId: string) => void;
  onOpenAssessment?: (quizId: string) => void;
  onOpenAssignments?: (assignmentId: string) => void;
  onClose: () => void;
}

export const TaskActionModal: React.FC<TaskActionModalProps> = ({
  task,
  onCompleteTask,
  onOpenAssessment,
  onOpenAssignments,
  onClose,
}) => {
  if (!task) return null;
  const isCompleted = task.status === 'completed';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-label text-label-md text-secondary">{task.course}</span>
            <h2 id="task-modal-title" className="font-headline text-headline-md text-on-surface mt-1">
              {task.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">{task.dueLabel}</p>
          </div>
          <button
            type="button"
            aria-label="Close task dialog"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-muted bg-surface-elevated border border-outline-subtle rounded-lg p-4">
          {task.kind === 'quiz'
            ? 'This timed assessment supports multiple question formats, flagging for review, and instant feedback.'
            : 'Review the rubric checklist and mark this submission complete once you finish your implementation.'}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
          >
            Close
          </button>
          {task.kind === 'quiz' && onOpenAssessment && (
            <button
              type="button"
              onClick={() => {
                onOpenAssessment(task.id);
                onClose();
              }}
              className="px-4 py-2 rounded-md bg-secondary text-on-secondary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Assessment Workspace
            </button>
          )}
          {task.kind === 'assignment' && onOpenAssignments && (
            <button
              type="button"
              onClick={() => {
                onOpenAssignments(task.id);
                onClose();
              }}
              className="px-4 py-2 rounded-md bg-secondary text-on-secondary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Assignment Workspace
            </button>
          )}
          <button
            type="button"
            disabled={isCompleted}
            onClick={() => {
              onCompleteTask(task.id);
              onClose();
            }}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 font-label text-label-md transition-colors cursor-pointer"
          >
            {isCompleted ? 'Completed' : task.kind === 'quiz' ? 'Mark Submitted' : 'Mark Completed'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AiCopilotModalProps {
  open: boolean;
  initialPrompt?: string;
  onClose: () => void;
}

const EXTRA_WORKSPACE_PROMPTS: Record<string, string> = {
  'Explain this lesson in simple terms':
    'Think of React components like LEGO bricks: each brick manages its own look, accepts inputs (props) from its parent, and keeps UI complexity isolated so updates never break unrelated parts of the page.',
  'Summarize the key concepts':
    'Core takeaways: 1) Break UIs into focused presentational and container components, 2) Keep data flowing one direction via typed props, and 3) Use children composition instead of deep prop drilling.',
  'Give me a practical example':
    'Example: Create a reusable <CourseCard title={...} progress={...} onResume={...} /> component instead of repeating card markup across Student Dashboard and Discover Courses.',
  'Create practice questions':
    'Practice Check: 1) Why should child components avoid mutating props directly? 2) When is children composition preferable to passing 5+ nested props?',
};

export const AiCopilotModal: React.FC<AiCopilotModalProps> = ({ open, initialPrompt, onClose }) => {
  const [selectedPrompt, setSelectedPrompt] = useState(
    initialPrompt || AI_COPILOT_PROMPTS[0].label
  );
  const [customQuestion, setCustomQuestion] = useState('');
  const [customReply, setCustomReply] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialPrompt) {
      setSelectedPrompt(initialPrompt);
      setCustomReply(EXTRA_WORKSPACE_PROMPTS[initialPrompt] || null);
    } else {
      setSelectedPrompt(AI_COPILOT_PROMPTS[0].label);
      setCustomReply(null);
    }
  }, [open, initialPrompt]);

  if (!open) return null;

  const activePreset =
    AI_COPILOT_PROMPTS.find((item) => item.label === selectedPrompt) || AI_COPILOT_PROMPTS[0];

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = customQuestion.trim();
    if (!q) return;
    setCustomReply(
      `Based on your active courses (Full Stack Web Development, Python for Data Science, and Introduction to Machine Learning), break "${q}" into core inputs, step-by-step transformations, and a 3-minute self-check example in your active lab.`
    );
    setCustomQuestion('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-surface-card border border-primary/50 p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                auto_awesome
              </span>
            </span>
            <div>
              <h2 id="ai-modal-title" className="font-headline text-headline-sm text-on-surface">
                EdvoAI Copilot
              </h2>
              <p className="font-body text-body-sm text-secondary">Course-grounded study companion</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close AI Copilot"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {AI_COPILOT_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setSelectedPrompt(item.label);
                setCustomReply(null);
              }}
              className={`px-3 py-1.5 rounded-full font-label text-label-md border transition-colors cursor-pointer ${
                selectedPrompt === item.label && !customReply
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-elevated text-on-surface-muted border-outline hover:text-on-surface'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="rounded-lg bg-surface-elevated border border-outline-subtle p-4 font-body text-body-sm text-on-surface leading-relaxed">
          {customReply || activePreset.answer}
        </div>

        <form onSubmit={handleAsk} className="flex gap-2">
          <input
            type="text"
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            placeholder="Ask a question about your active modules..."
            aria-label="Ask EdvoAI a question"
            className="flex-1 px-3.5 py-2.5 rounded-md bg-background border border-outline text-on-surface placeholder:text-on-surface-muted/60 font-body text-body-sm focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer whitespace-nowrap shrink-0"
          >
            Ask
          </button>
        </form>
      </div>
    </div>
  );
};

interface RecommendedPreviewModalProps {
  course: RecommendedCourse | null;
  alreadyEnrolled: boolean;
  onEnroll: (course: RecommendedCourse) => void;
  onClose: () => void;
}

export const RecommendedPreviewModal: React.FC<RecommendedPreviewModalProps> = ({
  course,
  alreadyEnrolled,
  onEnroll,
  onClose,
}) => {
  if (!course) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rec-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-label text-label-md text-secondary">
              {course.category} · {course.level} · {course.duration}
            </span>
            <h2 id="rec-modal-title" className="font-headline text-headline-md text-on-surface mt-1">
              {course.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
              Instructor: {course.instructor}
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

        <p className="font-body text-body-md text-on-surface-muted">{course.description}</p>

        <div className="bg-surface-elevated border border-outline-subtle rounded-lg p-4 flex flex-col gap-2">
          <span className="font-label text-label-md text-highlight">Included Modules</span>
          <ul className="flex flex-col gap-1.5">
            {course.syllabus.map((mod) => (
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
          <button
            type="button"
            disabled={alreadyEnrolled}
            onClick={() => {
              onEnroll(course);
              onClose();
            }}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 font-label text-label-md transition-colors cursor-pointer"
          >
            {alreadyEnrolled ? 'Enrolled' : 'Enroll in Course'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface LiveClassModalProps {
  session: LiveClassSession | null;
  onEnterClassroom?: (sessionId: string) => void;
  onClose: () => void;
}

export const LiveClassModal: React.FC<LiveClassModalProps> = ({
  session,
  onEnterClassroom,
  onClose,
}) => {
  if (!session) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-surface-card border border-secondary/50 p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-label text-label-md text-secondary">{session.statusLabel}</span>
            <h2 id="live-modal-title" className="font-headline text-headline-sm text-on-surface mt-1">
              {session.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">{session.meta}</p>
          </div>
          <button
            type="button"
            aria-label="Close live class dialog"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-muted bg-surface-elevated border border-outline-subtle rounded-lg p-4">
          Your live classroom audio, interactive notebook, and cohort Q&amp;A thread are ready.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
          >
            Close
          </button>
          {onEnterClassroom && (
            <button
              type="button"
              onClick={() => {
                onEnterClassroom(session.id);
                onClose();
              }}
              className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Enter Live Classroom
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface SupportModalProps {
  open: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="support-modal-title" className="font-headline text-headline-sm text-on-surface">
            Help &amp; Support
          </h2>
          <button
            type="button"
            aria-label="Close help modal"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <p className="font-body text-body-sm text-on-surface-muted">
          Need assistance with assignments, live sessions, or certificates? Reach out to your cohort mentor or campus
          learning administrator anytime via the EdvoAI Copilot or support desk.
        </p>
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
