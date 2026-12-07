import React from 'react';
import { AppRoute, DashboardNavId } from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';

interface DashboardSidebarProps {
  activeNav: DashboardNavId;
  collapsed: boolean;
  mobileOpen: boolean;
  userName: string;
  userRoleLabel: string;
  userInitials: string;
  isAuthenticated: boolean;
  unreadBadgeCount?: number;
  onSelectNav: (navId: DashboardNavId) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onOpenNotifications: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const MAIN_NAV_ITEMS: { id: DashboardNavId; label: string; icon: string; highlight?: boolean }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'courses', label: 'My Courses', icon: 'menu_book' },
  { id: 'discover', label: 'Discover Courses', icon: 'explore' },
  { id: 'assignments', label: 'Assignments', icon: 'assignment' },
  { id: 'quizzes', label: 'Quizzes & Assessments', icon: 'fact_check' },
  { id: 'progress', label: 'Learning Progress', icon: 'monitoring' },
  { id: 'live-classes', label: 'Live Classes', icon: 'videocam' },
  { id: 'certificates', label: 'Certificates', icon: 'workspace_premium' },
  { id: 'ai-assistant', label: 'AI Learning Assistant', icon: 'auto_awesome', highlight: true },
];

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  activeNav,
  collapsed,
  mobileOpen,
  userName,
  userRoleLabel,
  userInitials,
  isAuthenticated,
  unreadBadgeCount,
  onSelectNav,
  onToggleCollapse,
  onCloseMobile,
  onOpenNotifications,
  onOpenHelp,
  onOpenSettings,
  onNavigate,
  onSignOut,
}) => {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Student portal navigation"
        className={`fixed inset-y-0 left-0 z-50 lg:static min-h-screen bg-surface border-r border-outline flex flex-col justify-between transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col gap-5 p-4">
          {/* Brand Area */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-subtle">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg text-left cursor-pointer"
            >
              <AuthBrandLogo />
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="font-headline text-headline-sm text-on-surface leading-none whitespace-nowrap">
                    EdvoSkill
                  </span>
                  <span className="font-label text-label-md text-on-surface-muted mt-0.5 whitespace-nowrap">
                    Learning Platform
                  </span>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {collapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Main Navigation */}
          <nav aria-label="Main menu" className="flex flex-col gap-1">
            {MAIN_NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    onSelectNav(item.id);
                    onCloseMobile();
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors duration-150 text-left cursor-pointer ${
                    collapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : item.highlight
                      ? 'text-highlight hover:text-on-surface hover:bg-surface-card'
                      : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-card'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  {!collapsed && <span className="whitespace-nowrap truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Secondary Navigation */}
          <div className="pt-3 border-t border-outline-subtle flex flex-col gap-1">
            <button
              type="button"
              title="Notifications"
              aria-current={activeNav === 'notifications' ? 'page' : undefined}
              onClick={() => {
                onOpenNotifications();
                onCloseMobile();
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-md font-label text-label-md transition-colors duration-150 text-left cursor-pointer ${
                collapsed ? 'justify-center' : 'justify-between'
              } ${
                activeNav === 'notifications'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-card'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  notifications
                </span>
                {!collapsed && <span className="whitespace-nowrap">Notifications</span>}
              </span>
              {!collapsed && typeof unreadBadgeCount === 'number' && unreadBadgeCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums ${
                    activeNav === 'notifications'
                      ? 'bg-surface text-on-surface'
                      : 'bg-surface-elevated text-highlight'
                  }`}
                >
                  {unreadBadgeCount}
                </span>
              )}
            </button>

            <button
              type="button"
              title="Help & Support"
              onClick={() => {
                onOpenHelp();
                onCloseMobile();
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md transition-colors duration-150 text-left cursor-pointer ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                help
              </span>
              {!collapsed && <span className="whitespace-nowrap">Help &amp; Support</span>}
            </button>

            <button
              type="button"
              title="Settings"
              aria-current={activeNav === 'settings' ? 'page' : undefined}
              onClick={() => {
                onOpenSettings();
                onCloseMobile();
              }}
              className={`flex items-center gap-3 px-3 rounded-md font-label text-label-md transition-colors duration-150 text-left cursor-pointer ${
                collapsed ? 'justify-center' : ''
              } ${
                activeNav === 'settings'
                  ? 'py-2.5 bg-primary text-on-primary'
                  : 'py-2 text-on-surface-muted hover:text-on-surface hover:bg-surface-card'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                settings
              </span>
              {!collapsed && <span className="whitespace-nowrap">Settings</span>}
            </button>
          </div>
        </div>

        {/* Student Profile Area */}
        <div className="p-4 border-t border-outline-subtle flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-label text-label-lg flex items-center justify-center shrink-0">
              {userInitials}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className="font-label text-label-lg text-on-surface truncate">{userName}</p>
                <p className="font-body text-body-sm text-on-surface-muted truncate">{userRoleLabel}</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              title={isAuthenticated ? 'Sign Out' : 'Log In'}
              aria-label={isAuthenticated ? 'Sign Out' : 'Log In'}
              onClick={() => (isAuthenticated ? onSignOut() : onNavigate('/login'))}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isAuthenticated ? 'logout' : 'login'}
              </span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
