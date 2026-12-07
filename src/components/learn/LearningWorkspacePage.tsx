import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  WORKSPACE_AI_SHORTCUTS,
  WORKSPACE_TASKS,
  resolveLearningWorkspace,
} from '../../data/learningWorkspaceData';
import {
  AppRoute,
  DashboardTask,
  DiscussionThreadItem,
  LessonNoteItem,
  UserSession,
  WorkspaceLesson,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { AiCopilotModal, SupportModal, TaskActionModal } from '../dashboard/DashboardModals';
import { CurriculumSidebar } from './CurriculumSidebar';
import { LessonTabsPanel, WorkspaceTabId } from './LessonTabsPanel';
import { formatTimeMMSS, LessonVideoPlayer } from './LessonVideoPlayer';

interface LearningWorkspacePageProps {
  courseId: string;
  session: UserSession | null;
  authToken: string | null;
  onOpenAssessment?: (quizId?: string) => void;
  onOpenAssignments?: (assignmentId?: string) => void;
  onNavigate: (route: AppRoute) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const LearningWorkspacePage: React.FC<LearningWorkspacePageProps> = ({
  courseId,
  session,
  authToken,
  onOpenAssessment,
  onOpenAssignments,
  onNavigate,
}) => {
  const workspace = useMemo(() => resolveLearningWorkspace(courseId), [courseId]);
  const allLessons = useMemo(
    () => workspace.modules.flatMap((m) => m.lessons),
    [workspace.modules]
  );

  const [activeLessonId, setActiveLessonId] = useState(workspace.defaultLessonId);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(
    workspace.initialCompletedLessonIds
  );
  const [bookmarkedLessonIds, setBookmarkedLessonIds] = useState<string[]>([]);
  const [curriculumOpen, setCurriculumOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(684); // 11:24 default checkpoint
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('overview');
  const [shareCopied, setShareCopied] = useState(false);

  const [notes, setNotes] = useState<LessonNoteItem[]>(workspace.initialNotes);
  const [discussions, setDiscussions] = useState<DiscussionThreadItem[]>(workspace.discussions);
  const [tasks, setTasks] = useState<DashboardTask[]>(WORKSPACE_TASKS);

  const [activeTaskModal, setActiveTaskModal] = useState<DashboardTask | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState<string | undefined>(undefined);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setActiveLessonId(workspace.defaultLessonId);
    setCompletedLessonIds(workspace.initialCompletedLessonIds);
    setNotes(workspace.initialNotes);
    setCurrentSeconds(workspace.courseId === 'full-stack-web' ? 684 : 120);
    setIsPlaying(false);
  }, [workspace]);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch(`/api/learn/${encodeURIComponent(workspace.courseId)}/notes`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { notes?: LessonNoteItem[] } | null) => {
        if (!cancelled && data?.notes) {
          setNotes(data.notes);
        }
      })
      .catch(() => {
        // Keep local seed notes
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, workspace.courseId]);

  const activeLessonIndex = useMemo(() => {
    const idx = allLessons.findIndex((l) => l.id === activeLessonId);
    return idx >= 0 ? idx : 0;
  }, [allLessons, activeLessonId]);

  const activeLesson: WorkspaceLesson = allLessons[activeLessonIndex] || allLessons[0];
  const prevLesson = activeLessonIndex > 0 ? allLessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex < allLessons.length - 1 ? allLessons[activeLessonIndex + 1] : null;

  useEffect(() => {
    if (!isPlaying || !activeLesson) return;
    const timer = window.setInterval(() => {
      setCurrentSeconds((prev) => {
        if (prev + 1 >= activeLesson.durationSeconds) {
          setIsPlaying(false);
          return activeLesson.durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeLesson]);

  const totalLessons = allLessons.length;
  const completedCount = completedLessonIds.length;
  const progressPct = totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0;
  const isLessonComplete = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;
  const isLessonBookmarked = activeLesson ? bookmarkedLessonIds.includes(activeLesson.id) : false;

  const handleSelectLesson = (lesson: WorkspaceLesson) => {
    setActiveLessonId(lesson.id);
    setIsPlaying(false);
    setCurrentSeconds(lesson.id === 'react-component-architecture' ? 684 : 0);
    setAnnouncerMsg(`Loaded lesson: ${lesson.title}`);
  };

  const handleMarkComplete = async () => {
    if (!activeLesson || isLessonComplete) return;
    const nextCompleted = [...completedLessonIds, activeLesson.id];
    setCompletedLessonIds(nextCompleted);
    const nextPct = Math.min(100, Math.round((nextCompleted.length / Math.max(1, totalLessons)) * 100));
    setAnnouncerMsg(`Lesson marked as complete. Course progress updated to ${nextPct}%.`);

    if (authToken) {
      try {
        await fetch(`/api/dashboard/courses/${encodeURIComponent(workspace.courseId)}/advance`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Local completion state preserved
      }
    }
  };

  const handleToggleBookmark = () => {
    if (!activeLesson) return;
    const next = !isLessonBookmarked;
    setBookmarkedLessonIds((prev) =>
      next ? [...prev, activeLesson.id] : prev.filter((id) => id !== activeLesson.id)
    );
    setAnnouncerMsg(next ? 'Lesson bookmarked.' : 'Bookmark removed.');
  };

  const handleJumpToNotes = () => {
    setActiveTab('notes');
    window.setTimeout(() => {
      noteInputRef.current?.focus();
    }, 50);
  };

  const handleSaveNote = async (text: string) => {
    const timestampLabel = formatTimeMMSS(currentSeconds);
    if (authToken) {
      try {
        const res = await fetch(`/api/learn/${encodeURIComponent(workspace.courseId)}/notes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ text, timestampLabel }),
        });
        if (res.ok) {
          const data = (await res.json()) as { notes?: LessonNoteItem[] };
          if (data.notes) {
            setNotes(data.notes);
            setAnnouncerMsg('Note saved.');
            return;
          }
        }
      } catch {
        // Fallback local save
      }
    }

    setNotes((prev) => [
      {
        id: `note-${Date.now()}`,
        timestampLabel,
        createdAtLabel: 'Just now',
        text,
      },
      ...prev,
    ]);
    setAnnouncerMsg('Note saved.');
  };

  const handleEditNote = async (noteId: string, text: string) => {
    if (authToken) {
      try {
        const res = await fetch(
          `/api/learn/${encodeURIComponent(workspace.courseId)}/notes/${encodeURIComponent(noteId)}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ text }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { notes?: LessonNoteItem[] };
          if (data.notes) {
            setNotes(data.notes);
            setAnnouncerMsg('Note updated.');
            return;
          }
        }
      } catch {
        // Fallback local update
      }
    }

    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, text } : n)));
    setAnnouncerMsg('Note updated.');
  };

  const handleDeleteNote = async (noteId: string) => {
    if (authToken) {
      try {
        const res = await fetch(
          `/api/learn/${encodeURIComponent(workspace.courseId)}/notes/${encodeURIComponent(noteId)}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { notes?: LessonNoteItem[] };
          if (data.notes) {
            setNotes(data.notes);
            setAnnouncerMsg('Note deleted.');
            return;
          }
        }
      } catch {
        // Fallback local delete
      }
    }

    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    setAnnouncerMsg('Note deleted.');
  };

  const handlePostQuestion = (question: string) => {
    setDiscussions((prev) => [
      {
        id: `disc-${Date.now()}`,
        author: session?.name || 'Alex Johnson',
        postedAt: 'Just now',
        question,
      },
      ...prev,
    ]);
    setAnnouncerMsg('Question posted to Lesson Q&A.');
  };

  const handleShare = () => {
    void navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setShareCopied(true);
    setAnnouncerMsg('Lesson workspace link copied.');
    window.setTimeout(() => setShareCopied(false), 2000);
  };

  const handleCompleteWorkspaceTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: 'completed', actionLabel: 'Completed' } : t))
    );
    setAnnouncerMsg('Activity marked as completed.');
  };

  const userInitials = getInitials(session?.name || 'Alex Johnson');

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-background text-on-background">
      {/* Top Learning Navigation Bar */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            aria-label="EdvoSkill Dashboard"
            className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md cursor-pointer"
          >
            <AuthBrandLogo />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/course-details')}
            aria-label="Back to Course"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md shrink-0 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_back
            </span>
            <span className="hidden sm:inline">Back to Course</span>
          </button>

          <div className="min-w-0 hidden md:flex flex-col">
            <p className="font-label text-label-lg text-on-surface truncate">{workspace.courseTitle}</p>
            <nav aria-label="Lesson breadcrumb" className="font-label text-label-md text-on-surface-muted truncate">
              <span>My Courses</span> <span aria-hidden="true">/</span>{' '}
              <span>{activeLesson.moduleLabel.split('·')[0].trim()}</span>{' '}
              <span aria-hidden="true">/</span>{' '}
              <span className="text-highlight">Lesson {String(activeLesson.number).padStart(2, '0')}</span>
            </nav>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Course Progress Indicator */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-card border border-outline">
            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
              donut_large
            </span>
            <span className="font-label text-label-md text-on-surface tabular-nums">
              {progressPct}% · {completedCount}/{totalLessons}
            </span>
          </div>

          <button
            type="button"
            onClick={handleJumpToNotes}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md cursor-pointer transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
              edit_note
            </span>
            <span>Notes</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAiPrompt(undefined);
              setAiModalOpen(true);
            }}
            aria-label="AI Assistant"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-primary/40 hover:bg-surface-elevated text-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              auto_awesome
            </span>
            <span className="hidden sm:inline">AI Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => setCurriculumOpen((prev) => !prev)}
            aria-label="Toggle curriculum"
            aria-expanded={curriculumOpen}
            aria-controls="curriculum-sidebar"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:bg-surface-elevated text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              menu_open
            </span>
            <span className="hidden md:inline">Curriculum</span>
          </button>

          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            aria-label="Learning workspace help"
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              help
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            aria-label="Open Student Dashboard"
            className="w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center shrink-0 cursor-pointer"
          >
            {userInitials}
          </button>
        </div>
      </header>

      {/* Workspace Body: Main Lesson Area + Right Curriculum Sidebar */}
      <div className="flex-1 flex flex-col lg:flex-row relative">
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1160px] mx-auto w-full">
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Video Player */}
          <LessonVideoPlayer
            lesson={activeLesson}
            isPlaying={isPlaying}
            currentSeconds={currentSeconds}
            onTogglePlay={() => setIsPlaying((prev) => !prev)}
            onSeekPercent={(pct) => {
              const target = Math.round((pct / 100) * activeLesson.durationSeconds);
              setCurrentSeconds(target);
            }}
            onAnnounce={setAnnouncerMsg}
          />

          {/* Lesson Information & Actions */}
          <section
            aria-labelledby="lesson-title"
            className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 font-label text-label-md text-on-surface-muted">
                <span className="text-highlight">{activeLesson.moduleLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Lesson {String(activeLesson.number).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activeLesson.durationLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activeLesson.kindLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activeLesson.updatedLabel}</span>
              </div>
              <h1
                id="lesson-title"
                className="font-headline text-headline-lg-mobile sm:text-headline-md text-on-surface text-balance"
              >
                {activeLesson.title}
              </h1>
              <p className="font-body text-body-md text-on-surface-muted max-w-prose text-pretty">
                {activeLesson.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-outline-subtle">
              <button
                type="button"
                onClick={() => void handleMarkComplete()}
                className={`px-4 py-2 rounded-md font-label text-label-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isLessonComplete
                    ? 'bg-success text-on-success'
                    : 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  check_circle
                </span>
                <span>{isLessonComplete ? 'Completed' : 'Mark as Complete'}</span>
              </button>

              <button
                type="button"
                onClick={handleJumpToNotes}
                className="px-3.5 py-2 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                  edit_note
                </span>
                <span>Add to Notes</span>
              </button>

              <button
                type="button"
                aria-pressed={isLessonBookmarked}
                onClick={handleToggleBookmark}
                className={`px-3.5 py-2 rounded-md bg-surface-elevated border font-label text-label-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isLessonBookmarked
                    ? 'border-highlight text-highlight'
                    : 'border-outline hover:border-highlight text-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    isLessonBookmarked ? 'text-highlight' : 'text-on-surface-muted'
                  }`}
                  aria-hidden="true"
                >
                  {isLessonBookmarked ? 'bookmark' : 'bookmark_border'}
                </span>
                <span>{isLessonBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="px-3.5 py-2 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                  {shareCopied ? 'check' : 'share'}
                </span>
                <span>{shareCopied ? 'Link Copied' : 'Share'}</span>
              </button>
            </div>
          </section>

          {/* Previous & Next Lesson Navigation */}
          <nav aria-label="Lesson sequence navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && handleSelectLesson(prevLesson)}
              className="text-left rounded-lg bg-surface-card border border-outline hover:border-primary disabled:opacity-50 disabled:cursor-not-allowed p-4 flex items-center gap-3 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px] text-on-surface-muted shrink-0" aria-hidden="true">
                arrow_back
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-md text-on-surface-muted">Previous Lesson</p>
                <p className="font-label text-label-lg text-on-surface truncate">
                  {prevLesson ? prevLesson.title : 'Beginning of Course'}
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={!nextLesson}
              onClick={() => nextLesson && handleSelectLesson(nextLesson)}
              className="text-left rounded-lg bg-primary-container/60 border border-primary hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-label text-label-md text-highlight">Next Lesson</p>
                <p className="font-label text-label-lg text-on-surface truncate">
                  {nextLesson ? nextLesson.title : 'Course Completed'}
                </p>
              </div>
              <span className="material-symbols-outlined text-[20px] text-on-primary shrink-0" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </nav>

          {/* Lesson Content Tabs */}
          <LessonTabsPanel
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            lesson={activeLesson}
            resources={workspace.resources}
            notes={notes}
            discussions={discussions}
            currentTimestampLabel={formatTimeMMSS(currentSeconds)}
            noteInputRef={noteInputRef}
            onSaveNote={handleSaveNote}
            onEditNote={handleEditNote}
            onDeleteNote={handleDeleteNote}
            onPostQuestion={handlePostQuestion}
            onAnnounce={setAnnouncerMsg}
          />

          {/* AI Learning Assistant Shortcut + Assignments & Assessments */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section
              aria-labelledby="ai-panel-heading"
              className="rounded-lg bg-surface-card border border-primary/40 p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                    auto_awesome
                  </span>
                  <h2 id="ai-panel-heading" className="font-title text-title-md text-on-surface">
                    Need Help Understanding This Lesson?
                  </h2>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Ask your AI Learning Assistant to explain concepts, clarify difficult topics, or help you review
                  this lesson.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {WORKSPACE_AI_SHORTCUTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setAiPrompt(prompt);
                      setAiModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline hover:border-highlight font-label text-label-md text-on-surface cursor-pointer transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-subtle">
                <p className="font-label text-label-md text-on-surface-muted">
                  AI-generated explanations supplement—and do not replace—instructor-authored course materials.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/ai-assistant')}
                  className="font-label text-label-md text-secondary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Full AI Assistant
                </button>
              </div>
            </section>

            <section
              aria-labelledby="activities-heading"
              className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
            >
              <h2 id="activities-heading" className="font-title text-title-md text-on-surface">
                Assignments &amp; Assessments
              </h2>
              <div className="flex flex-col gap-3">
                {tasks.map((task, idx) => (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-md bg-surface-elevated border border-outline-subtle flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface truncate">{task.title}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        {task.status === 'completed' ? 'Completed' : task.dueLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTaskModal(task)}
                      className={`px-3 py-1.5 rounded-md font-label text-label-md shrink-0 cursor-pointer whitespace-nowrap ${
                        idx === 0 && task.status !== 'completed'
                          ? 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                          : 'bg-surface-card border border-outline hover:border-primary text-on-surface'
                      }`}
                    >
                      {task.status === 'completed' ? 'Completed' : task.actionLabel}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </main>

        {/* Collapsible Right-Side Curriculum Sidebar */}
        <CurriculumSidebar
          open={curriculumOpen}
          modules={workspace.modules}
          activeLessonId={activeLesson.id}
          completedLessonIds={completedLessonIds}
          totalLessonsCount={totalLessons}
          onSelectLesson={handleSelectLesson}
          onClose={() => setCurriculumOpen(false)}
        />
      </div>

      <TaskActionModal
        task={activeTaskModal}
        onCompleteTask={handleCompleteWorkspaceTask}
        onOpenAssessment={(quizId) =>
          onOpenAssessment ? onOpenAssessment(quizId) : onNavigate('/assessment')
        }
        onOpenAssignments={(assignmentId) =>
          onOpenAssignments ? onOpenAssignments(assignmentId) : onNavigate('/assignments')
        }
        onClose={() => setActiveTaskModal(null)}
      />
      <AiCopilotModal open={aiModalOpen} initialPrompt={aiPrompt} onClose={() => setAiModalOpen(false)} />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
