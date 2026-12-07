import React from 'react';

export const HowItWorksSection: React.FC = () => {
  return (
    <section id="how-it-works" className="py-16 lg:py-24 bg-surface border-y border-outline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3">
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">HOW IT WORKS</span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            From Sign-Up to Mastery in Three Steps
          </h2>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-full bg-primary text-on-primary font-headline text-headline-sm flex items-center justify-center tabular-nums">
                1
              </span>
              <span className="material-symbols-outlined text-[24px] text-highlight" aria-hidden="true">
                person_add
              </span>
            </div>
            <h3 className="font-headline text-headline-sm text-on-surface-card">Create Your Account</h3>
            <p className="font-body text-body-md text-on-surface-muted">
              Set your learning goals, current skill level, and preferred schedule in under two minutes.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-full bg-primary text-on-primary font-headline text-headline-sm flex items-center justify-center tabular-nums">
                2
              </span>
              <span className="material-symbols-outlined text-[24px] text-secondary" aria-hidden="true">
                search
              </span>
            </div>
            <h3 className="font-headline text-headline-sm text-on-surface-card">Discover and Enroll</h3>
            <p className="font-body text-body-md text-on-surface-muted">
              Browse AI-curated courses, live instructor cohorts, and hands-on labs matched to your path.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-full bg-secondary text-on-secondary font-headline text-headline-sm flex items-center justify-center tabular-nums">
                3
              </span>
              <span className="material-symbols-outlined text-[24px] text-secondary" aria-hidden="true">
                trending_up
              </span>
            </div>
            <h3 className="font-headline text-headline-sm text-on-surface-card">Learn and Track Progress</h3>
            <p className="font-body text-body-md text-on-surface-muted">
              Study with your EdvoAI copilot, complete interactive assessments, and earn verified credentials.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
