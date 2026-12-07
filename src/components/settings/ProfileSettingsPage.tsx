import React, { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_USER_DASHBOARD_STATE,
  RECOMMENDED_DASHBOARD_COURSES,
} from '../../data/dashboardData';
import { getPostLoginRoute } from '../../data/instructorDashboardData';
import { formatRoleLabel, getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  ACADEMIC_RECORD,
  INITIAL_ACCOUNT_PREFERENCES,
  INITIAL_ACTIVE_SESSIONS,
  INITIAL_CONNECTED_PROVIDERS,
  INITIAL_LEARNING_PREFERENCES,
  INITIAL_PRIVACY_SETTINGS,
  INITIAL_STUDENT_PROFILE,
  SETTINGS_CATEGORIES,
  buildPersonalDataExportJson,
  getDefaultNotificationPreferences,
  revokeActiveSession,
  toggleConnectedProvider,
  validatePasswordUpdate,
  validatePersonalProfileForm,
} from '../../data/settingsData';
import {
  AccountPreferencesState,
  ActiveDeviceSession,
  AppRoute,
  ConnectedProviderItem,
  DashboardNavId,
  LearningPreferencesState,
  LegalDocType,
  NotificationPreferenceState,
  PrivacySettingsState,
  SettingsPanelId,
  SettingsViewState,
  StudentProfileForm,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';

interface ProfileSettingsPageProps {
  session: UserSession | null;
  authToken: string | null;
  unreadNotificationsCount: number;
  onUpdateSessionProfile?: (updates: { name: string; email: string }) => void;
  onOpenCourseDetails: (courseId: string) => void;
  onOpenWorkspace: (courseId?: string) => void;
  onOpenAssessment: (quizId?: string) => void;
  onOpenAssignments: (assignmentId?: string) => void;
  onOpenLiveClassroom: (sessionId?: string) => void;
  onOpenLegal: (doc: LegalDocType) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const VIEW_STATE_OPTIONS: { id: SettingsViewState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Network Error' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface UiSwitchProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

const UiSwitch: React.FC<UiSwitchProps> = ({ checked, label, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors duration-150 cursor-pointer ${
      checked
        ? 'bg-primary justify-end'
        : 'bg-surface-elevated border border-outline justify-start'
    }`}
  >
    <span
      className={`w-5 h-5 rounded-full transition-colors duration-150 ${
        checked ? 'bg-on-primary' : 'bg-on-surface-muted'
      }`}
    />
  </button>
);

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({
  session,
  authToken,
  unreadNotificationsCount,
  onUpdateSessionProfile,
  onOpenCourseDetails,
  onOpenWorkspace,
  onOpenAssessment,
  onOpenAssignments,
  onOpenLiveClassroom,
  onOpenLegal,
  onNavigate,
  onSignOut,
}) => {
  const [viewState, setViewState] = useState<SettingsViewState>('default');
  const [activePanel, setActivePanel] = useState<SettingsPanelId>('personal');
  const [pendingPanel, setPendingPanel] = useState<SettingsPanelId | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [unsavedBannerOpen, setUnsavedBannerOpen] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  // Saved & draft state
  const initialBio =
    session?.role === 'professional'
      ? `${session.jobTitle || 'Industry practitioner'}${
          session.companyName ? ` at ${session.companyName}` : ''
        } focused on applied engineering, AI leadership, and verified career credentials.`
      : INITIAL_STUDENT_PROFILE.bio;

  const [savedProfile, setSavedProfile] = useState<StudentProfileForm>(() => ({
    ...INITIAL_STUDENT_PROFILE,
    fullName: session?.name || INITIAL_STUDENT_PROFILE.fullName,
    email: session?.email || INITIAL_STUDENT_PROFILE.email,
    bio: initialBio,
  }));
  const [draftProfile, setDraftProfile] = useState<StudentProfileForm>(() => ({
    ...INITIAL_STUDENT_PROFILE,
    fullName: session?.name || INITIAL_STUDENT_PROFILE.fullName,
    email: session?.email || INITIAL_STUDENT_PROFILE.email,
    bio: initialBio,
  }));
  const [profileFormError, setProfileFormError] = useState<string | null>(null);

  const [savedAccountPrefs, setSavedAccountPrefs] = useState<AccountPreferencesState>(
    INITIAL_ACCOUNT_PREFERENCES
  );
  const [draftAccountPrefs, setDraftAccountPrefs] = useState<AccountPreferencesState>(
    INITIAL_ACCOUNT_PREFERENCES
  );

  const [savedLearningPrefs, setSavedLearningPrefs] = useState<LearningPreferencesState>(
    INITIAL_LEARNING_PREFERENCES
  );
  const [draftLearningPrefs, setDraftLearningPrefs] = useState<LearningPreferencesState>(
    INITIAL_LEARNING_PREFERENCES
  );

  const [savedNotifPrefs, setSavedNotifPrefs] = useState<NotificationPreferenceState>(() =>
    getDefaultNotificationPreferences()
  );
  const [draftNotifPrefs, setDraftNotifPrefs] = useState<NotificationPreferenceState>(() =>
    getDefaultNotificationPreferences()
  );

  const [privacySettings, setPrivacySettings] = useState<PrivacySettingsState>(
    INITIAL_PRIVACY_SETTINGS
  );

  // Security & connected accounts state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [activeSessions, setActiveSessions] =
    useState<ActiveDeviceSession[]>(INITIAL_ACTIVE_SESSIONS);
  const [connectedProviders, setConnectedProviders] = useState<ConnectedProviderItem[]>(
    INITIAL_CONNECTED_PROVIDERS
  );

  // Portal shell state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(unreadNotificationsCount);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [dashboardSnapshot, setDashboardSnapshot] = useState<UserDashboardState>(
    DEFAULT_USER_DASHBOARD_STATE
  );

  const fullNameInputRef = useRef<HTMLInputElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUnreadCount(unreadNotificationsCount);
  }, [unreadNotificationsCount]);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch('/api/dashboard', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { dashboard?: UserDashboardState } | null) => {
        if (!cancelled && data?.dashboard) {
          setDashboardSnapshot({
            ...DEFAULT_USER_DASHBOARD_STATE,
            ...data.dashboard,
          });
        }
      })
      .catch(() => {
        // Keep local snapshot offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const showFeedback = (message: string) => {
    setFeedbackBanner(message);
    setAnnouncerMsg(message);
  };

  const userInitials = getInitials(savedProfile.fullName);
  const roleLabel = formatRoleLabel(session?.role);

  const handleNavSelect = (navId: DashboardNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'settings') return;
    if (navId === 'dashboard') onNavigate(getPostLoginRoute(session));
    else if (navId === 'courses') onOpenWorkspace('full-stack-web');
    else if (navId === 'discover') onNavigate('/courses');
    else if (navId === 'assignments') onOpenAssignments('asg-204-srs');
    else if (navId === 'quizzes') onOpenAssessment('database-fundamentals-quiz-01');
    else if (navId === 'progress') onNavigate('/progress');
    else if (navId === 'live-classes') onOpenLiveClassroom('db-normalization-workshop');
    else if (navId === 'certificates') onNavigate('/certificates');
    else if (navId === 'ai-assistant') onNavigate('/ai-assistant');
    else if (navId === 'notifications') onNavigate('/notifications');
  };

  const handleSwitchPanel = (panelId: SettingsPanelId) => {
    if (panelId === activePanel) return;
    if (isDirty) {
      setPendingPanel(panelId);
      setUnsavedBannerOpen(true);
      return;
    }
    setActivePanel(panelId);
    setProfileFormError(null);
    setPasswordError(null);
  };

  const handleEditProfileShortcut = () => {
    if (activePanel !== 'personal' && isDirty) {
      setPendingPanel('personal');
      setUnsavedBannerOpen(true);
      return;
    }
    setActivePanel('personal');
    window.setTimeout(() => {
      fullNameInputRef.current?.focus();
    }, 0);
  };

  const handleDiscardUnsaved = () => {
    setDraftProfile(savedProfile);
    setDraftAccountPrefs(savedAccountPrefs);
    setDraftLearningPrefs(savedLearningPrefs);
    setDraftNotifPrefs(savedNotifPrefs);
    setProfileFormError(null);
    setIsDirty(false);
    setUnsavedBannerOpen(false);
    if (pendingPanel) {
      setActivePanel(pendingPanel);
      setPendingPanel(null);
    }
    setAnnouncerMsg('Unsaved changes discarded.');
  };

  const commitDirtySection = (): boolean => {
    if (activePanel === 'personal') {
      const check = validatePersonalProfileForm(draftProfile);
      if (!check.valid) {
        setProfileFormError(check.error || 'Please enter a valid full name and email address.');
        return false;
      }
      setProfileFormError(null);
      setSavedProfile(draftProfile);
      onUpdateSessionProfile?.({
        name: draftProfile.fullName.trim(),
        email: draftProfile.email.trim(),
      });
    } else if (activePanel === 'account') {
      setSavedAccountPrefs(draftAccountPrefs);
    } else if (activePanel === 'learning') {
      setSavedLearningPrefs(draftLearningPrefs);
    } else if (activePanel === 'notifications') {
      setSavedNotifPrefs(draftNotifPrefs);
    }
    return true;
  };

  const handleSaveUnsaved = () => {
    if (!commitDirtySection()) {
      setUnsavedBannerOpen(false);
      setPendingPanel(null);
      return;
    }
    setIsDirty(false);
    setUnsavedBannerOpen(false);
    showFeedback('Changes saved.');
    if (pendingPanel) {
      setActivePanel(pendingPanel);
      setPendingPanel(null);
    }
  };

  const handlePersonalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePersonalProfileForm(draftProfile);
    if (!check.valid) {
      setProfileFormError(check.error || 'Please enter a valid full name and email address.');
      return;
    }
    setProfileFormError(null);
    setSavedProfile(draftProfile);
    onUpdateSessionProfile?.({
      name: draftProfile.fullName.trim(),
      email: draftProfile.email.trim(),
    });
    setIsDirty(false);
    setUnsavedBannerOpen(false);
    showFeedback('Personal information saved.');
  };

  const handlePersonalCancel = () => {
    setDraftProfile(savedProfile);
    setProfileFormError(null);
    setIsDirty(false);
    setUnsavedBannerOpen(false);
    setAnnouncerMsg('Personal information edits cancelled.');
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validatePasswordUpdate({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!result.valid) {
      setPasswordError(
        result.error ||
          'Please ensure your new password is at least 8 characters and matches confirmation.'
      );
      return;
    }
    setPasswordError(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showFeedback('Password updated.');
  };

  const handleDownloadData = () => {
    const json = buildPersonalDataExportJson({
      profile: savedProfile,
      academic: ACADEMIC_RECORD,
      account: savedAccountPrefs,
      learning: savedLearningPrefs,
      notifications: savedNotifPrefs,
      privacy: privacySettings,
    });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'edvoskill-personal-data.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showFeedback('Personal data export downloaded (edvoskill-personal-data.json).');
  };

  const otherSessionsCount = activeSessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col lg:flex-row overflow-x-hidden">
      <DashboardSidebar
        activeNav="settings"
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        userName={savedProfile.fullName}
        userInitials={userInitials}
        userRoleLabel={roleLabel}
        isAuthenticated={Boolean(session)}
        unreadBadgeCount={unreadCount}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectNav={handleNavSelect}
        onOpenNotifications={() => onNavigate('/notifications')}
        onOpenHelp={() => setSupportModalOpen(true)}
        onOpenSettings={() => setMobileSidebarOpen(false)}
        onNavigate={onNavigate}
        onSignOut={() => {
          onSignOut();
          onNavigate('/login');
        }}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          pageTitle="Profile & Settings"
          breadcrumbLabel="Settings"
          parentCrumb={{ label: getPortalBreadcrumbLabel(session?.role), onClick: () => onNavigate('/dashboard') }}
          userName={savedProfile.fullName}
          userEmail={savedProfile.email}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={dashboardSnapshot.courses}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((o) => !o)}
          onMarkAllRead={() => {
            setUnreadCount(0);
            setAnnouncerMsg('All notifications marked as read.');
          }}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => setAiModalOpen(true)}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          onSelectCourse={(courseId) => onOpenCourseDetails(courseId)}
          onSelectRecommended={(rec) => onOpenCourseDetails(rec.id)}
          onNavigate={onNavigate}
          onSignOut={() => {
            onSignOut();
            onNavigate('/login');
          }}
        />

        <main
          id="settings-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px] w-full mx-auto"
        >
          <div id="settings-announcer" aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* View State Switcher */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">
              Settings View State:
            </span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview settings states">
              {VIEW_STATE_OPTIONS.map((opt) => {
                const active = viewState === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(opt.id)}
                    className={`px-2.5 py-1 rounded-md font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {viewState === 'loading' && (
            <section
              id="settings-loading-view"
              className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
              aria-label="Loading settings"
            >
              <div className="h-28 rounded-lg bg-surface-card border border-outline" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-3 h-72 rounded-lg bg-surface-card border border-outline" />
                <div className="lg:col-span-9 h-96 rounded-lg bg-surface-card border border-outline" />
              </div>
            </section>
          )}

          {viewState === 'error' && (
            <section
              id="settings-error-view"
              className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4"
            >
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Account Settings
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve your profile and preferences from the server. Please retry.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </section>
          )}

          {viewState === 'default' && (
            <div id="settings-main-content" className="flex flex-col gap-7">
              {/* Page Intro & Compact Profile Overview */}
              <section className="flex flex-col gap-5">
                <div>
                  <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Profile &amp; Settings
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted mt-1">
                    Manage your personal information, account preferences, and learning experience.
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-headline text-headline-sm flex items-center justify-center shrink-0">
                      {draftProfile.avatarUploaded ? (
                        userInitials
                      ) : (
                        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                          person
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 id="overview-name" className="font-headline text-headline-sm text-on-surface">
                          {savedProfile.fullName}
                        </h3>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-success/15 border border-success/40 text-success font-label text-label-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                          Active
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-surface border border-outline text-on-surface-muted font-label text-label-sm">
                          {roleLabel}
                        </span>
                      </div>
                      <p id="overview-email" className="font-body text-body-sm text-on-surface-muted truncate tabular-nums">
                        {savedProfile.email} • ID: {ACADEMIC_RECORD.studentId}
                      </p>
                    </div>
                  </div>
                  <button
                    id="edit-profile-shortcut"
                    type="button"
                    onClick={handleEditProfileShortcut}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      edit
                    </span>
                    <span>Edit Profile</span>
                  </button>
                </div>
              </section>

              {/* Unsaved Changes Warning Banner */}
              {unsavedBannerOpen && (
                <div
                  id="unsaved-banner"
                  className="rounded-lg bg-surface-card border border-warning/60 p-4 flex flex-wrap items-center justify-between gap-3"
                  role="alert"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-warning shrink-0" aria-hidden="true">
                      warning
                    </span>
                    <p className="font-body text-body-sm text-on-surface">
                      You have unsaved changes in this section. Save or discard them before switching.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id="discard-unsaved-btn"
                      type="button"
                      onClick={handleDiscardUnsaved}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Discard
                    </button>
                    <button
                      id="save-unsaved-btn"
                      type="button"
                      onClick={handleSaveUnsaved}
                      className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              )}

              {/* Save Confirmation Banner */}
              {feedbackBanner && (
                <div
                  id="save-feedback-banner"
                  className="rounded-lg bg-surface-card border border-success/50 p-4 flex items-center justify-between gap-3"
                  role="status"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-success shrink-0" aria-hidden="true">
                      check_circle
                    </span>
                    <p id="save-feedback-text" className="font-body text-body-sm text-on-surface">
                      {feedbackBanner}
                    </p>
                  </div>
                  <button
                    id="close-feedback-banner"
                    type="button"
                    aria-label="Dismiss confirmation"
                    onClick={() => setFeedbackBanner(null)}
                    className="text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              )}

              {/* Two-Column Settings Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Secondary Settings Navigation */}
                <nav
                  aria-label="Settings categories"
                  className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 rounded-lg bg-surface-card border border-outline p-3"
                >
                  {SETTINGS_CATEGORIES.map((category) => {
                    const active = activePanel === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        data-panel={category.id}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => handleSwitchPanel(category.id)}
                        className={`shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-md font-label text-label-md text-left whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface-muted hover:text-on-surface hover:bg-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                          {category.icon}
                        </span>
                        <span>{category.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* Right Settings Workspace */}
                <div className="lg:col-span-9 flex flex-col gap-6">
                  {/* 1. Personal Information */}
                  {activePanel === 'personal' && (
                    <section
                      id="panel-personal"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Personal Information
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Update your photo and personal details. Email updates require verification.
                        </p>
                      </div>

                      {/* Profile Picture */}
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-headline text-headline-sm flex items-center justify-center shrink-0">
                          {draftProfile.avatarUploaded ? (
                            getInitials(draftProfile.fullName)
                          ) : (
                            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                              person
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={avatarFileInputRef}
                              type="file"
                              accept="image/png,image/jpeg"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setDraftProfile((prev) => ({ ...prev, avatarUploaded: true }));
                                  setSavedProfile((prev) => ({ ...prev, avatarUploaded: true }));
                                  showFeedback(`Profile picture "${file.name}" selected and saved.`);
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setDraftProfile((prev) => ({ ...prev, avatarUploaded: true }));
                                avatarFileInputRef.current?.click();
                              }}
                              className="px-3.5 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Upload Picture
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDraftProfile((prev) => ({ ...prev, avatarUploaded: false }));
                                setSavedProfile((prev) => ({ ...prev, avatarUploaded: false }));
                                showFeedback('Profile picture removed.');
                              }}
                              className="px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            Supported formats: JPG or PNG, maximum size 2 MB.
                          </p>
                        </div>
                      </div>

                      <form
                        id="personal-form"
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                        noValidate
                        onSubmit={handlePersonalSubmit}
                      >
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="pf-name" className="font-label text-label-md text-on-surface">
                            Full Name
                          </label>
                          <input
                            ref={fullNameInputRef}
                            id="pf-name"
                            type="text"
                            required
                            value={draftProfile.fullName}
                            onChange={(e) => {
                              setDraftProfile((prev) => ({ ...prev, fullName: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="pf-email" className="font-label text-label-md text-on-surface">
                            Email Address
                          </label>
                          <input
                            id="pf-email"
                            type="email"
                            required
                            value={draftProfile.email}
                            onChange={(e) => {
                              setDraftProfile((prev) => ({ ...prev, email: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="pf-phone" className="font-label text-label-md text-on-surface">
                            Phone Number
                          </label>
                          <input
                            id="pf-phone"
                            type="tel"
                            value={draftProfile.phone}
                            onChange={(e) => {
                              setDraftProfile((prev) => ({ ...prev, phone: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="pf-country" className="font-label text-label-md text-on-surface">
                            Country
                          </label>
                          <input
                            id="pf-country"
                            type="text"
                            value={draftProfile.country}
                            onChange={(e) => {
                              setDraftProfile((prev) => ({ ...prev, country: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                          <label htmlFor="pf-city" className="font-label text-label-md text-on-surface">
                            City
                          </label>
                          <input
                            id="pf-city"
                            type="text"
                            value={draftProfile.city}
                            onChange={(e) => {
                              setDraftProfile((prev) => ({ ...prev, city: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                          <label htmlFor="pf-bio" className="font-label text-label-md text-on-surface">
                            Bio / About Me
                          </label>
                          <textarea
                            id="pf-bio"
                            rows={3}
                            value={draftProfile.bio}
                            onChange={(e) => {
                              setDraftProfile((prev) => ({ ...prev, bio: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        {profileFormError && (
                          <p
                            id="personal-form-error"
                            role="alert"
                            className="sm:col-span-2 font-label text-label-md text-error"
                          >
                            {profileFormError}
                          </p>
                        )}
                        <div className="sm:col-span-2 flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-outline-subtle">
                          <button
                            type="button"
                            onClick={handlePersonalCancel}
                            className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </form>
                    </section>
                  )}

                  {/* 2. Academic Information */}
                  {activePanel === 'academic' && (
                    <section
                      id="panel-academic"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Academic Information
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Enrollment details managed by your institution.
                        </p>
                      </div>

                      <div className="rounded-md bg-surface border border-outline-subtle p-4 flex items-start gap-3">
                        <span
                          className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          info
                        </span>
                        <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                          These academic records are institution-managed and read-only. Contact your
                          academic registrar if a correction is needed.
                        </p>
                      </div>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <dt className="font-label text-label-sm text-on-surface-muted uppercase">
                            Institution
                          </dt>
                          <dd className="font-label text-label-lg text-on-surface mt-1">
                            {session?.institutionName || ACADEMIC_RECORD.institution}
                          </dd>
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <dt className="font-label text-label-sm text-on-surface-muted uppercase">
                            Student ID
                          </dt>
                          <dd className="font-label text-label-lg text-on-surface mt-1 tabular-nums">
                            {ACADEMIC_RECORD.studentId}
                          </dd>
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <dt className="font-label text-label-sm text-on-surface-muted uppercase">
                            Department
                          </dt>
                          <dd className="font-label text-label-lg text-on-surface mt-1">
                            {ACADEMIC_RECORD.department}
                          </dd>
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <dt className="font-label text-label-sm text-on-surface-muted uppercase">
                            Program
                          </dt>
                          <dd className="font-label text-label-lg text-on-surface mt-1">
                            {ACADEMIC_RECORD.program}
                          </dd>
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <dt className="font-label text-label-sm text-on-surface-muted uppercase">
                            Current Academic Level
                          </dt>
                          <dd className="font-label text-label-lg text-on-surface mt-1">
                            {ACADEMIC_RECORD.level}
                          </dd>
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <dt className="font-label text-label-sm text-on-surface-muted uppercase">
                            Enrollment Date
                          </dt>
                          <dd className="font-label text-label-lg text-on-surface mt-1 tabular-nums">
                            {ACADEMIC_RECORD.enrollmentDate}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  )}

                  {/* 3. Account Preferences */}
                  {activePanel === 'account' && (
                    <section
                      id="panel-account"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Account Preferences
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Configure language, regional formatting, and display theme.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="acc-lang" className="font-label text-label-md text-on-surface">
                            Interface Language
                          </label>
                          <select
                            id="acc-lang"
                            value={draftAccountPrefs.language}
                            onChange={(e) => {
                              setDraftAccountPrefs((prev) => ({ ...prev, language: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                          >
                            <option>English (US)</option>
                            <option>English (UK)</option>
                            <option>Spanish</option>
                            <option>French</option>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="acc-tz" className="font-label text-label-md text-on-surface">
                            Time Zone
                          </label>
                          <select
                            id="acc-tz"
                            value={draftAccountPrefs.timezone}
                            onChange={(e) => {
                              setDraftAccountPrefs((prev) => ({ ...prev, timezone: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                          >
                            <option>America/Los_Angeles (PST)</option>
                            <option>America/New_York (EST)</option>
                            <option>Europe/London (GMT)</option>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="acc-datefmt" className="font-label text-label-md text-on-surface">
                            Date Format
                          </label>
                          <select
                            id="acc-datefmt"
                            value={draftAccountPrefs.dateFormat}
                            onChange={(e) => {
                              setDraftAccountPrefs((prev) => ({
                                ...prev,
                                dateFormat: e.target.value,
                              }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                          >
                            <option>MMM DD, YYYY (Dec 06, 2026)</option>
                            <option>DD/MM/YYYY (06/12/2026)</option>
                            <option>YYYY-MM-DD (2026-12-06)</option>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="acc-timefmt" className="font-label text-label-md text-on-surface">
                            Time Format
                          </label>
                          <select
                            id="acc-timefmt"
                            value={draftAccountPrefs.timeFormat}
                            onChange={(e) => {
                              setDraftAccountPrefs((prev) => ({
                                ...prev,
                                timeFormat: e.target.value,
                              }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                          >
                            <option>12-hour (2:30 PM)</option>
                            <option>24-hour (14:30)</option>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                          <label htmlFor="acc-theme" className="font-label text-label-md text-on-surface">
                            Theme Preference
                          </label>
                          <select
                            id="acc-theme"
                            value={draftAccountPrefs.theme}
                            onChange={(e) => {
                              setDraftAccountPrefs((prev) => ({ ...prev, theme: e.target.value }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                          >
                            <option>Dark (Default EdvoSkill Experience)</option>
                            <option>Light</option>
                            <option>System Default</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-3 border-t border-outline-subtle">
                        <button
                          type="button"
                          onClick={() => {
                            setSavedAccountPrefs(draftAccountPrefs);
                            setIsDirty(false);
                            setUnsavedBannerOpen(false);
                            showFeedback('Account preferences saved.');
                          }}
                          className="px-5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    </section>
                  )}

                  {/* 4. Learning Preferences */}
                  {activePanel === 'learning' && (
                    <section
                      id="panel-learning"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Learning Preferences
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Personalize your study goals and content recommendations without restricting
                          course access.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="lrn-hours" className="font-label text-label-md text-on-surface">
                            Weekly Learning Hours
                          </label>
                          <input
                            id="lrn-hours"
                            type="number"
                            min={1}
                            max={60}
                            value={draftLearningPrefs.weeklyHours}
                            onChange={(e) => {
                              setDraftLearningPrefs((prev) => ({
                                ...prev,
                                weeklyHours: Number(e.target.value) || 1,
                              }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="lrn-courses" className="font-label text-label-md text-on-surface">
                            Courses to Complete
                          </label>
                          <input
                            id="lrn-courses"
                            type="number"
                            min={1}
                            max={20}
                            value={draftLearningPrefs.coursesToComplete}
                            onChange={(e) => {
                              setDraftLearningPrefs((prev) => ({
                                ...prev,
                                coursesToComplete: Number(e.target.value) || 1,
                              }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="lrn-freq" className="font-label text-label-md text-on-surface">
                            Study Frequency
                          </label>
                          <select
                            id="lrn-freq"
                            value={draftLearningPrefs.studyFrequency}
                            onChange={(e) => {
                              setDraftLearningPrefs((prev) => ({
                                ...prev,
                                studyFrequency: e.target.value,
                              }));
                              setIsDirty(true);
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                          >
                            <option>5 days / week</option>
                            <option>3 days / week</option>
                            <option>Daily</option>
                          </select>
                        </div>
                      </div>

                      <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Enable video captions by default
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Automatically display closed captions in the Learning Workspace
                            </p>
                          </div>
                          <UiSwitch
                            checked={draftLearningPrefs.captionsByDefault}
                            label="Enable video captions by default"
                            onToggle={() => {
                              setDraftLearningPrefs((prev) => ({
                                ...prev,
                                captionsByDefault: !prev.captionsByDefault,
                              }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Personalized learning recommendations
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Use enrolled course topics to suggest relevant practice materials
                            </p>
                          </div>
                          <UiSwitch
                            checked={draftLearningPrefs.personalizedRecommendations}
                            label="Personalized learning recommendations"
                            onToggle={() => {
                              setDraftLearningPrefs((prev) => ({
                                ...prev,
                                personalizedRecommendations: !prev.personalizedRecommendations,
                              }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-3 border-t border-outline-subtle">
                        <button
                          type="button"
                          onClick={() => {
                            setSavedLearningPrefs(draftLearningPrefs);
                            setIsDirty(false);
                            setUnsavedBannerOpen(false);
                            showFeedback('Learning preferences saved.');
                          }}
                          className="px-5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    </section>
                  )}

                  {/* 5. Notification Preferences */}
                  {activePanel === 'notifications' && (
                    <section
                      id="panel-notifications"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Notification Preferences
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Consistent with your Notifications Center settings.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-md bg-surface border border-outline-subtle p-3.5 flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-on-surface">In-App</span>
                          <UiSwitch
                            checked={draftNotifPrefs.inApp}
                            label="In-app notifications"
                            onToggle={() => {
                              setDraftNotifPrefs((p) => ({ ...p, inApp: !p.inApp }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-3.5 flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-on-surface">Email</span>
                          <UiSwitch
                            checked={draftNotifPrefs.email}
                            label="Email notifications"
                            onToggle={() => {
                              setDraftNotifPrefs((p) => ({ ...p, email: !p.email }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-3.5 flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-on-surface">Push</span>
                          <UiSwitch
                            checked={draftNotifPrefs.push}
                            label="Push notifications"
                            onToggle={() => {
                              setDraftNotifPrefs((p) => ({ ...p, push: !p.push }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                      </div>

                      <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Course Announcements
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Instructor updates and new course materials
                            </p>
                          </div>
                          <UiSwitch
                            checked={draftNotifPrefs.courseAnnouncements}
                            label="Course Announcements"
                            onToggle={() => {
                              setDraftNotifPrefs((p) => ({
                                ...p,
                                courseAnnouncements: !p.courseAnnouncements,
                              }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Assignment Reminders
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Due dates and graded feedback alerts
                            </p>
                          </div>
                          <UiSwitch
                            checked={draftNotifPrefs.assignmentReminders}
                            label="Assignment Reminders"
                            onToggle={() => {
                              setDraftNotifPrefs((p) => ({
                                ...p,
                                assignmentReminders: !p.assignmentReminders,
                              }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Certificate Updates
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Issued certificates and eligibility milestones
                            </p>
                          </div>
                          <UiSwitch
                            checked={draftNotifPrefs.certificates}
                            label="Certificate Updates"
                            onToggle={() => {
                              setDraftNotifPrefs((p) => ({
                                ...p,
                                certificates: !p.certificates,
                              }));
                              setIsDirty(true);
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-3 pt-3 border-t border-outline-subtle">
                        <button
                          type="button"
                          onClick={() => {
                            const defaults = getDefaultNotificationPreferences();
                            setDraftNotifPrefs(defaults);
                            setSavedNotifPrefs(defaults);
                            setIsDirty(false);
                            setUnsavedBannerOpen(false);
                            showFeedback('Notification preferences reset to defaults.');
                          }}
                          className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Reset to Default
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSavedNotifPrefs(draftNotifPrefs);
                            setIsDirty(false);
                            setUnsavedBannerOpen(false);
                            showFeedback('Notification preferences saved.');
                          }}
                          className="px-5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Save Preferences
                        </button>
                      </div>
                    </section>
                  )}

                  {/* 6. Privacy & Data */}
                  {activePanel === 'privacy' && (
                    <section
                      id="panel-privacy"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Privacy &amp; Data
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Control how your profile and learning activity are used.
                        </p>
                      </div>

                      <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Profile Visibility
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Allow classmates in enrolled courses to see your display name
                            </p>
                          </div>
                          <UiSwitch
                            checked={privacySettings.profileVisibility}
                            label="Profile Visibility"
                            onToggle={() => {
                              setPrivacySettings((p) => ({
                                ...p,
                                profileVisibility: !p.profileVisibility,
                              }));
                              showFeedback('Profile visibility setting updated.');
                            }}
                          />
                        </div>
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              AI Personalization Preferences
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Allow AI Assistant to tailor explanations to your current module.
                              Disabling this does not delete historical data.
                            </p>
                          </div>
                          <UiSwitch
                            checked={privacySettings.aiPersonalization}
                            label="AI Personalization Preferences"
                            onToggle={() => {
                              setPrivacySettings((p) => ({
                                ...p,
                                aiPersonalization: !p.aiPersonalization,
                              }));
                              showFeedback('AI personalization preference updated.');
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                        <button
                          type="button"
                          onClick={handleDownloadData}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            download
                          </span>
                          <span>Download My Data</span>
                        </button>
                        <div className="flex items-center gap-4 font-label text-label-md text-on-surface-muted">
                          <button
                            type="button"
                            onClick={() => onOpenLegal('privacy')}
                            className="hover:text-on-surface cursor-pointer"
                          >
                            Privacy Policy
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenLegal('terms')}
                            className="hover:text-on-surface cursor-pointer"
                          >
                            Terms of Service
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 7. Security & Account Protection */}
                  {activePanel === 'security' && (
                    <section
                      id="panel-security"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Security &amp; Account Protection
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          Manage your password, two-factor authentication, and active sessions.
                        </p>
                      </div>

                      {/* Change Password */}
                      <form
                        id="password-form"
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                        noValidate
                        onSubmit={handlePasswordSubmit}
                      >
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                          <label
                            htmlFor="sec-current-pw"
                            className="font-label text-label-md text-on-surface"
                          >
                            Current Password
                          </label>
                          <input
                            id="sec-current-pw"
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Enter current password"
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="sec-new-pw"
                            className="font-label text-label-md text-on-surface"
                          >
                            New Password
                          </label>
                          <input
                            id="sec-new-pw"
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="sec-confirm-pw"
                            className="font-label text-label-md text-on-surface"
                          >
                            Confirm New Password
                          </label>
                          <input
                            id="sec-confirm-pw"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter new password"
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        {passwordError && (
                          <p role="alert" className="sm:col-span-2 font-label text-label-md text-error">
                            {passwordError}
                          </p>
                        )}
                        <div className="sm:col-span-2 flex justify-end">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Update Password
                          </button>
                        </div>
                      </form>

                      {/* 2FA & Active Sessions */}
                      <div className="rounded-lg bg-surface border border-outline-subtle p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-label text-label-md text-on-surface">
                            Two-Factor Authentication (2FA)
                          </p>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            Require a verification code from your authenticator app at sign-in
                          </p>
                        </div>
                        <UiSwitch
                          checked={twoFactorEnabled}
                          label="Two-Factor Authentication"
                          onToggle={() => {
                            setTwoFactorEnabled((prev) => {
                              const next = !prev;
                              showFeedback(
                                next
                                  ? 'Two-factor authentication enabled.'
                                  : 'Two-factor authentication disabled.'
                              );
                              return next;
                            });
                          }}
                        />
                      </div>

                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-label text-label-lg text-on-surface">
                            Active Sessions
                          </h4>
                          <button
                            type="button"
                            disabled={otherSessionsCount === 0}
                            onClick={() => {
                              setActiveSessions((prev) => revokeActiveSession(prev));
                              showFeedback('Signed out of other active sessions.');
                            }}
                            className="font-label text-label-md text-error hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Sign Out of Other Sessions
                          </button>
                        </div>
                        <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                          {activeSessions.map((item) => (
                            <div
                              key={item.id}
                              className="p-4 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`material-symbols-outlined text-[20px] shrink-0 ${
                                    item.isCurrent ? 'text-secondary' : 'text-on-surface-muted'
                                  }`}
                                  aria-hidden="true"
                                >
                                  {item.icon}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-label text-label-md text-on-surface truncate">
                                    {item.deviceName}
                                  </p>
                                  <p className="font-body text-body-sm text-on-surface-muted">
                                    {item.location} • {item.statusLabel}
                                  </p>
                                </div>
                              </div>
                              {item.isCurrent ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-success/15 border border-success/40 text-success font-label text-label-sm shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                                  Current
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveSessions((prev) => revokeActiveSession(prev, item.id));
                                    showFeedback(`${item.deviceName} session revoked.`);
                                  }}
                                  className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-error font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 8. Connected Accounts */}
                  {activePanel === 'connected' && (
                    <section
                      id="panel-connected"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5"
                    >
                      <div className="pb-4 border-b border-outline-subtle">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Connected Accounts
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          External sign-in providers supported by your institution.
                        </p>
                      </div>

                      <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                        {connectedProviders.map((provider) => (
                          <div
                            key={provider.id}
                            className="p-4 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="font-label text-label-lg text-on-surface">
                                {provider.name}
                              </p>
                              <p className="font-body text-body-sm text-on-surface-muted">
                                {provider.description}
                              </p>
                            </div>
                            {provider.institutionManaged ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-success/15 border border-success/40 text-success font-label text-label-md shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                                Connected
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextState = toggleConnectedProvider(
                                    connectedProviders,
                                    provider.id
                                  );
                                  setConnectedProviders(nextState);
                                  const updated = nextState.find((p) => p.id === provider.id);
                                  showFeedback(
                                    updated?.connected
                                      ? `${provider.name} account linked.`
                                      : `${provider.name} account disconnected.`
                                  );
                                }}
                                className={`px-4 py-2 rounded-md border font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                                  provider.connected
                                    ? 'bg-surface border-outline text-on-surface-muted hover:text-error'
                                    : 'bg-surface-card border-outline text-on-surface hover:border-primary'
                                }`}
                              >
                                {provider.connected ? 'Disconnect' : 'Connect'}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
