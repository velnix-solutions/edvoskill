import React, { useState } from 'react';
import { COURSE_REFERENCES, SKILL_RECOMMENDATIONS } from '../../data/edvoskillData';
import { CourseReference, SkillRecommendation } from '../../types/edvoskill';

interface FeaturesSectionProps {
  onOpenReference: (ref: CourseReference) => void;
  onSelectRecommendation: (rec: SkillRecommendation) => void;
  enrolledRecommendationIds: string[];
}

export const FeaturesSection: React.FC<FeaturesSectionProps> = ({
  onOpenReference,
  onSelectRecommendation,
  enrolledRecommendationIds,
}) => {
  const [moduleLabDone, setModuleLabDone] = useState(false);

  return (
    <section id="features" className="py-16 lg:py-24 bg-surface border-y border-outline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
        <div className="max-w-2xl flex flex-col gap-3">
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">
            PLATFORM CAPABILITIES
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            Every Tool Needed to Teach, Learn, and Measure Mastery
          </h2>
          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            Built as a cohesive dark-mode workspace where AI guidance, live instruction, and real-time analytics live
            side by side.
          </p>
        </div>

        {/* Varied Bento Grid for 6 Features */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          {/* Feature 1: AI Learning Assistant (Wide 7-col) */}
          <article className="md:col-span-7 bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 text-highlight font-label text-label-md uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    psychology
                  </span>
                  AI Learning Assistant
                </span>
                <h3 className="font-headline text-headline-md text-on-surface-card">
                  Instant Answers Grounded in Your Syllabus
                </h3>
                <p className="font-body text-body-md text-on-surface-muted max-w-prose">
                  Ask questions mid-lecture and receive step-by-step explanations linked directly to timestamps,
                  slides, and reading notes.
                </p>
              </div>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-label text-label-md shrink-0">
                  Student
                </span>
                <span className="font-body text-body-sm text-on-surface">
                  Why does batch norm stabilize deeper layers?
                </span>
              </div>
              <div className="flex items-start gap-2 pt-2 border-t border-outline-subtle">
                <span className="px-2 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-md shrink-0">
                  EdvoAI
                </span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  It normalizes mini-batch activations, smoothing the loss landscape.{' '}
                  <button
                    type="button"
                    onClick={() => onOpenReference(COURSE_REFERENCES['lecture-05'])}
                    className="text-secondary hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary rounded-sm cursor-pointer"
                  >
                    Ref: Lecture 05 (14:20)
                  </button>
                </span>
              </div>
            </div>
          </article>

          {/* Feature 2: Smart Course Management (5-col) */}
          <article className="md:col-span-5 bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-secondary font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  account_tree
                </span>
                Smart Course Management
              </span>
              <h3 className="font-headline text-headline-md text-on-surface-card">
                Structured Modules, Zero Friction
              </h3>
              <p className="font-body text-body-md text-on-surface-muted">
                Organize video lessons, code labs, and reading packets with automated prerequisite pacing.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-body-sm">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="material-symbols-outlined text-[16px] text-success" aria-hidden="true">
                    check_circle
                  </span>
                  1. Linear Algebra Primer
                </span>
                <span className="font-label text-label-md text-on-surface-muted tabular-nums">100%</span>
              </div>
              <button
                type="button"
                onClick={() => setModuleLabDone((prev) => !prev)}
                className="flex items-center justify-between text-body-sm w-full text-left rounded-sm hover:bg-surface-card/60 py-0.5 transition-colors duration-150 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span
                    className={`material-symbols-outlined text-[16px] ${
                      moduleLabDone ? 'text-success' : 'text-primary'
                    }`}
                    aria-hidden="true"
                  >
                    {moduleLabDone ? 'check_circle' : 'play_circle'}
                  </span>
                  2. Gradient Descent Lab
                </span>
                <span
                  className={`font-label text-label-md tabular-nums ${
                    moduleLabDone ? 'text-success' : 'text-highlight'
                  }`}
                >
                  {moduleLabDone ? '100%' : 'In Progress'}
                </span>
              </button>
              <div className="flex items-center justify-between text-body-sm">
                <span
                  className={`inline-flex items-center gap-2 ${
                    moduleLabDone ? 'text-on-surface' : 'text-on-surface-muted'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${
                      moduleLabDone ? 'text-secondary' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {moduleLabDone ? 'play_circle' : 'lock'}
                  </span>
                  3. Transformer Attention
                </span>
                <span className="font-label text-label-md text-on-surface-muted">
                  {moduleLabDone ? 'Unlocked' : 'Unlocks Fri'}
                </span>
              </div>
            </div>
          </article>

          {/* Feature 3: Interactive Assessments (4-col) */}
          <article className="md:col-span-4 bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-highlight font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  quiz
                </span>
                Interactive Assessments
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface-card">
                Adaptive Quizzes &amp; Code Checks
              </h3>
              <p className="font-body text-body-sm text-on-surface-muted">
                Auto-graded rubrics with instant diagnostic hints when a learner gets stuck.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">Q3: Time Complexity</span>
                <span className="font-label text-label-md text-success tabular-nums">Passed 10/10</span>
              </div>
              <div className="px-3 py-2 rounded-sm bg-background border border-outline-subtle font-label text-label-md text-secondary">
                O(n log n) — Optimal merge sort
              </div>
            </div>
          </article>

          {/* Feature 4: Learning Analytics (4-col) */}
          <article className="md:col-span-4 bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-secondary font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  monitoring
                </span>
                Learning Analytics
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface-card">Real-Time Mastery Telemetry</h3>
              <p className="font-body text-body-sm text-on-surface-muted">
                Track retention velocity, topic bottlenecks, and cohort readiness at a glance.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-muted">Concept Retention</span>
                <span className="font-label text-label-md text-secondary tabular-nums">89.4%</span>
              </div>
              <svg className="w-full h-14" viewBox="0 0 220 50" fill="none" aria-hidden="true">
                <path
                  d="M5 42 C40 38, 65 24, 95 28 C125 32, 155 12, 215 8"
                  stroke="#19C6D2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M5 42 C40 38, 65 24, 95 28 C125 32, 155 12, 215 8 L215 48 L5 48 Z"
                  fill="#19C6D2"
                  fillOpacity="0.12"
                />
              </svg>
            </div>
          </article>

          {/* Feature 5: Live Virtual Classrooms (4-col) */}
          <article className="md:col-span-4 bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-highlight font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  videocam
                </span>
                Live Virtual Classrooms
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface-card">HD Seminars &amp; Breakouts</h3>
              <p className="font-body text-body-sm text-on-surface-muted">
                Low-latency video rooms with shared whiteboards and automated AI summaries.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                  videocam
                </span>
                <span className="font-label text-label-md text-on-surface">Cohort Room B</span>
              </div>
              <span className="font-label text-label-md text-highlight tabular-nums">
                42 Active
              </span>
            </div>
          </article>

          {/* Feature 6: Personalized Recommendations (Full 12-col horizontal strip) */}
          <article className="md:col-span-12 bg-surface-card border border-outline rounded-lg p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-secondary font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  explore
                </span>
                Personalized Recommendations
              </span>
              <h3 className="font-headline text-headline-md text-on-surface-card">
                Adaptive Skill Paths Built Around Your Goals
              </h3>
              <p className="font-body text-body-md text-on-surface-muted max-w-prose">
                EdvoSkill maps quiz performance and career targets to surface the exact next module, workshop, or
                mentor session you need.
              </p>
            </div>
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SKILL_RECOMMENDATIONS.map((rec) => {
                const isEnrolled = enrolledRecommendationIds.includes(rec.id);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectRecommendation(rec)}
                    className="text-left p-3.5 rounded-md bg-surface-elevated border border-outline-subtle hover:border-highlight/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 flex flex-col gap-1 cursor-pointer"
                  >
                    <span
                      className={`font-label text-label-md ${
                        isEnrolled
                          ? 'text-success'
                          : rec.tagTone === 'secondary'
                          ? 'text-secondary'
                          : 'text-highlight'
                      }`}
                    >
                      {isEnrolled ? 'Enrolled' : rec.tag}
                    </span>
                    <span className="font-label text-label-lg text-on-surface">{rec.title}</span>
                    <span className="font-body text-body-sm text-on-surface-muted">{rec.meta}</span>
                  </button>
                );
              })}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
