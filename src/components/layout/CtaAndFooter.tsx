import React from 'react';
import { GalleryTabId, LegalDocType } from '../../types/edvoskill';

interface CtaAndFooterProps {
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onSelectGalleryTab: (tab: GalleryTabId) => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export const CtaAndFooter: React.FC<CtaAndFooterProps> = ({
  onOpenAuth,
  onSelectGalleryTab,
  onOpenLegal,
}) => {
  const jumpToGalleryTab = (tab: GalleryTabId) => {
    onSelectGalleryTab(tab);
    const el = document.getElementById('gallery');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Final CTA */}
      <section id="cta" className="py-16 lg:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-xl cta-gradient border border-primary/40 p-8 sm:p-12 lg:p-16 text-center overflow-hidden">
            <div
              className="pointer-events-none absolute -bottom-20 right-0 w-80 h-80 ambient-cyan"
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-col items-center gap-6 max-w-2xl mx-auto">
              <h2 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-background text-balance">
                Your Learning Journey Starts Here.
              </h2>
              <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                Discover a smarter way to learn, grow your skills, and achieve your goals with EdvoSkill.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/30 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="font-label text-label-lg">Create Your Account</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-surface border-t border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-12 border-b border-outline-subtle">
            {/* Brand & Contact */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="inline-flex items-center gap-2.5">
                <svg className="w-7 h-7 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                  <rect width="32" height="32" rx="8" fill="#7047FF" />
                  <path d="M9 11.5L16 8L23 11.5L16 15L9 11.5Z" fill="#F1F4FF" />
                  <path
                    d="M9 16.5L16 20L23 16.5"
                    stroke="#19C6D2"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9 21L16 24.5L23 21"
                    stroke="#A78BFA"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="font-headline text-headline-sm text-on-surface">EdvoSkill</span>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted max-w-xs">
                AI-powered Learning Management System engineered by Velnix Solutions for modern learners and
                educators.
              </p>
              <div className="flex flex-col gap-1.5 text-body-sm text-on-surface-muted">
                <a
                  href="mailto:hello@edvoskill.com"
                  className="inline-flex items-center gap-2 hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                    mail
                  </span>
                  hello@edvoskill.com
                </a>
                <span>548 Market St, San Francisco, CA</span>
              </div>
            </div>

            {/* Product Links */}
            <div className="lg:col-span-2 flex flex-col gap-3">
              <h3 className="font-label text-label-lg text-on-surface">Product</h3>
              <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-muted">
                <li>
                  <a href="#ai-showcase" className="hover:text-on-surface transition-colors">
                    AI Assistant
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToGalleryTab('workspace')}
                    className="hover:text-on-surface transition-colors cursor-pointer text-left"
                  >
                    Course Builder
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToGalleryTab('analytics')}
                    className="hover:text-on-surface transition-colors cursor-pointer text-left"
                  >
                    Analytics
                  </button>
                </li>
                <li>
                  <a href="#features" className="hover:text-on-surface transition-colors">
                    Live Classrooms
                  </a>
                </li>
              </ul>
            </div>

            {/* Student Resources */}
            <div className="lg:col-span-2 flex flex-col gap-3">
              <h3 className="font-label text-label-lg text-on-surface">Students</h3>
              <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-muted">
                <li>
                  <a href="#features" className="hover:text-on-surface transition-colors">
                    Explore Courses
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-on-surface transition-colors">
                    Skill Paths
                  </a>
                </li>
                <li>
                  <a href="#audiences" className="hover:text-on-surface transition-colors">
                    Certifications
                  </a>
                </li>
                <li>
                  <a href="#ai-showcase" className="hover:text-on-surface transition-colors">
                    Study Copilot
                  </a>
                </li>
              </ul>
            </div>

            {/* Instructor Resources */}
            <div className="lg:col-span-2 flex flex-col gap-3">
              <h3 className="font-label text-label-lg text-on-surface">Instructors</h3>
              <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-muted">
                <li>
                  <a href="#audiences" className="hover:text-on-surface transition-colors">
                    Teach on EdvoSkill
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToGalleryTab('instructor')}
                    className="hover:text-on-surface transition-colors cursor-pointer text-left"
                  >
                    AI Grading
                  </button>
                </li>
                <li>
                  <a href="#audiences" className="hover:text-on-surface transition-colors">
                    Cohort Tools
                  </a>
                </li>
                <li>
                  <a href="#audiences" className="hover:text-on-surface transition-colors">
                    Institutions
                  </a>
                </li>
              </ul>
            </div>

            {/* Company */}
            <div className="lg:col-span-2 flex flex-col gap-3">
              <h3 className="font-label text-label-lg text-on-surface">Company</h3>
              <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-muted">
                <li>
                  <a href="#how-it-works" className="hover:text-on-surface transition-colors">
                    About Velnix
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="hover:text-on-surface transition-colors cursor-pointer text-left"
                  >
                    Careers
                  </button>
                </li>
                <li>
                  <a href="#audiences" className="hover:text-on-surface transition-colors">
                    Security
                  </a>
                </li>
                <li>
                  <a href="mailto:hello@edvoskill.com" className="hover:text-on-surface transition-colors">
                    Contact
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-body text-body-sm text-on-surface-muted">
            <p>© 2026 Velnix Solutions. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-on-surface transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-on-surface transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
