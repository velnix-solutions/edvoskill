import React from 'react';
import { AI_WELCOME_PROMPTS } from '../../data/aiAssistantData';
import {
  AiChatMessage,
  AiCourseContext,
  AiStructuredBlock,
} from '../../types/edvoskill';

interface AiChatWorkspaceProps {
  messages: AiChatMessage[];
  selectedCourse: AiCourseContext | null;
  composerValue: string;
  composerRef: React.RefObject<HTMLTextAreaElement | null>;
  isThinking: boolean;
  serviceError: string | null;
  copiedMessageId: string | null;
  announcement: string;
  onComposerChange: (value: string) => void;
  onSelectPrompt: (promptText: string) => void;
  onSendMessage: () => void;
  onRetryLast: () => void;
  onCopyMessage: (message: AiChatMessage) => void;
  onRegenerateMessage: (messageId: string) => void;
  onFeedback: (messageId: string, feedback: 'helpful' | 'not-helpful') => void;
  onOpenLesson: (courseId: string) => void;
}

const StructuredBlocksView: React.FC<{ blocks: AiStructuredBlock[] }> = ({ blocks }) => {
  return (
    <div className="flex flex-col gap-3 font-body text-body-sm text-on-surface">
      {blocks.map((block, index) => {
        if (block.type === 'paragraph') {
          return (
            <p key={index} className="text-pretty leading-relaxed">
              {block.text}
            </p>
          );
        }
        if (block.type === 'heading') {
          return (
            <h3 key={index} className="font-label text-label-lg text-on-surface pt-1">
              {block.text}
            </h3>
          );
        }
        if (block.type === 'ordered-list') {
          return (
            <ol key={index} className="list-decimal pl-5 flex flex-col gap-1.5 text-on-surface-muted">
              {block.items.map((item, idx) => (
                <li key={idx}>
                  {item.lead && <strong className="text-on-surface">{item.lead} </strong>}
                  <span>{item.text}</span>
                </li>
              ))}
            </ol>
          );
        }
        if (block.type === 'bullet-list') {
          return (
            <ul key={index} className="list-disc pl-5 flex flex-col gap-1.5 text-on-surface-muted">
              {block.items.map((item, idx) => (
                <li key={idx}>
                  {item.lead && <strong className="text-on-surface">{item.lead} </strong>}
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <div key={index} className="overflow-x-auto rounded-md border border-outline mt-1">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-elevated border-b border-outline">
                <tr>
                  {block.headers.map((header) => (
                    <th key={header} className="px-3.5 py-2 font-label text-label-md text-on-surface">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-subtle">
                {block.rows.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={`px-3.5 py-2 ${
                          cellIdx === 0
                            ? 'font-label text-label-md text-secondary'
                            : 'text-on-surface-muted'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
};

export const AiChatWorkspace: React.FC<AiChatWorkspaceProps> = ({
  messages,
  selectedCourse,
  composerValue,
  composerRef,
  isThinking,
  serviceError,
  copiedMessageId,
  announcement,
  onComposerChange,
  onSelectPrompt,
  onSendMessage,
  onRetryLast,
  onCopyMessage,
  onRegenerateMessage,
  onFeedback,
  onOpenLesson,
}) => {
  const isWelcome = messages.length === 0 && !isThinking && !serviceError;
  const canSend = composerValue.trim().length > 0 && !isThinking;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSendMessage();
      }
    }
  };

  return (
    <main className="flex-1 min-w-0 min-h-0 flex flex-col justify-between bg-background ai-glow">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Scrollable Chat Viewport */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-6 max-w-3xl w-full mx-auto">
        {isWelcome ? (
          <section
            aria-labelledby="ai-welcome-heading"
            className="flex flex-col items-center text-center gap-6 py-6"
          >
            <div className="w-16 h-16 rounded-xl bg-surface-card border border-primary/50 flex items-center justify-center">
              <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path
                  d="M24 6L28.5 19.5L42 24L28.5 28.5L24 42L19.5 28.5L6 24L19.5 19.5L24 6Z"
                  fill="#7047FF"
                />
                <circle cx="24" cy="24" r="5" fill="#19C6D2" />
              </svg>
            </div>
            <div className="flex flex-col gap-2 max-w-lg">
              <h2
                id="ai-welcome-heading"
                className="font-headline text-headline-lg-mobile sm:text-headline-md text-on-surface text-balance"
              >
                Learn Smarter with Your AI Assistant.
              </h2>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Ask questions, explore difficult concepts, and get help understanding your course materials.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full text-left pt-2">
              {AI_WELCOME_PROMPTS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onSelectPrompt(card.promptTemplate(selectedCourse))}
                  className="rounded-lg bg-surface-card border border-outline hover:border-primary p-5 flex flex-col gap-2 transition-colors duration-150 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${
                      card.tone === 'secondary' ? 'text-secondary' : 'text-highlight'
                    }`}
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>
                  <p className="font-label text-label-lg text-on-surface">{card.title}</p>
                  <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                    {card.description}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section aria-label="Conversation messages" className="flex flex-col gap-6">
            {!selectedCourse && messages.length > 0 && (
              <div className="rounded-md bg-surface-card border border-warning/60 p-4 flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-warning shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  info
                </span>
                <div>
                  <p className="font-label text-label-lg text-on-surface">
                    Course-specific sources unavailable
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    No active course context is selected. Select an enrolled course on the right panel to ground
                    replies in lesson materials.
                  </p>
                </div>
              </div>
            )}

            {messages.map((msg) => {
              if (msg.role === 'student') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-xl rounded-lg bg-primary-container border border-primary/50 px-5 py-3.5 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-label text-label-md text-on-primary-container">You</span>
                        <span className="font-mono text-label-sm text-on-primary-container/75 tabular-nums">
                          {msg.timestampLabel}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-on-primary-container whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              }

              const isCopied = copiedMessageId === msg.id;
              return (
                <article
                  key={msg.id}
                  aria-label="AI assistant response"
                  className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-subtle">
                    <div className="flex items-center gap-2">
                      <span
                        className="material-symbols-outlined text-[18px] text-highlight"
                        aria-hidden="true"
                      >
                        auto_awesome
                      </span>
                      <span className="font-label text-label-lg text-on-surface">
                        EdvoSkill AI Assistant
                      </span>
                    </div>
                    <span className="font-label text-label-md text-highlight">
                      AI-Generated Explanation
                    </span>
                  </div>

                  {msg.retrievalUnavailable && (
                    <div className="rounded-md bg-surface-elevated border border-warning/50 p-3 flex items-start gap-2.5">
                      <span
                        className="material-symbols-outlined text-[18px] text-warning shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        info
                      </span>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Generated in general study mode without course-specific lesson grounding.
                      </p>
                    </div>
                  )}

                  <StructuredBlocksView
                    blocks={msg.blocks || [{ type: 'paragraph', text: msg.text || '' }]}
                  />

                  {msg.courseReference && (
                    <div className="rounded-md bg-surface-elevated border border-outline-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className="material-symbols-outlined text-[18px] text-secondary shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          menu_book
                        </span>
                        <div className="min-w-0">
                          <p className="font-label text-label-md text-on-surface truncate">
                            Course Reference • {msg.courseReference.courseTitle}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-muted truncate">
                            {msg.courseReference.sectionDetail}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLesson(msg.courseReference!.courseId)}
                        className="px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-secondary text-secondary font-label text-label-md shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        Open Lesson
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-subtle">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCopyMessage(msg)}
                        className="px-2.5 py-1 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface-muted hover:text-on-surface font-label text-label-md inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {isCopied ? 'check' : 'content_copy'}
                        </span>
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isThinking}
                        onClick={() => onRegenerateMessage(msg.id)}
                        className="px-2.5 py-1 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface-muted hover:text-on-surface font-label text-label-md inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          refresh
                        </span>
                        <span>Regenerate</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Mark response helpful"
                        aria-pressed={msg.feedback === 'helpful'}
                        onClick={() => onFeedback(msg.id, 'helpful')}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-elevated border cursor-pointer ${
                          msg.feedback === 'helpful'
                            ? 'border-secondary text-secondary'
                            : 'border-outline text-on-surface-muted hover:text-secondary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          thumb_up
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label="Mark response not helpful"
                        aria-pressed={msg.feedback === 'not-helpful'}
                        onClick={() => onFeedback(msg.id, 'not-helpful')}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-elevated border cursor-pointer ${
                          msg.feedback === 'not-helpful'
                            ? 'border-error text-error'
                            : 'border-outline text-on-surface-muted hover:text-error'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          thumb_down
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {isThinking && (
              <div
                role="status"
                className="rounded-lg bg-surface-card border border-primary/40 p-5 flex items-center gap-3"
              >
                <span
                  className="material-symbols-outlined text-[22px] text-highlight animate-spin shrink-0"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <p className="font-label text-label-lg text-on-surface">
                  EdvoSkill AI Assistant is reviewing your course context...
                </p>
              </div>
            )}

            {serviceError && (
              <div
                role="alert"
                className="rounded-lg bg-surface-card border border-error p-6 flex flex-col items-start gap-3"
              >
                <div className="flex items-center gap-2 text-error">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    cloud_off
                  </span>
                  <h2 className="font-label text-label-lg text-on-surface">
                    AI Learning Assistant Unavailable
                  </h2>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">{serviceError}</p>
                <button
                  type="button"
                  onClick={onRetryLast}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer"
                >
                  Retry Connection
                </button>
              </div>
            )}
          </section>
        )}
        </div>
      </div>

      {/* Fixed-Bottom Message Composer */}
      <div className="shrink-0 bg-surface/95 backdrop-blur-md border-t border-outline px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            {selectedCourse ? (
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-secondary min-w-0">
                <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                  menu_book
                </span>
                <span className="truncate">
                  Context: {selectedCourse.courseTitle} • {selectedCourse.lesson}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted min-w-0">
                <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                  public
                </span>
                <span className="truncate">General Study Mode • No course selected</span>
              </span>
            )}
            <span className="hidden sm:inline font-label text-label-md text-on-surface-muted shrink-0 whitespace-nowrap">
              Enter to send • Shift+Enter for new line
            </span>
          </div>

          <div className="flex items-end gap-2.5 rounded-lg bg-surface-card border border-outline p-2.5 focus-within:border-primary">
            <label htmlFor="ai-composer-input" className="sr-only">
              Ask anything about your learning
            </label>
            <textarea
              ref={composerRef}
              id="ai-composer-input"
              rows={2}
              value={composerValue}
              onChange={(e) => onComposerChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your learning..."
              className="flex-1 bg-transparent border-0 text-on-surface placeholder:text-on-surface-muted/70 focus:ring-0 focus:outline-none font-body text-body-sm resize-none"
            />
            <button
              type="button"
              disabled={!canSend}
              onClick={onSendMessage}
              className={`px-4 py-2 rounded-md font-label text-label-lg inline-flex items-center gap-1.5 shrink-0 transition-colors duration-150 whitespace-nowrap ${
                canSend
                  ? 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight cursor-pointer'
                  : 'bg-surface-elevated border border-outline text-on-surface-muted cursor-not-allowed'
              }`}
            >
              <span>Send</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
            </button>
          </div>

          <p className="font-body text-body-sm text-on-surface-muted text-center">
            AI responses can contain mistakes. Verify important information with your course materials or
            instructor.
          </p>
        </div>
      </div>
    </main>
  );
};
