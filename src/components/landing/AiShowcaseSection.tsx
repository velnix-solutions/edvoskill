import React, { useState } from 'react';
import { FOLLOWUP_EXCHANGES, INITIAL_AI_EXCHANGE } from '../../data/edvoskillData';
import { AiExchange, CourseReference } from '../../types/edvoskill';

interface AiShowcaseSectionProps {
  onOpenReference: (ref: CourseReference) => void;
}

export const AiShowcaseSection: React.FC<AiShowcaseSectionProps> = ({ onOpenReference }) => {
  const [activeExchange, setActiveExchange] = useState<AiExchange>(INITIAL_AI_EXCHANGE);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);

  const handleSelectFollowup = (key: 'pytorch' | 'multihead' | 'quiz') => {
    setActiveExchange(FOLLOWUP_EXCHANGES[key]);
    setSelectedQuizOption(null);
  };

  const handleReset = () => {
    setActiveExchange(INITIAL_AI_EXCHANGE);
    setSelectedQuizOption(null);
  };

  return (
    <section id="ai-showcase" className="py-16 lg:py-24 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-96 ambient-violet"
        aria-hidden="true"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Narrative */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <span className="font-label text-label-md uppercase tracking-widest text-highlight">
            AI EXPERIENCE SHOWCASE
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-background text-balance">
            A Study Partner That Knows Every Slide, Paper, and Lab
          </h2>
          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            Unlike generic chatbots, EdvoAI cites your exact course materials, generates targeted practice problems,
            and adapts to how you learn best.
          </p>
          <ul className="flex flex-col gap-3 pt-2">
            <li className="flex items-center gap-3 font-body text-body-md text-on-surface">
              <span className="material-symbols-outlined text-[20px] text-secondary shrink-0" aria-hidden="true">
                verified
              </span>
              Direct lecture-timestamp and textbook citations
            </li>
            <li className="flex items-center gap-3 font-body text-body-md text-on-surface">
              <span className="material-symbols-outlined text-[20px] text-highlight shrink-0" aria-hidden="true">
                bolt
              </span>
              Follow-up prompts that deepen conceptual mastery
            </li>
            <li className="flex items-center gap-3 font-body text-body-md text-on-surface">
              <span className="material-symbols-outlined text-[20px] text-secondary shrink-0" aria-hidden="true">
                lock
              </span>
              Private to your enrolled cohorts and institution
            </li>
          </ul>
        </div>

        {/* Realistic AI Chat Interface */}
        <div className="lg:col-span-7">
          <div className="rounded-xl bg-surface-card/90 backdrop-blur-md border border-outline p-5 sm:p-6 shadow-2xl flex flex-col gap-5">
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-subtle">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    auto_awesome
                  </span>
                </div>
                <div>
                  <p className="font-title text-title-md text-on-surface">EdvoAI Tutor — CS402</p>
                  <p className="font-body text-body-sm text-secondary">Context: Week 4 • Attention &amp; Transformers</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {activeExchange.id !== 'initial' && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-2.5 py-1 rounded-md bg-surface-elevated border border-outline hover:border-highlight font-label text-label-md text-highlight transition-colors duration-150 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <span className="px-2.5 py-1 rounded-full bg-surface-elevated border border-outline font-label text-label-md text-on-surface-muted tabular-nums">
                  3 Sources Loaded
                </span>
              </div>
            </div>

            {/* Student Question */}
            <div className="flex justify-end">
              <div className="max-w-lg rounded-lg rounded-br-sm bg-primary text-on-primary px-4 py-3 shadow-md shadow-primary/20">
                <p className="font-body text-body-md">{activeExchange.question}</p>
              </div>
            </div>

            {/* AI Explanation */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-surface-elevated border border-outline flex items-center justify-center text-highlight shrink-0 mt-1">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  psychology
                </span>
              </div>
              <div className="flex-1 rounded-lg bg-surface-elevated border border-outline-subtle p-4 flex flex-col gap-3 min-w-0">
                <p className="font-body text-body-md text-on-surface">{activeExchange.lead}</p>
                <p className="font-body text-body-sm text-on-surface-muted">{activeExchange.detail}</p>

                {activeExchange.codeBlock && (
                  <pre className="p-3 rounded-md bg-background border border-outline-subtle font-mono text-xs text-secondary overflow-x-auto leading-relaxed">
                    <code>{activeExchange.codeBlock}</code>
                  </pre>
                )}

                {activeExchange.quizPrompt && (
                  <div className="p-3 rounded-md bg-background border border-outline-subtle flex flex-col gap-2.5">
                    <p className="font-label text-label-lg text-on-surface">{activeExchange.quizPrompt.question}</p>
                    <div className="flex flex-col gap-2">
                      {activeExchange.quizPrompt.options.map((opt, idx) => {
                        const isPicked = selectedQuizOption === idx;
                        const isCorrect = idx === activeExchange.quizPrompt?.correctIndex;
                        const showFeedback = selectedQuizOption !== null;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSelectedQuizOption(idx)}
                            className={`text-left px-3 py-2 rounded-md border font-label text-label-md transition-colors duration-150 cursor-pointer flex items-center justify-between gap-2 ${
                              showFeedback && isCorrect
                                ? 'bg-success/15 border-success text-on-surface'
                                : showFeedback && isPicked && !isCorrect
                                ? 'bg-error/15 border-error text-on-surface'
                                : 'bg-surface-elevated border-outline text-on-surface-muted hover:border-highlight hover:text-on-surface'
                            }`}
                          >
                            <span>{opt}</span>
                            {showFeedback && isCorrect && (
                              <span className="text-success font-label text-label-md">Correct</span>
                            )}
                            {showFeedback && isPicked && !isCorrect && (
                              <span className="text-error font-label text-label-md">Try again</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {selectedQuizOption !== null && (
                      <p className="font-body text-body-sm text-secondary pt-1">
                        {activeExchange.quizPrompt.explanation}
                      </p>
                    )}
                  </div>
                )}

                {/* Course-Resource References */}
                <div className="pt-2 border-t border-outline-subtle flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface-muted uppercase tracking-wider">
                    Course References
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeExchange.references.map((refItem) => (
                      <button
                        key={refItem.id}
                        type="button"
                        onClick={() => onOpenReference(refItem)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container border border-secondary/30 hover:border-secondary font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {refItem.icon}
                        </span>
                        {refItem.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Suggested Follow-up Questions */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="font-label text-label-md text-on-surface-muted">Suggested follow-ups:</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectFollowup('pytorch')}
                  className={`px-3 py-1.5 rounded-full border font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeExchange.id === 'pytorch'
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-elevated border-outline hover:border-highlight text-on-surface'
                  }`}
                >
                  Show a PyTorch example
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectFollowup('multihead')}
                  className={`px-3 py-1.5 rounded-full border font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeExchange.id === 'multihead'
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-elevated border-outline hover:border-highlight text-on-surface'
                  }`}
                >
                  Compare with Multi-Head Attention
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectFollowup('quiz')}
                  className={`px-3 py-1.5 rounded-full border font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeExchange.id === 'quiz'
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-elevated border-outline hover:border-highlight text-on-surface'
                  }`}
                >
                  Quiz me on this concept
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
