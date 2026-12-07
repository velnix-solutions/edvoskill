import { useCallback, useEffect, useState } from 'react';
import { ForgotPasswordPage } from './components/auth/ForgotPasswordPage';
import { LoginPage } from './components/auth/LoginPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { SignupPage } from './components/auth/SignupPage';
import { VerifyEmailPage } from './components/auth/VerifyEmailPage';
import { CourseDetailsPage } from './components/courses/CourseDetailsPage';
import { DiscoverCoursesPage } from './components/courses/DiscoverCoursesPage';
import { StudentDashboardPage } from './components/dashboard/StudentDashboardPage';
import { InstructorDashboardPage } from './components/instructor/InstructorDashboardPage';
import { CourseBuilderPage } from './components/instructor/CourseBuilderPage';
import { StudentManagementPage } from './components/instructor/StudentManagementPage';
import { AssessmentBuilderPage } from './components/instructor/AssessmentBuilderPage';
import { AssignmentManagementPage } from './components/instructor/AssignmentManagementPage';
import { EvaluationWorkspacePage } from './components/instructor/EvaluationWorkspacePage';
import { InstructorAnalyticsPage } from './components/instructor/InstructorAnalyticsPage';
import { LiveClassManagementPage } from './components/instructor/LiveClassManagementPage';
import { AdminDashboardPage } from './components/admin/AdminDashboardPage';
import { UserManagementPage } from './components/admin/UserManagementPage';
import { InstitutionManagementPage } from './components/admin/InstitutionManagementPage';
import { ProgramManagementPage } from './components/admin/ProgramManagementPage';
import { PlatformAnalyticsPage } from './components/admin/PlatformAnalyticsPage';
import { PaymentManagementPage } from './components/admin/PaymentManagementPage';
import { SupportManagementPage } from './components/admin/SupportManagementPage';
import { SystemSettingsPage } from './components/admin/SystemSettingsPage';
import { AuditLogsPage } from './components/admin/AuditLogsPage';
import { LearningWorkspacePage } from './components/learn/LearningWorkspacePage';
import { AiAssistantPage } from './components/ai/AiAssistantPage';
import { AssessmentWorkspacePage } from './components/assessment/AssessmentWorkspacePage';
import { AssignmentWorkspacePage } from './components/assignments/AssignmentWorkspacePage';
import { LearningProgressPage } from './components/progress/LearningProgressPage';
import { LiveClassroomPage } from './components/live/LiveClassroomPage';
import { CertificatesPage } from './components/certificates/CertificatesPage';
import { NotificationsPage } from './components/notifications/NotificationsPage';
import { ProfileSettingsPage } from './components/settings/ProfileSettingsPage';
import { AiShowcaseSection } from './components/landing/AiShowcaseSection';
import { AudiencesSection } from './components/landing/AudiencesSection';
import { FeaturesSection } from './components/landing/FeaturesSection';
import { HeroSection } from './components/landing/HeroSection';
import { HowItWorksSection } from './components/landing/HowItWorksSection';
import { WorkspaceGallerySection } from './components/landing/WorkspaceGallerySection';
import { CtaAndFooter } from './components/layout/CtaAndFooter';
import { Header } from './components/layout/Header';
import { CitationModal, CourseDetailModal, LegalModal } from './components/modals/Modals';
import { HERO_COURSES, INITIAL_ASSIGNMENTS } from './data/edvoskillData';
import { getPostLoginRoute } from './data/instructorDashboardData';
import { INITIAL_NOTIFICATIONS } from './data/notificationsData';
import {
  AppRoute,
  AssignmentItem,
  CourseReference,
  CourseSummary,
  GalleryTabId,
  LegalDocType,
  PendingVerification,
  SkillRecommendation,
  StudentNotification,
  UserSession,
} from './types/edvoskill';

