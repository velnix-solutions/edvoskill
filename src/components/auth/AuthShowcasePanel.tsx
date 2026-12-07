import React from 'react';
import { AppRoute } from '../../types/edvoskill';

interface AuthShowcasePanelProps {
  onNavigate: (route: AppRoute) => void;
}

export const AuthBrandLogo: React.FC = () => (
  <svg className="w-9 h-9 shrink-0" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="#151D35" />
    <path d="M10 44L25 29H44L37 36H25L18 44H10Z" fill="#7047FF" />
    <path d="M10 30L25 15H46L39 22H25L18 30H10Z" fill="#A78BFA" />
    <path d="M18 51H43L50 44H25L18 51Z" fill="#7047FF" />
    <path
      d="M50 10L52.6 16.4L59 19L52.6 21.6L50 28L47.4 21.6L41 19L47.4 16.4L50 10Z"
      fill="#19C6D2"
    />
  </svg>
);

export const AuthShowcasePanel: React.FC<AuthShowcasePanelProps> = ({ onNavigate }) => {
  return (
    <aside className="order-2 lg:order-1 lg:col-span-5 relative bg-background border-t lg:border-t-0 lg:border-r border-outline p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-10 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-blueprint opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 ambient-violet" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 ambient-cyan" aria-hidden="true" />

      {/* Brand Header & Headline */}
      <div className="relative z-10 flex flex-col gap-6">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-3 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg text-left cursor-pointer"
        >
          <AuthBrandLogo />
          <div className="flex flex-col">
            <span className="font-headline text-headline-sm text-on-background leading-none">EdvoSkill</span>
            <span className="font-label text-label-md text-on-surface-muted mt-0.5">by Velnix Solutions</span>
          </div>
        </button>

        <div className="flex flex-col gap-3">
          <h2 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-background text-balance">
            Start Building Your Future.
          </h2>
          <p className="font-body text-body-md text-on-surface-muted text-pretty max-w-md">
            Join an intelligent learning ecosystem where adaptive AI tutoring, live instructor cohorts, and real-time
            skill telemetry work together.
          </p>
        </div>
      </div>

      {/* Realistic Product Component Showcase */}
      <div className="relative z-10 flex flex-col gap-4">
        {/* Floating Course Progress Widget */}
        <div className="rounded-lg bg-surface-card border border-outline p-4 shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-md bg-primary/20 border border-primary/40 flex items-center justify-center text-highlight">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  school
                </span>
              </span>
              <div>
                <p className="font-label text-label-lg text-on-surface-card">Applied Machine Learning</p>
                <p className="font-body text-body-sm text-on-surface-muted">Module 6 • Neural Optimization</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md tabular-nums">
              78%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-background overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: '78%' }} />
          </div>
        </div>

        {/* Mini Student Dashboard & AI Assistant Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Mini Activity Chart */}
          <div className="rounded-lg bg-surface border border-outline p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">Weekly Velocity</span>
              <span className="font-label text-label-md text-secondary tabular-nums">14.5 hrs</span>
            </div>
            <div className="flex items-end justify-between gap-1.5 h-16 pt-1">
              <div className="flex-1 rounded-sm bg-primary/50" style={{ height: '45%' }} />
              <div className="flex-1 rounded-sm bg-primary/70" style={{ height: '68%' }} />
              <div className="flex-1 rounded-sm bg-secondary" style={{ height: '92%' }} />
              <div className="flex-1 rounded-sm bg-primary" style={{ height: '75%' }} />
              <div className="flex-1 rounded-sm bg-primary/80" style={{ height: '60%' }} />
              <div className="flex-1 rounded-sm bg-secondary/85" style={{ height: '84%' }} />
            </div>
            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">14-day study streak</span>
          </div>

          {/* Mini AI Assistant Preview */}
          <div className="rounded-lg bg-surface-card border border-primary/40 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-sm bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    auto_awesome
                  </span>
                </span>
                <span className="font-label text-label-md text-on-surface">EdvoAI</span>
              </div>
              <span className="font-label text-label-md text-secondary">Active</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              “Want a 3-question diagnostic on <span className="text-on-surface">Backpropagation</span>?”
            </p>
            <span className="self-start px-2 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-md">
              Ref: Lecture 06
            </span>
          </div>
        </div>
      </div>

      {/* Trust Footer */}
      <div className="relative z-10 pt-4 border-t border-outline-subtle flex flex-wrap items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
        <span>Trusted by 120,000+ learners &amp; 450+ cohorts</span>
        <span className="font-label text-label-md text-secondary">SOC2 • GDPR</span>
      </div>
    </aside>
  );
};
