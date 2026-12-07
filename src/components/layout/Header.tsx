import React, { useState } from 'react';
import { UserSession } from '../../types/edvoskill';

interface HeaderProps {
  session: UserSession | null;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenDashboard: () => void;
  onOpenCourses: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  onOpenAuth,
  onOpenDashboard,
  onOpenCourses,
  onSignOut,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Brand Zone */}
        <a
          href="#home"
          className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-1 py-1 whitespace-nowrap shrink-0"
        >
          <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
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
          <span className="font-headline text-headline-sm text-on-background tracking-tight whitespace-nowrap">
            EdvoSkill
          </span>
        </a>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          <a
            href="#home"
            className="font-label text-label-lg text-on-background hover:text-highlight transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Home
          </a>
          <button
            type="button"
            onClick={onOpenCourses}
            className="font-label text-label-lg text-on-surface-muted hover:text-on-background transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore Courses
          </button>
          <a
            href="#audiences"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-background transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Students
          </a>
          <a
            href="#audiences"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-background transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Professionals
          </a>
          <a
            href="#audiences"
            className="font-label text-label-lg text-on-surface-muted hover:text-on-background transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Instructors
          </a>
        </nav>

        {/* Auth Actions + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {session ? (
            <>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-primary font-label text-label-md text-on-surface whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                  dashboard
                </span>
                <span>{session.name}</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-surface-card text-on-surface-muted border border-outline hover:text-on-surface hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 font-label text-label-lg"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="font-label text-label-lg">Login</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-md shadow-primary/25 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="font-label text-label-lg">Sign Up</span>
              </button>
            </>
          )}

          <button
            id="mobile-menu-btn"
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card text-on-surface-card border border-outline hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-outline bg-surface px-4 py-4"
        >
          <div className="flex flex-col gap-2">
            <a
              href="#home"
              onClick={handleNavClick}
              className="px-3 py-2 rounded-lg font-label text-label-lg text-on-background bg-surface-card"
            >
              Home
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCourses();
              }}
              className="text-left px-3 py-2 rounded-lg font-label text-label-lg text-on-surface-muted hover:text-on-background hover:bg-surface-card cursor-pointer"
            >
              Explore Courses
            </button>
            <a
              href="#audiences"
              onClick={handleNavClick}
              className="px-3 py-2 rounded-lg font-label text-label-lg text-on-surface-muted hover:text-on-background hover:bg-surface-card"
            >
              Students
            </a>
            <a
              href="#audiences"
              onClick={handleNavClick}
              className="px-3 py-2 rounded-lg font-label text-label-lg text-on-surface-muted hover:text-on-background hover:bg-surface-card"
            >
              Professionals
            </a>
            <a
              href="#audiences"
              onClick={handleNavClick}
              className="px-3 py-2 rounded-lg font-label text-label-lg text-on-surface-muted hover:text-on-background hover:bg-surface-card"
            >
              Instructors
            </a>
            {!session && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="text-left px-3 py-2 rounded-lg font-label text-label-lg text-on-surface-muted hover:text-on-background hover:bg-surface-card cursor-pointer"
              >
                Login
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