function normalizeRoute(pathname: string): AppRoute {
  if (
    pathname === '/signup' ||
    pathname === '/login' ||
    pathname === '/verify-email' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname === '/dashboard' ||
    pathname === '/instructor-dashboard' ||
    pathname === '/course-builder' ||
    pathname === '/instructor-students' ||
    pathname === '/assessment-builder' ||
    pathname === '/instructor-assignments' ||
    pathname === '/evaluation-workspace' ||
    pathname === '/instructor-analytics' ||
    pathname === '/live-class-management' ||
    pathname === '/admin-dashboard' ||
    pathname === '/admin-users' ||
    pathname === '/admin-institutions' ||
    pathname === '/admin-programs' ||
    pathname === '/admin-analytics' ||
    pathname === '/admin-payments' ||
    pathname === '/admin-support' ||
    pathname === '/admin-settings' ||
    pathname === '/admin-audit-logs' ||
    pathname === '/courses' ||
    pathname === '/course-details' ||
    pathname === '/learn' ||
    pathname === '/ai-assistant' ||
    pathname === '/assessment' ||
    pathname === '/assignments' ||
    pathname === '/progress' ||
    pathname === '/live-classroom' ||
    pathname === '/certificates' ||
    pathname === '/notifications' ||
    pathname === '/settings'
  ) {
    return pathname;
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => normalizeRoute(window.location.pathname));
  const [session, setSession] = useState<UserSession | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [pendingVerification, setPendingVerification] = useState<PendingVerification | null>(null);
  const [pendingResetToken, setPendingResetToken] = useState<string | null>(null);

  const [assignments, setAssignments] = useState<AssignmentItem[]>(INITIAL_ASSIGNMENTS);
  const [notifications, setNotifications] = useState<StudentNotification[]>(INITIAL_NOTIFICATIONS);
  const [enrolledRecommendationIds, setEnrolledRecommendationIds] = useState<string[]>([]);
  const [activeGalleryTab, setActiveGalleryTab] = useState<GalleryTabId>('student');

  const [activeCitation, setActiveCitation] = useState<CourseReference | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<CourseSummary | null>(null);
  const [selectedRecommendation, setSelectedRecommendation] = useState<SkillRecommendation | null>(null);
  const [selectedCourseDetailId, setSelectedCourseDetailId] = useState<string>('full-stack-web');
  const [selectedQuizId, setSelectedQuizId] = useState<string>('database-fundamentals-quiz-01');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('asg-204-srs');
  const [selectedLiveSessionId, setSelectedLiveSessionId] = useState<string>('db-normalization-workshop');
  const [selectedBuilderCourseId, setSelectedBuilderCourseId] = useState<string>('inst-ts-system-design');
  const [selectedStudentCourseFilter, setSelectedStudentCourseFilter] = useState<string>('all');
  const [aiContextCourseId, setAiContextCourseId] = useState<string | undefined>(undefined);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState(null, '', nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Verify Bearer token in memory when authenticated
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: UserSession } | null) => {
        if (!cancelled && data?.user) {
          setSession(data.user);
        }
      })
      .catch(() => {
        // Keep current in-memory session if check fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const handleOpenAuth = (mode: 'login' | 'signup') => {
    navigate(mode === 'signup' ? '/signup' : '/login');
  };

  const handleOpenCourseDetails = (courseId: string) => {
    setSelectedCourseDetailId(courseId);
    setAiContextCourseId(courseId);
    navigate('/course-details');
  };

  const handleOpenLearn = (courseId?: string) => {
    if (courseId) {
      setSelectedCourseDetailId(courseId);
      setAiContextCourseId(courseId);
    }
    navigate('/learn');
  };

  const handleOpenAssessment = (quizId?: string) => {
    setSelectedQuizId(quizId || 'database-fundamentals-quiz-01');
    navigate('/assessment');
  };

  const handleOpenAssignments = (assignmentId?: string) => {
    setSelectedAssignmentId(assignmentId || 'asg-204-srs');
    navigate('/assignments');
  };

  const handleOpenLiveClassroom = (sessionId?: string) => {
    setSelectedLiveSessionId(sessionId || 'db-normalization-workshop');
    navigate('/live-classroom');
  };

  const handleOpenCourseBuilder = (courseId?: string) => {
    setSelectedBuilderCourseId(courseId || 'inst-ts-system-design');
    navigate('/course-builder');
  };

  const handleOpenInstructorStudents = (courseFilter?: string) => {
    setSelectedStudentCourseFilter(courseFilter || 'all');
    navigate('/instructor-students');
  };

  const handleAuthenticated = (user: UserSession, token: string) => {
    setAuthToken(token);
    setSession(user);
    setPendingVerification(null);
    navigate(getPostLoginRoute(user));
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setSession(null);
  };

  const handleToggleAssignment = (id: string) => {
    setAssignments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const handleToggleNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: !item.unread } : item))
    );
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  const handleCopilotAction = (action: 'summarize' | 'quiz') => {
    if (action === 'summarize') {
      const el = document.getElementById('ai-showcase');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      setActiveGalleryTab('assessment');
      const el = document.getElementById('gallery');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleEnrollRecommendation = (id: string) => {
    setEnrolledRecommendationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <>
      {route === '/signup' && (
        <SignupPage
          onNavigate={navigate}
          onRegistered={(pending) => {
            setPendingVerification(pending);
            navigate('/verify-email');
          }}
          onOpenLegal={(doc) => setLegalDoc(doc)}
        />
      )}

      {route === '/login' && (
        <LoginPage
          onNavigate={navigate}
          onAuthenticated={handleAuthenticated}
          onRequireVerification={(pending) => {
            setPendingVerification(pending);
            navigate('/verify-email');
          }}
        />
      )}

      {route === '/verify-email' && (
        <VerifyEmailPage
          pending={pendingVerification}
          onNavigate={navigate}
          onVerified={handleAuthenticated}
        />
      )}

      {route === '/forgot-password' && (
        <ForgotPasswordPage
          onNavigate={navigate}
          onOpenResetLink={(token) => {
            setPendingResetToken(token);
            navigate('/reset-password');
          }}
        />
      )}

      {route === '/reset-password' && (
        <ResetPasswordPage
          resetToken={pendingResetToken}
          onNavigate={navigate}
          onResetComplete={() => setPendingResetToken(null)}
        />
      )}

      {route === '/dashboard' && (
        <StudentDashboardPage
          session={session}
          authToken={authToken}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onOpenAssessment={handleOpenAssessment}
          onOpenAssignments={handleOpenAssignments}
          onOpenLiveClassroom={handleOpenLiveClassroom}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/instructor-dashboard' && (
        <InstructorDashboardPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onOpenCourseBuilder={handleOpenCourseBuilder}
          onOpenStudents={handleOpenInstructorStudents}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/course-builder' && (
        <CourseBuilderPage
          courseId={selectedBuilderCourseId}
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/instructor-students' && (
        <StudentManagementPage
          initialCourseFilter={selectedStudentCourseFilter}
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onOpenCourseBuilder={handleOpenCourseBuilder}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/assessment-builder' && (
        <AssessmentBuilderPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/instructor-assignments' && (
        <AssignmentManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onOpenCourseBuilder={handleOpenCourseBuilder}
          onOpenStudents={handleOpenInstructorStudents}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/evaluation-workspace' && (
        <EvaluationWorkspacePage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onOpenCourseBuilder={handleOpenCourseBuilder}
          onOpenStudents={handleOpenInstructorStudents}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/instructor-analytics' && (
        <InstructorAnalyticsPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onOpenCourseBuilder={handleOpenCourseBuilder}
          onOpenStudents={handleOpenInstructorStudents}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/live-class-management' && (
        <LiveClassManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onOpenCourseBuilder={handleOpenCourseBuilder}
          onOpenStudents={handleOpenInstructorStudents}
          onOpenLiveClassroom={handleOpenLiveClassroom}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-dashboard' && (
        <AdminDashboardPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-users' && (
        <UserManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-institutions' && (
        <InstitutionManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-programs' && (
        <ProgramManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-analytics' && (
        <PlatformAnalyticsPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-payments' && (
        <PaymentManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-support' && (
        <SupportManagementPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-settings' && (
        <SystemSettingsPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/admin-audit-logs' && (
        <AuditLogsPage
          session={session}
          authToken={authToken}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/courses' && (
        <DiscoverCoursesPage
          session={session}
          authToken={authToken}
          onOpenCourseDetails={handleOpenCourseDetails}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/course-details' && (
        <CourseDetailsPage
          courseId={selectedCourseDetailId}
          session={session}
          authToken={authToken}
          onSelectCourseId={(id) => setSelectedCourseDetailId(id)}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/learn' && (
        <LearningWorkspacePage
          courseId={selectedCourseDetailId}
          session={session}
          authToken={authToken}
          onOpenAssessment={handleOpenAssessment}
          onOpenAssignments={handleOpenAssignments}
          onNavigate={navigate}
        />
      )}

      {route === '/ai-assistant' && (
        <AiAssistantPage
          session={session}
          authToken={authToken}
          initialCourseId={aiContextCourseId}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/assessment' && (
        <AssessmentWorkspacePage
          quizId={selectedQuizId}
          session={session}
          authToken={authToken}
          onSelectQuizId={(id) => setSelectedQuizId(id)}
          onOpenCourseWorkspace={(courseId) => handleOpenLearn(courseId)}
          onNavigate={navigate}
        />
      )}

      {route === '/assignments' && (
        <AssignmentWorkspacePage
          assignmentId={selectedAssignmentId}
          session={session}
          authToken={authToken}
          onSelectAssignmentId={(id) => setSelectedAssignmentId(id)}
          onOpenCourseDetails={handleOpenCourseDetails}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/progress' && (
        <LearningProgressPage
          session={session}
          authToken={authToken}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onOpenAssessment={handleOpenAssessment}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/live-classroom' && (
        <LiveClassroomPage
          sessionId={selectedLiveSessionId}
          session={session}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onNavigate={navigate}
        />
      )}

      {route === '/certificates' && (
        <CertificatesPage
          session={session}
          authToken={authToken}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/notifications' && (
        <NotificationsPage
          session={session}
          authToken={authToken}
          notifications={notifications}
          onToggleRead={handleToggleNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onOpenAssessment={handleOpenAssessment}
          onOpenAssignments={handleOpenAssignments}
          onOpenLiveClassroom={handleOpenLiveClassroom}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/settings' && (
        <ProfileSettingsPage
          session={session}
          authToken={authToken}
          unreadNotificationsCount={notifications.filter((n) => n.unread).length}
          onUpdateSessionProfile={({ name, email }) => {
            setSession((prev) => (prev ? { ...prev, name, email } : prev));
          }}
          onOpenCourseDetails={handleOpenCourseDetails}
          onOpenWorkspace={handleOpenLearn}
          onOpenAssessment={handleOpenAssessment}
          onOpenAssignments={handleOpenAssignments}
          onOpenLiveClassroom={handleOpenLiveClassroom}
          onOpenLegal={(doc) => setLegalDoc(doc)}
          onNavigate={navigate}
          onSignOut={handleSignOut}
        />
      )}

      {route === '/' && (
        <div className="min-h-screen flex flex-col overflow-x-hidden bg-background text-on-background">
          <Header
            session={session}
            onOpenAuth={handleOpenAuth}
            onOpenDashboard={() => navigate(getPostLoginRoute(session))}
            onOpenCourses={() => navigate('/courses')}
            onSignOut={handleSignOut}
          />

          <main className="flex-1">
            <HeroSection
              session={session}
              courses={HERO_COURSES}
              enrolledCount={3 + enrolledRecommendationIds.length}
              assignments={assignments}
              onToggleAssignment={handleToggleAssignment}
              onSelectCourse={(course) => {
                setSelectedRecommendation(null);
                setSelectedCourse(course);
              }}
              onOpenAuth={handleOpenAuth}
              onOpenDashboard={() => navigate(getPostLoginRoute(session))}
              onCopilotAction={handleCopilotAction}
            />

            <FeaturesSection
              onOpenReference={(ref) => setActiveCitation(ref)}
              onSelectRecommendation={(rec) => {
                setSelectedCourse(null);
                setSelectedRecommendation(rec);
              }}
              enrolledRecommendationIds={enrolledRecommendationIds}
            />

            <AiShowcaseSection onOpenReference={(ref) => setActiveCitation(ref)} />

            <HowItWorksSection />

            <AudiencesSection />

            <WorkspaceGallerySection
              activeTab={activeGalleryTab}
              onChangeTab={setActiveGalleryTab}
              onOpenDashboard={() => navigate(getPostLoginRoute(session))}
              onOpenInstructorDashboard={() => navigate('/instructor-dashboard')}
              onOpenWorkspace={() => handleOpenLearn('full-stack-web')}
              onOpenAssessment={() => handleOpenAssessment('database-fundamentals-quiz-01')}
              onOpenProgress={() => navigate('/progress')}
            />

            <CtaAndFooter
              onOpenAuth={handleOpenAuth}
              onSelectGalleryTab={setActiveGalleryTab}
              onOpenLegal={(doc) => setLegalDoc(doc)}
            />
          </main>

          <CitationModal reference={activeCitation} onClose={() => setActiveCitation(null)} />

          <CourseDetailModal
            course={selectedCourse}
            recommendation={selectedRecommendation}
            isEnrolled={
              selectedRecommendation ? enrolledRecommendationIds.includes(selectedRecommendation.id) : false
            }
            onEnroll={handleEnrollRecommendation}
            onClose={() => {
              setSelectedCourse(null);
              setSelectedRecommendation(null);
            }}
          />
        </div>
      )}

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </>
  );
}
