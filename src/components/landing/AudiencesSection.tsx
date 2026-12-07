import React from 'react';

export const AudiencesSection: React.FC = () => {
  return (
    <section id="audiences" className="py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
        <div className="max-w-2xl flex flex-col gap-3">
          <span className="font-label text-label-md uppercase tracking-widest text-highlight">
            Built For Every Role
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-background text-balance">
            Tailored Workspaces for Students, Professionals, Instructors, and Institutions
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Students */}
          <article className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-secondary font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  school
                </span>
                For Students
              </span>
              <h3 className="font-headline text-headline-md text-on-surface-card">Stay Focused &amp; Ahead</h3>
              <p className="font-body text-body-md text-on-surface-muted">
                Unified deadlines, AI study guides, and visual skill mastery keep every course on track.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">Skill Mastery</span>
                <span className="font-label text-label-md text-secondary tabular-nums">86%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-background overflow-hidden">
                <div className="h-full bg-secondary rounded-full" style={{ width: '86%' }} />
              </div>
              <div className="flex items-center justify-between text-body-sm text-on-surface-muted">
                <span>3 Certificates Earned</span>
                <span className="text-highlight">Top 10%</span>
              </div>
            </div>
          </article>

          {/* Professionals */}
          <article className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-secondary font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  work
                </span>
                For Professionals
              </span>
              <h3 className="font-headline text-headline-md text-on-surface-card">Accelerate Your Career</h3>
              <p className="font-body text-body-md text-on-surface-muted">
                Executive AI cohorts, applied system labs, and verifiable industry credentials built for working teams.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">Career Track Readiness</span>
                <span className="font-label text-label-md text-secondary tabular-nums">Verified Portfolio</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-outline-subtle text-body-sm">
                <span className="text-on-surface-muted">Executive AI Strategy</span>
                <span className="text-on-surface tabular-nums">12 Modules</span>
              </div>
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-on-surface-muted">Enterprise MLOps Lab</span>
                <span className="text-highlight tabular-nums">Industry Cert</span>
              </div>
            </div>
          </article>

          {/* Instructors */}
          <article className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-highlight font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  co_present
                </span>
                For Instructors
              </span>
              <h3 className="font-headline text-headline-md text-on-surface-card">Teach at Scale</h3>
              <p className="font-body text-body-md text-on-surface-muted">
                Automate rubric grading, spot struggling learners early, and host interactive live cohorts.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">Cohort Health</span>
                <span className="font-label text-label-md text-highlight tabular-nums">
                  128 Learners
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-sm bg-background border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Avg Score</p>
                  <p className="font-headline text-headline-sm text-secondary tabular-nums">91.2%</p>
                </div>
                <div className="p-2.5 rounded-sm bg-background border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">AI Graded</p>
                  <p className="font-headline text-headline-sm text-on-surface tabular-nums">48 / 48</p>
                </div>
              </div>
            </div>
          </article>

          {/* Institutions */}
          <article className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-secondary font-label text-label-md uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  apartment
                </span>
                For Institutions
              </span>
              <h3 className="font-headline text-headline-md text-on-surface-card">Enterprise Governance</h3>
              <p className="font-body text-body-md text-on-surface-muted">
                Department-wide telemetry, SSO integration, and curriculum standards across campuses.
              </p>
            </div>
            <div className="bg-surface-elevated border border-outline-subtle rounded-md p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">Campus Rollout</span>
                <span className="font-label text-label-md text-success">SOC2 · SAML</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-outline-subtle text-body-sm">
                <span className="text-on-surface-muted">Engineering Dept</span>
                <span className="text-on-surface tabular-nums">1,420 seats</span>
              </div>
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-on-surface-muted">Data Science Lab</span>
                <span className="text-secondary tabular-nums">890 seats</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
