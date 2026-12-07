import React from 'react';
import { AppRoute } from '../../types/edvoskill';
import { AuthBrandLogo } from './AuthShowcasePanel';

interface LoginShowcasePanelProps {
  onNavigate: (route: AppRoute) => void;
}

export const LoginShowcasePanel: React.FC<LoginShowcasePanelProps> = ({ onNavigate }) => {
  return (
    <aside className="order-2 lg:order-1 lg:col-span-6 relative bg-background border-t lg:border-t-0 lg:border-r border-outline p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-blueprint opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 ambient-violet" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 ambient-cyan" aria-hidden="true" />

      {/* Brand & Headline */}
      <div className="relative z-10 flex flex-col gap-5">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-3 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg text-left cursor-pointer"
        >
          <AuthBrandLogo />
          <div className="flex flex-col">
            <span className="font-headline text-headline-sm text-on-background leading-none">EdvoSkill</span>
            <span className="font-label text-label-md text-on-surface-muted mt-0.5">
              AI Learning Management System
            </span>
          </div>
        </button>

        <div className="flex flex-col gap-3">
          <h2 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-background text-balance">
            Welcome Back to Smarter Learning.
          </h2>
          <p className="font-body text-body-md text-on-surface-muted text-pretty max-w-lg">
            Continue your learning journey, access your courses, connect with instructors, and make progress with
            EdvoSkill.
          </p>
        </div>
      </div>

      {/* Realistic Student Learning Dashboard Visual */}
      <div className="relative z-10 rounded-xl bg-surface border border-outline p-4 sm:p-5 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-outline-subtle">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-primary/20 border border-primary/40 flex items-center justify-center text-highlight">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                dashboard
              </span>
            </span>
            <div>
              <p className="font-label text-label-lg text-on-surface">Student Learning Workspace</p>
              <p className="font-body text-body-sm text-on-surface-muted">Fall Semester • Active</p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
            Synced
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Course Progress */}
          <div className="sm:col-span-7 rounded-lg bg-surface-card border border-outline-subtle p-3.5 flex flex-col gap-3">
            <span className="font-label text-label-md text-on-surface-muted uppercase tracking-wider">
              Course Progress
            </span>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-on-surface font-medium">Applied Machine Learning</span>
                <span className="text-secondary font-label text-label-md tabular-nums">78%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-background overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: '78%' }} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-on-surface font-medium">Distributed Cloud Systems</span>
                <span className="text-secondary font-label text-label-md tabular-nums">64%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-background overflow-hidden">
                <div className="h-full bg-secondary rounded-full" style={{ width: '64%' }} />
              </div>
            </div>
          </div>

          {/* Learning Activity */}
          <div className="sm:col-span-5 rounded-lg bg-surface-card border border-outline-subtle p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-muted">Activity</span>
              <span className="font-label text-label-md text-secondary tabular-nums">14.5h</span>
            </div>
            <div className="flex items-end justify-between gap-1.5 h-16">
              <div className="flex-1 rounded-sm bg-primary/50" style={{ height: '45%' }} />
              <div className="flex-1 rounded-sm bg-primary/70" style={{ height: '70%' }} />
              <div className="flex-1 rounded-sm bg-secondary" style={{ height: '92%' }} />
              <div className="flex-1 rounded-sm bg-primary" style={{ height: '75%' }} />
              <div className="flex-1 rounded-sm bg-primary/80" style={{ height: '60%' }} />
              <div className="flex-1 rounded-sm bg-secondary/85" style={{ height: '85%' }} />
            </div>
          </div>

          {/* Upcoming Assignments */}
          <div className="sm:col-span-6 rounded-lg bg-surface-card border border-outline-subtle p-3.5 flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface-muted uppercase tracking-wider">
              Upcoming
            </span>
            <div className="flex items-center justify-between text-body-sm">
              <span className="text-on-surface">Backprop Lab 4</span>
              <span className="font-label text-label-md text-highlight">Tomorrow</span>
            </div>
            <div className="flex items-center justify-between text-body-sm">
              <span className="text-on-surface-muted">Raft Consensus Quiz</span>
              <span className="font-label text-label-md text-on-surface-muted">Fri</span>
            </div>
          </div>

          {/* AI Learning Assistant */}
          <div className="sm:col-span-6 rounded-lg bg-surface-card border border-primary/40 p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-sm bg-primary text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
              <span className="font-label text-label-md text-on-surface">EdvoAI Assistant</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">“Ready to review Lecture 06 notes?”</p>
          </div>
        </div>
      </div>

      {/* Footer Attribution */}
      <div className="relative z-10 pt-4 border-t border-outline-subtle flex flex-wrap items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
        <span>© 2026 Velnix Solutions</span>
        <span className="font-label text-label-md text-secondary">Role-Based Access • TLS 1.3</span>
      </div>
    </aside>
  );
};
