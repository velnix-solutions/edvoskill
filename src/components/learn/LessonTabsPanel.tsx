import React, { useState } from 'react';
import {
  DiscussionThreadItem,
  LessonNoteItem,
  LessonResourceItem,
  WorkspaceLesson,
} from '../../types/edvoskill';

export type WorkspaceTabId = 'overview' | 'resources' | 'notes' | 'discussion';

interface LessonTabsPanelProps {
  activeTab: WorkspaceTabId;
  onChangeTab: (tab: WorkspaceTabId) => void;
  lesson: WorkspaceLesson;
  resources: LessonResourceItem[];
  notes: LessonNoteItem[];
  discussions: DiscussionThreadItem[];
  currentTimestampLabel: string;
  noteInputRef: React.RefObject<HTMLTextAreaElement | null>;
  onSaveNote: (text: string) => Promise<void>;
  onEditNote: (noteId: string, text: string) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onPostQuestion: (question: string) => void;
  onAnnounce: (msg: string) => void;
}

export const LessonTabsPanel: React.FC<LessonTabsPanelProps> = ({
  activeTab,
  onChangeTab,
  lesson,
  resources,
  notes,
  discussions,
  currentTimestampLabel,
  noteInputRef,
  onSaveNote,
  onEditNote,
  onDeleteNote,
  onPostQuestion,
  onAnnounce,
}) => {
  const [draftNote, setDraftNote] = useState('');
  const [noteStatus, setNoteStatus] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [downloadedIds, setDownloadedIds] = useState<string[]>([]);
  const [questionComposerOpen, setQuestionComposerOpen] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState('');

  const handleSaveNewNote = async () => {
    const trimmed = draftNote.trim();
    if (!trimmed) return;
    await onSaveNote(trimmed);
    setDraftNote('');
    setNoteStatus('Saved');
    window.setTimeout(() => setNoteStatus(''), 2500);
  };

  const handleDownloadResource = (res: LessonResourceItem) => {
    const blob = new Blob([res.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = res.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedIds((prev) => (prev.includes(res.id) ? prev : [...prev, res.id]));
    onAnnounce(`Downloaded ${res.title}.`);
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftQuestion.trim();
    if (!trimmed) return;
    onPostQuestion(trimmed);
    setDraftQuestion('');
    setQuestionComposerOpen(false);
  };

  const tabs: { id: WorkspaceTabId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'resources', label: `Resources (${resources.length})` },
    { id: 'notes', label: `Notes (${notes.length})` },
    { id: 'discussion', label: 'Discussion' },
  ];

  return (
    <section
      aria-label="Lesson materials and notes"
      className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col"
    >
      <div
        role="tablist"
        aria-label="Lesson sections"
        className="flex flex-wrap border-b border-outline bg-surface px-4 pt-2 gap-1"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`panel-${tab.id}`}
              onClick={() => onChangeTab(tab.id)}
              className={`px-4 py-2.5 border-b-2 font-label text-label-lg cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'border-primary text-on-surface'
                  : 'border-transparent text-on-surface-muted hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h2 className="font-title text-title-md text-on-surface">Lesson Objectives</h2>
            <ul className="flex flex-col gap-2">
              {lesson.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2.5 font-body text-body-sm text-on-surface-muted">
                  <span
                    className="material-symbols-outlined text-[18px] text-secondary shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-outline-subtle">
            <h3 className="font-label text-label-lg text-on-surface">Key Concepts</h3>
            <div className="flex flex-wrap items-center gap-2 font-label text-label-md text-on-surface-muted">
              {lesson.keyConcepts.map((concept, idx) => (
                <React.Fragment key={concept}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{concept}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Resources */}
      {activeTab === 'resources' && (
        <div id="panel-resources" role="tabpanel" aria-labelledby="tab-resources" className="p-6 flex flex-col gap-3">
          {resources.map((res) => {
            const downloaded = downloadedIds.includes(res.id);
            return (
              <div
                key={res.id}
                className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[22px] shrink-0 ${
                      res.tone === 'primary' ? 'text-highlight' : 'text-secondary'
                    }`}
                    aria-hidden="true"
                  >
                    {res.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-on-surface">{res.title}</p>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">{res.meta}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadResource(res)}
                  className={`px-3.5 py-1.5 rounded-md font-label text-label-md cursor-pointer whitespace-nowrap transition-colors ${
                    downloaded
                      ? 'bg-secondary-container text-on-secondary-container border border-secondary/40'
                      : 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                  }`}
                >
                  {downloaded ? 'Downloaded' : 'Download'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Notes */}
      {activeTab === 'notes' && (
        <div id="panel-notes" role="tabpanel" aria-labelledby="tab-notes" className="p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="lesson-note-input" className="font-label text-label-lg text-on-surface">
                Add a personal note (at <span className="tabular-nums">{currentTimestampLabel}</span>)
              </label>
              {noteStatus && <span className="font-label text-label-md text-secondary">{noteStatus}</span>}
            </div>
            <textarea
              ref={noteInputRef}
              id="lesson-note-input"
              rows={3}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Write key takeaways, questions, or code snippets from this lesson..."
              className="w-full rounded-md bg-surface-elevated border border-outline p-3 text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleSaveNewNote()}
                className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer transition-colors"
              >
                Save Note
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-outline-subtle">
            {notes.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">
                No personal notes saved yet for this course.
              </p>
            ) : (
              notes.map((note) => {
                const isEditing = editingNoteId === note.id;
                return (
                  <div
                    key={note.id}
                    className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-highlight tabular-nums">
                        {note.timestampLabel} · {note.createdAtLabel}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setEditingText(note.text);
                          }}
                          className="font-label text-label-md text-on-surface-muted hover:text-on-surface cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteNote(note.id)}
                          className="font-label text-label-md text-error hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          rows={2}
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          aria-label="Edit saved note"
                          className="w-full rounded-md bg-background border border-outline p-2.5 text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-3 py-1 rounded-md bg-surface-card border border-outline text-on-surface-muted font-label text-label-md cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const cleaned = editingText.trim();
                              if (cleaned) {
                                void onEditNote(note.id, cleaned);
                              }
                              setEditingNoteId(null);
                            }}
                            className="px-3 py-1 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-body-sm text-on-surface">{note.text}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Discussion */}
      {activeTab === 'discussion' && (
        <div
          id="panel-discussion"
          role="tabpanel"
          aria-labelledby="tab-discussion"
          className="p-6 flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-title text-title-md text-on-surface">Lesson Q&amp;A</h2>
            <button
              type="button"
              onClick={() => setQuestionComposerOpen((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer transition-colors"
            >
              {questionComposerOpen ? 'Cancel' : 'Post a Question'}
            </button>
          </div>

          {questionComposerOpen && (
            <form
              onSubmit={handleSubmitQuestion}
              className="p-4 rounded-md bg-surface-elevated border border-primary/40 flex flex-col gap-3"
            >
              <label htmlFor="qa-question-input" className="font-label text-label-md text-on-surface">
                Ask your instructor or cohort
              </label>
              <textarea
                id="qa-question-input"
                rows={2}
                value={draftQuestion}
                onChange={(e) => setDraftQuestion(e.target.value)}
                placeholder="Describe what you'd like clarified in this lesson..."
                className="w-full rounded-md bg-background border border-outline p-3 text-on-surface placeholder:text-on-surface-muted/70 font-body text-body-sm focus:border-primary focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer"
                >
                  Submit Question
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-col gap-4">
            {discussions.map((thread) => (
              <div
                key={thread.id}
                className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-lg text-on-surface">{thread.author}</span>
                  <span className="font-label text-label-md text-on-surface-muted">{thread.postedAt}</span>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">{thread.question}</p>
                {thread.reply && (
                  <div className="p-3 rounded-md bg-surface border border-secondary/35 flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-label text-label-md text-on-surface">{thread.reply.author}</span>
                      <span className="font-label text-label-md text-secondary">· {thread.reply.roleLabel}</span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">{thread.reply.body}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
