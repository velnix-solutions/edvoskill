import React, { useState } from 'react';
import { WEEKLY_ACTIVITY_BARS } from '../../data/edvoskillData';
import { AssignmentItem, CourseSummary, UserSession } from '../../types/edvoskill';

interface HeroSectionProps {
  session: UserSession | null;
  courses: CourseSummary[];
  enrolledCount: number;
  assignments: AssignmentItem[];
  onToggleAssignment: (id: string) => void;
  onSelectCourse: (course: CourseSummary) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenDashboard: () => void;
  onCopilotAction: (action: 'summarize' | 'quiz') => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  session,
  courses,
  enrolledCount,
  assignments,
  onToggleAssignment,
  onSelectCourse,
  onOpenAuth,
  onOpenDashboard,
  onCopilotAction,
}) => {
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const activeBar = hoveredDayIndex !== null ? WEEKLY_ACTIVITY_BARS[hoveredDayIndex] : null;

  return (
    <section id="home" className="relative py-16 lg:py-24 overflow-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 ambient-violet" aria-hidden="true" />
      <div className="pointer-events-none absolute top-24 right-0 w-96 h-96 ambient-cyan" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">
            AI-Powered Learning Platform
          </span>

          <h1 className="font-headline text-display-xl-mobile lg:text-display-xl text-on-background text-balance">
            Learn Beyond Limits. Build Your Future.
          </h1>

          <p className="font-body text-body-lg text-on-surface-muted text-pretty max-w-prose">
            One intelligent learning platform to discover courses, develop skills, connect with instructors, and
            experience personalized AI-powered learning.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/30 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">Start Learning</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>

            <a
              href="#gallery"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-surface-card text-on-surface-card border border-outline hover:bg-surface-elevated hover:border-highlight/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">Explore Courses</span>
            </a>
          </div>

          <div className="pt-4 border-t border-outline-subtle grid grid-cols-3 gap-4">
            <div>
              <p className="font-headline text-headline-sm text-on-background tabular-nums">120K+</p>
              <p className="font-body text-body-sm text-on-surface-muted">Active Learners</p>
            </div>
            <div>
              <p className="font-headline text-headline-sm text-secondary tabular-nums">94%</p>
              <p className="font-body text-body-sm text-on-surface-muted">Completion Lift</p>
            </div>
            <div>
              <p className="font-headline text-headline-sm text-highlight tabular-nums">450+</p>
              <p className="font-body text-body-sm text-on-surface-muted">Expert Cohorts</p>
            </div>
          </div>
        </div>

        {/* Right Realistic Student Dashboard Mockup */}
        <div className="lg:col-span-7">
          <div className="relative rounded-xl bg-surface border border-outline p-4 sm:p-6 shadow-2xl">
            {/* Window Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-outline-subtle">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-primary/20 border border-primary/40 flex items-center justify-center text-highlight">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    school
                  </span>
                </div>
                <div>
                  <p className="font-title text-title-md text-on-surface">
                    Welcome back, {session ? session.name : 'Maya Chen'}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {session ? session.track : 'Fall Semester • Computer Science Track'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 font-label text-label-md text-secondary tabular-nums"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    local_fire_department
                  </span>
                  <span>{session ? `${session.streakDays}-Day Streak` : '14-Day Streak'}</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-card border border-outline hover:border-primary text-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Open Dashboard</span>
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    open_in_new
                  </span>
                </button>
              </div>
            </div>

            {/* Dashboard Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Active Courses */}
              <div className="md:col-span-7 bg-surface-card border border-outline rounded-lg p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-label text-label-lg text-on-surface-card">Active Courses</h2>
                  <span className="font-label text-label-md text-highlight tabular-nums">
                    {enrolledCount} Enrolled
                  </span>
                </div>

                {courses.map((course) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="w-full text-left p-3 rounded-md bg-surface-elevated border border-outline-subtle hover:border-highlight/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 flex flex-col gap-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-lg text-on-surface">{course.title}</span>
                      <span className="font-label text-label-md text-secondary tabular-nums">
                        {course.progress}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-background overflow-hidden">
                      <div
                        className={`h-full rounded-full ${course.accent === 'primary' ? 'bg-primary' : 'bg-secondary'}`}
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">{course.moduleInfo}</p>
                  </button>
                ))}
              </div>

              {/* Learning Activity Chart */}
              <div className="md:col-span-5 bg-surface-card border border-outline rounded-lg p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-label text-label-lg text-on-surface-card">Weekly Activity</h2>
                  <span className="font-label text-label-md text-secondary tabular-nums">
                    {activeBar ? `${activeBar.fullDay}: ${activeBar.hours}h` : '14.5 hrs'}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 h-28 pt-2">
                  {WEEKLY_ACTIVITY_BARS.map((bar, idx) => (
                    <button
                      key={`${bar.fullDay}-${idx}`}
                      type="button"
                      aria-label={`${bar.fullDay}: ${bar.hours} hours studied`}
                      onMouseEnter={() => setHoveredDayIndex(idx)}
                      onMouseLeave={() => setHoveredDayIndex(null)}
                      onFocus={() => setHoveredDayIndex(idx)}
                      onBlur={() => setHoveredDayIndex(null)}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer focus-visible:outline-none group"
                    >
                      <div
                        className={`w-full rounded-sm transition-transform duration-150 group-hover:scale-y-105 origin-bottom ${bar.toneClass} ${
                          hoveredDayIndex === idx ? 'ring-1 ring-highlight' : ''
                        }`}
                        style={{ height: `${bar.heightPercent}%` }}
                      />
                      <span className="font-label text-label-md text-on-surface-muted group-hover:text-on-surface">
                        {bar.day}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="font-body text-body-sm text-on-surface-muted tabular-nums">+18% vs last week</p>
              </div>

              {/* Upcoming Assignments */}
              <div className="md:col-span-6 bg-surface-card border border-outline rounded-lg p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-label text-label-lg text-on-surface-card">Upcoming Assignments</h2>
                  <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                    schedule
                  </span>
                </div>

                {assignments.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleAssignment(item.id)}
                    className={`w-full text-left flex items-center justify-between gap-2 py-1.5 cursor-pointer rounded-sm hover:bg-surface-elevated/60 px-1 transition-colors duration-150 ${
                      index < assignments.length - 1 ? 'border-b border-outline-subtle' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[16px] shrink-0 ${
                          item.completed ? 'text-success' : 'text-on-surface-muted'
                        }`}
                        aria-hidden="true"
                      >
                        {item.completed ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`font-label text-label-lg truncate ${
                            item.completed ? 'line-through text-on-surface-muted' : 'text-on-surface'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-muted">{item.course}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full font-label text-label-md tabular-nums ${
                        item.completed
                          ? 'bg-success/15 text-success'
                          : item.dueUrgent
                          ? 'bg-primary/20 text-highlight'
                          : 'bg-surface-elevated text-on-surface-muted'
                      }`}
                    >
                      {item.completed ? 'Done' : item.dueLabel}
                    </span>
                  </button>
                ))}
              </div>

              {/* AI Learning Assistant Preview */}
              <div className="md:col-span-6 bg-surface-card border border-primary/40 rounded-lg p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      auto_awesome
                    </span>
                  </span>
                  <span className="font-label text-label-lg text-on-surface">EdvoAI Copilot</span>
                  <span className="ml-auto font-label text-label-md text-secondary">Online</span>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">
                  “Ready to review <span className="text-on-surface font-medium">L2 Regularization</span> before your
                  Backprop Lab 4 deadline?”
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCopilotAction('summarize')}
                    className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-outline hover:border-highlight text-highlight font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Summarize Lecture 6
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopilotAction('quiz')}
                    className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-outline hover:border-secondary text-secondary font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Practice Quiz
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
