export type UserRole = 'student' | 'professional' | 'instructor' | 'institution';

export type AppRoute =
  | '/'
  | '/signup'
  | '/login'
  | '/verify-email'
  | '/forgot-password'
  | '/reset-password'
  | '/dashboard'
  | '/courses'
  | '/course-details'
  | '/learn'
  | '/ai-assistant'
  | '/assessment'
  | '/assignments'
  | '/progress'
  | '/live-classroom'
  | '/certificates'
  | '/notifications'
  | '/settings'
  | '/instructor-dashboard'
  | '/course-builder'
  | '/instructor-students'
  | '/assessment-builder'
  | '/instructor-assignments'
  | '/evaluation-workspace'
  | '/instructor-analytics'
  | '/live-class-management'
  | '/admin-dashboard'
  | '/admin-users'
  | '/admin-institutions'
  | '/admin-programs'
  | '/admin-analytics'
  | '/admin-payments'
  | '/admin-support'
  | '/admin-settings'
  | '/admin-audit-logs';

export interface UserSession {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  institutionName?: string;
  companyName?: string;
  jobTitle?: string;
  track: string;
  streakDays: number;
  verified?: boolean;
}

export interface PendingVerification {
  email: string;
  previewCode?: string;
}

export interface CourseSummary {
  id: string;
  title: string;
  progress: number;
  moduleInfo: string;
  accent: 'primary' | 'secondary';
  instructor: string;
  duration: string;
  level: string;
  description: string;
  syllabus: string[];
}

export interface ActivityBar {
  day: string;
  fullDay: string;
  hours: number;
  heightPercent: number;
  toneClass: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  course: string;
  dueLabel: string;
  dueUrgent?: boolean;
  completed: boolean;
}

export interface CourseReference {
  id: string;
  label: string;
  icon: string;
  sourceTitle: string;
  location: string;
  excerpt: string;
  codeSnippet?: string;
}

export interface AiExchange {
  id: string;
  question: string;
  lead: string;
  detail: string;
  codeBlock?: string;
  quizPrompt?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  references: CourseReference[];
}

export interface SkillRecommendation {
  id: string;
  tag: string;
  tagTone: 'secondary' | 'highlight';
  title: string;
  meta: string;
  instructor: string;
  description: string;
  syllabus: string[];
}

export type GalleryTabId = 'student' | 'workspace' | 'instructor' | 'assessment' | 'analytics';

export interface QuizQuestion {
  id: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type LegalDocType = 'privacy' | 'terms';

export type DashboardNavId =
  | 'dashboard'
  | 'courses'
  | 'discover'
  | 'assignments'
  | 'quizzes'
  | 'progress'
  | 'live-classes'
  | 'certificates'
  | 'ai-assistant'
  | 'notifications'
  | 'settings';

export interface DashboardCourse {
  id: string;
  category: string;
  categoryTone: 'primary' | 'secondary';
  icon: string;
  title: string;
  instructor: string;
  completedLessons: number;
  totalLessons: number;
  nextLesson: string;
  accent: 'primary' | 'secondary';
}

export type TaskStatus = 'due-soon' | 'upcoming' | 'overdue' | 'completed';

export interface DashboardTask {
  id: string;
  title: string;
  course: string;
  dueLabel: string;
  status: TaskStatus;
  actionLabel: string;
  kind: 'assignment' | 'quiz';
}

export interface LiveClassSession {
  id: string;
  statusLabel: string;
  isLiveSoon: boolean;
  durationLabel: string;
  title: string;
  meta: string;
  joinReady: boolean;
}

export interface ActivityLogItem {
  id: string;
  icon: string;
  iconTone: 'secondary' | 'highlight';
  title: string;
  meta: string;
}

export interface RecommendedCourse {
  id: string;
  category: string;
  categoryTone: 'primary' | 'secondary';
  level: string;
  title: string;
  description: string;
  instructor: string;
  duration: string;
  totalLessons: number;
  firstLesson: string;
  syllabus: string[];
}

export interface WeeklyStudyBar {
  day: string;
  hours: number;
  heightPercent: number;
  toneClass: string;
}

export interface UserDashboardState {
  courses: DashboardCourse[];
  tasks: DashboardTask[];
  liveClasses: LiveClassSession[];
  activity: ActivityLogItem[];
  savedCourseIds?: string[];
  weeklyGoalHours: number;
  weeklyCompletedHours: number;
  completedCoursesCount: number;
  totalLearningHours: number;
  streakDays: number;
}

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Professional';
export type CoursePriceType = 'Free' | 'Paid';
export type CourseDurationBucket = '2-5' | '5-10' | '10+';
export type CourseSortOption = 'recommended' | 'recent' | 'shortest';

export interface CatalogCategoryItem {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  tone: 'primary' | 'secondary' | 'neutral';
}

export interface CatalogCourse {
  id: string;
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  courseType: CoursePriceType;
  priceLabel: string;
  durationBucket: CourseDurationBucket;
  durationHours: number;
  lessonsCount: number;
  instructor: string;
  language: 'English' | 'Spanish';
  icon: string;
  tone: 'primary' | 'secondary';
  featured?: boolean;
  featuredTag?: string;
  recommended?: boolean;
  recentlyAdded?: boolean;
  recentLabel?: string;
  publishedAt: string;
  firstLesson: string;
  syllabus: string[];
}

export interface CourseLessonItem {
  id: string;
  title: string;
  kindLabel: string;
  duration: string;
  icon: string;
  previewable?: boolean;
}

export interface CourseModuleItem {
  id: string;
  numberLabel: string;
  title: string;
  summary: string;
  metaLabel: string;
  lessons: CourseLessonItem[];
}

export interface CourseDetailData {
  id: string;
  category: string;
  level: string;
  title: string;
  subtitle: string;
  instructorName: string;
  instructorRole: string;
  instructorBio: string;
  instructorExpertise: string[];
  durationLabel: string;
  lessonsLabel: string;
  language: string;
  updatedLabel: string;
  priceLabel: string;
  outcomes: string[];
  curriculumSummary: string;
  modules: CourseModuleItem[];
  requirements: string[];
  audiences: string[];
  tone: 'primary' | 'secondary';
}

export interface LessonResourceItem {
  id: string;
  title: string;
  meta: string;
  icon: string;
  tone: 'primary' | 'secondary';
  filename: string;
  content: string;
}

export interface LessonNoteItem {
  id: string;
  timestampLabel: string;
  createdAtLabel: string;
  text: string;
}

export interface DiscussionThreadItem {
  id: string;
  author: string;
  postedAt: string;
  question: string;
  reply?: {
    author: string;
    roleLabel: string;
    body: string;
  };
}

export interface WorkspaceLesson {
  id: string;
  number: number;
  moduleId: string;
  moduleLabel: string;
  title: string;
  shortTitle: string;
  durationLabel: string;
  durationSeconds: number;
  kindLabel: string;
  updatedLabel: string;
  description: string;
  objectives: string[];
  keyConcepts: string[];
  captionExcerpt: string;
  codePreviewTitle: string;
  codeLines: string[];
  locked?: boolean;
}

export interface WorkspaceModule {
  id: string;
  numberLabel: string;
  title: string;
  statusLabel: 'Completed' | 'In Progress' | 'Locked' | 'Available';
  lessons: WorkspaceLesson[];
}

export interface LearningWorkspaceData {
  courseId: string;
  courseTitle: string;
  defaultLessonId: string;
  initialCompletedLessonIds: string[];
  modules: WorkspaceModule[];
  resources: LessonResourceItem[];
  discussions: DiscussionThreadItem[];
  initialNotes: LessonNoteItem[];
}

export type AiTimeBucket = 'Today' | 'Yesterday' | 'Previous 7 Days';

export interface AiListItem {
  lead?: string;
  text: string;
}

export type AiStructuredBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'ordered-list'; items: AiListItem[] }
  | { type: 'bullet-list'; items: AiListItem[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

export interface AiCourseReference {
  courseId: string;
  courseTitle: string;
  sectionDetail: string;
}

export interface AiChatMessage {
  id: string;
  role: 'student' | 'assistant';
  text?: string;
  blocks?: AiStructuredBlock[];
  timestampLabel: string;
  courseReference?: AiCourseReference;
  retrievalUnavailable?: boolean;
  feedback?: 'helpful' | 'not-helpful' | null;
}

export interface AiAssistantConversation {
  id: string;
  title: string;
  bucket: AiTimeBucket;
  courseId: string | null;
  updatedLabel: string;
  messages: AiChatMessage[];
}

export interface AiCourseResourceLink {
  id: string;
  icon: string;
  tone: 'secondary' | 'highlight';
  title: string;
}

export interface AiQuickToolPrompt {
  label: string;
  prompt: string;
}

export interface AiCourseContext {
  courseId: string;
  courseTitle: string;
  category: string;
  tone: 'primary' | 'secondary';
  module: string;
  lesson: string;
  sectionRef: string;
  progressPercent: number;
  resources: AiCourseResourceLink[];
  quickTools: AiQuickToolPrompt[];
}

export interface AiWelcomePrompt {
  id: string;
  icon: string;
  tone: 'highlight' | 'secondary';
  title: string;
  description: string;
  promptTemplate: (course: AiCourseContext | null) => string;
}

export type AssessmentQuestionFormat = 'mcq' | 'multi' | 'tf' | 'short' | 'fill';

export type AssessmentViewState =
  | 'in-progress'
  | 'instructions'
  | 'review'
  | 'submitted'
  | 'network-error'
  | 'unavailable';

export interface AssessmentMcqOption {
  key: string;
  label: string;
}

export interface AssessmentQuestion {
  id: string;
  number: number;
  format: AssessmentQuestionFormat;
  marks: number;
  prompt: string;
  instruction?: string;
  options?: AssessmentMcqOption[];
  correctOption?: string;
  multiOptions?: string[];
  correctMultiOptions?: string[];
  correctBoolean?: boolean;
  maxChars?: number;
  placeholder?: string;
  expectedKeywords?: string[];
  fillBefore?: string;
  fillMiddle?: string;
  fillAfter?: string;
  blank1Placeholder?: string;
  blank2Placeholder?: string;
  correctBlanks?: [string, string];
  explanation: string;
}

export type AssessmentAnswerValue =
  | { kind: 'mcq'; selectedOption: string }
  | { kind: 'multi'; selectedOptions: string[] }
  | { kind: 'tf'; value: boolean | null }
  | { kind: 'short'; text: string }
  | { kind: 'fill'; blank1: string; blank2: string };

export interface AssessmentQuiz {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  timeLimitMinutes: number;
  initialRemainingSeconds: number;
  attemptLabel: string;
  defaultQuestionNumber: number;
  rules: string[];
  initialFlaggedIds: string[];
  initialAnswers: Record<string, AssessmentAnswerValue>;
  questions: AssessmentQuestion[];
}

export interface AssessmentStats {
  totalQuestions: number;
  totalMarks: number;
  answeredCount: number;
  unansweredCount: number;
  flaggedCount: number;
}

export interface AssessmentQuestionResult {
  questionId: string;
  number: number;
  prompt: string;
  format: AssessmentQuestionFormat;
  marks: number;
  earnedMarks: number;
  status: 'correct' | 'incorrect' | 'pending-review' | 'unanswered';
  explanation: string;
}

export interface AssessmentGradingSummary {
  totalMarks: number;
  earnedMarks: number;
  accuracyPercent: number;
  answeredCount: number;
  totalQuestions: number;
  results: AssessmentQuestionResult[];
}

export type AssignmentViewState =
  | 'in-progress'
  | 'upload-error'
  | 'submitted'
  | 'under-review'
  | 'returned'
  | 'deadline-passed';

export interface AssignmentAttachment {
  id: string;
  name: string;
  extension: string;
  sizeLabel: string;
  sizeBytes: number;
  note: string;
}

export interface AssignmentChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface AssignmentHistoryEntry {
  id: string;
  attemptLabel: string;
  submittedOn: string;
  filesLabel: string;
  statusLabel: string;
  statusTone: 'secondary' | 'success' | 'warning' | 'highlight' | 'muted';
  gradeLabel: string;
}

export interface AssignmentDetail {
  id: string;
  code: string;
  courseId: string;
  courseTitle: string;
  title: string;
  instructor: string;
  assignedDateLabel: string;
  dueDateLabel: string;
  remainingTimeLabel: string;
  totalMarks: number;
  maxAttempts: number;
  initialAttemptsRemaining: number;
  maxFileSizeMb: number;
  overview: string;
  deliverables: string[];
  formattingLimits: string[];
  acceptedExtensions: string[];
  revisionNote: string;
  initialChecklist: AssignmentChecklistItem[];
  initialAttachments: AssignmentAttachment[];
  initialResponseText: string;
  initialHistory: AssignmentHistoryEntry[];
}

export interface AssignmentProgressSummary {
  draftSaved: boolean;
  hasFiles: boolean;
  filesCount: number;
  hasWrittenResponse: boolean;
  isSubmitted: boolean;
}

export type ProgressViewState = 'default' | 'loading' | 'no-activity' | 'no-courses' | 'error';

export type ProgressDateRange = '7d' | '30d' | '90d' | 'all';

export type ProgressGranularity = 'daily' | 'weekly' | 'monthly';

export interface ProgressActivityPoint {
  label: string;
  hours: number;
}

export interface ProgressCourseCardItem {
  id: string;
  courseDetailId: string;
  category: string;
  tone: 'primary' | 'secondary';
  title: string;
  completedLessons: number;
  totalLessons: number;
  lastActiveLabel: string;
  completed?: boolean;
  ctaLabel: string;
}

export interface ProgressAssessmentRecord {
  id: string;
  title: string;
  courseName: string;
  scorePercent: number | null;
  statusLabel: 'Graded' | 'Under Review';
  quizId?: string;
}

export interface ProgressSkillIndicator {
  id: string;
  label: string;
  percent: number;
  barToneClass: string;
}

export interface ProgressConsistencyCell {
  id: string;
  dayLabel: string;
  hours: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ProgressAchievementItem {
  id: string;
  icon: string;
  tone: 'secondary' | 'primary';
  title: string;
  earnedLabel: string;
}

export interface ProgressNextStepItem {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaTone: 'primary' | 'neutral' | 'secondary';
  targetRoute: AppRoute;
  courseId?: string;
}

export type LiveClassroomState =
  | 'active'
  | 'lobby'
  | 'waiting'
  | 'poor-connection'
  | 'post-class'
  | 'access-denied';

export type LiveClassroomTab = 'chat' | 'people' | 'qa' | 'files';

export interface LiveClassroomSlide {
  id: string;
  number: number;
  tag: string;
  title: string;
  subtitle: string;
  ruleHeading: string;
  ruleSummary: string;
  beforeTableName: string;
  beforeColumns: string[];
  afterTables: { name: string; columns: string[]; keyLabel: string }[];
}

export interface LiveClassroomParticipant {
  id: string;
  name: string;
  initials: string;
  role: 'instructor' | 'student';
  isSelf?: boolean;
  micOn: boolean;
  camOn?: boolean;
  handRaised?: boolean;
  avatarTone: 'primary' | 'secondary' | 'neutral';
}

export interface LiveClassroomChatMessage {
  id: string;
  sender: string;
  senderRole?: 'instructor' | 'student' | 'self';
  timeLabel: string;
  text: string;
}

export interface LiveClassroomQaItem {
  id: string;
  author: string;
  question: string;
  status: 'Answered' | 'Open';
  answer?: string;
}

export interface LiveClassroomResourceFile {
  id: string;
  name: string;
  metaLabel: string;
  downloadContent: string;
}

export interface LiveClassroomSessionData {
  id: string;
  courseId: string;
  courseTitle: string;
  category: string;
  tone: 'primary' | 'secondary';
  title: string;
  instructorName: string;
  instructorInitials: string;
  scheduledLabel: string;
  deckFilename: string;
  initialElapsedSeconds: number;
  postClassDate: string;
  postClassDuration: string;
  slides: LiveClassroomSlide[];
  participants: LiveClassroomParticipant[];
  initialChat: LiveClassroomChatMessage[];
  initialQa: LiveClassroomQaItem[];
  files: LiveClassroomResourceFile[];
}

export type CertificateVerificationStatus = 'verified' | 'pending' | 'revoked' | 'unavailable';

export type CertificateWorkspaceState =
  | 'default'
  | 'loading'
  | 'empty-earned'
  | 'empty-pending'
  | 'error';

export type CertificateQuickFilter = 'all' | 'recent' | 'edvoskill';

export type CertificateSortOption = 'newest' | 'oldest' | 'alpha';

export interface IssuedCertificate {
  id: string;
  courseId: string;
  title: string;
  recipient: string;
  issuer: string;
  instructor: string;
  issueDate: string;
  timestamp: number;
  category: string;
  hoursLabel: string;
  status: CertificateVerificationStatus;
  recent: boolean;
}

export interface PendingCertificateCourse {
  id: string;
  courseId: string;
  category: string;
  categoryTone: 'highlight' | 'secondary';
  title: string;
  progressPercent: number;
  progressTone: 'primary' | 'secondary';
  requirements: string[];
}

export type NotificationCategory =
  | 'courses'
  | 'assignments'
  | 'assessments'
  | 'live'
  | 'announcements'
  | 'certificates'
  | 'system';

export type NotificationFilterCategory = 'all' | 'unread' | NotificationCategory;

export type NotificationGroupLabel = 'Today' | 'Yesterday' | 'Earlier This Week' | 'Older';

export type NotificationWorkspaceState = 'default' | 'loading' | 'empty' | 'error';

export type NotificationSortOption = 'newest' | 'oldest';

export interface StudentNotification {
  id: string;
  category: NotificationCategory;
  group: NotificationGroupLabel;
  icon: string;
  accentTone: 'warning' | 'secondary' | 'highlight';
  title: string;
  message: string;
  timeLabel: string;
  order: number;
  unread: boolean;
  priority?: 'Important';
  actionLabel: string;
  targetRoute: AppRoute;
  targetId?: string;
}

export interface NotificationPreferenceState {
  inApp: boolean;
  email: boolean;
  push: boolean;
  courseAnnouncements: boolean;
  assignmentReminders: boolean;
  assessmentUpdates: boolean;
  liveClassReminders: boolean;
  certificates: boolean;
  platformAnnouncements: boolean;
}

export type SettingsPanelId =
  | 'personal'
  | 'academic'
  | 'account'
  | 'learning'
  | 'notifications'
  | 'privacy'
  | 'security'
  | 'connected';

export type SettingsViewState = 'default' | 'loading' | 'error';

export interface StudentProfileForm {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  bio: string;
  avatarUploaded: boolean;
}

export interface AcademicRecord {
  institution: string;
  studentId: string;
  department: string;
  program: string;
  level: string;
  enrollmentDate: string;
}

export interface AccountPreferencesState {
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  theme: string;
}

export interface LearningPreferencesState {
  weeklyHours: number;
  coursesToComplete: number;
  studyFrequency: string;
  captionsByDefault: boolean;
  personalizedRecommendations: boolean;
}

export interface PrivacySettingsState {
  profileVisibility: boolean;
  aiPersonalization: boolean;
}

export interface ActiveDeviceSession {
  id: string;
  deviceName: string;
  icon: 'laptop_mac' | 'smartphone';
  location: string;
  statusLabel: string;
  isCurrent: boolean;
}

export interface ConnectedProviderItem {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  institutionManaged?: boolean;
}

export type InstructorDashboardViewState =
  | 'default'
  | 'loading'
  | 'new-instructor'
  | 'no-analytics'
  | 'error';

export type InstructorEngagementRange = '7d' | '30d' | '90d';

export type InstructorNavId =
  | 'dashboard'
  | 'courses'
  | 'course-management'
  | 'course-builder'
  | 'students'
  | 'assessment-builder'
  | 'assignments'
  | 'evaluation'
  | 'analytics'
  | 'live-classes';

export interface InstructorCourseItem {
  id: string;
  category: string;
  tone: 'primary' | 'secondary';
  status: 'Published' | 'Draft';
  title: string;
  enrolledCount: number;
  updatedLabel: string;
  primaryActionLabel: string;
  secondaryActionLabel: string;
}

export interface InstructorEngagementBar {
  label: string;
  completions: number;
  heightPercent: number;
  accent?: 'primary' | 'secondary' | 'muted';
}

export interface InstructorReviewItem {
  id: string;
  studentName: string;
  status: 'Overdue' | 'Pending' | 'Resubmitted' | 'Reviewed';
  detail: string;
  courseTitle: string;
  submittedLabel: string;
}

export interface InstructorLiveSessionItem {
  id: string;
  statusLabel: string;
  title: string;
  scheduleLabel: string;
  courseTitle: string;
}

export interface InstructorActivityItem {
  id: string;
  icon: string;
  tone: 'warning' | 'secondary' | 'highlight';
  title: string;
  meta: string;
  actionLabel: string;
}

export interface InstructorNotificationItem {
  id: string;
  title: string;
  detail: string;
  unread: boolean;
}

export interface InstructorDashboardData {
  totalCoursesLabel: string;
  coursesBreakdownLabel: string;
  totalStudentsCount: number;
  pendingAssignmentsCount: number;
  pendingAssessmentsCount: number;
  averageRating: number;
  verifiedReviewsCount: number;
  courses: InstructorCourseItem[];
  reviews: InstructorReviewItem[];
  liveClasses: InstructorLiveSessionItem[];
  activities: InstructorActivityItem[];
  notifications: InstructorNotificationItem[];
}

export type CourseBuilderSectionId =
  | 'overview'
  | 'info'
  | 'curriculum'
  | 'materials'
  | 'assessments'
  | 'pricing'
  | 'settings'
  | 'review';

export type CourseBuilderViewState =
  | 'default'
  | 'empty-curriculum'
  | 'save-failed'
  | 'network-error';

export type BuilderLessonKind = 'video' | 'text' | 'quiz' | 'lab';

export interface BuilderLessonItem {
  id: string;
  title: string;
  kind: BuilderLessonKind;
  durationLabel: string;
  notes: string;
  freePreview: boolean;
}

export interface BuilderModuleItem {
  id: string;
  title: string;
  collapsed: boolean;
  lessons: BuilderLessonItem[];
}

export interface BuilderResourceItem {
  id: string;
  name: string;
  metaLabel: string;
  moduleLabel: string;
  statusLabel: 'Uploaded' | 'Linked';
}

export interface BuilderAssessmentItem {
  id: string;
  title: string;
  kind: 'Quiz' | 'Assignment';
  moduleLabel: string;
  marks: number;
  targetRoute: '/assessment' | '/assignments';
}

export interface CourseBuilderDraft {
  id: string;
  title: string;
  shortDescription: string;
  category: string;
  level: CourseLevel;
  objectives: string;
  status: 'Draft' | 'Published';
  tone: 'primary' | 'secondary';
  updatedLabel: string;
  modules: BuilderModuleItem[];
  resources: BuilderResourceItem[];
  assessments: BuilderAssessmentItem[];
  enrollmentType: 'free' | 'paid';
  enrollmentAvailability: 'Open Enrollment' | 'Restricted Enrollment';
  priceUsd: number;
  maxCapacity: string;
  certificateEligible: boolean;
  discussionsEnabled: boolean;
  cohortPacingReminders: boolean;
}

export type StudentManagementViewState =
  | 'default'
  | 'loading'
  | 'empty'
  | 'denied'
  | 'error';

export type ManagedStudentStatus = 'active' | 'pending' | 'completed' | 'suspended';

export type ManagedStudentSort = 'recent' | 'alpha' | 'high' | 'low';

export type EnrollmentActionKind = 'approve' | 'suspend' | 'reinstate' | 'remove';

export interface ManagedStudentTimelineEntry {
  id: string;
  text: string;
  timeLabel: string;
}

export interface ManagedStudentRecord {
  id: string;
  initials: string;
  name: string;
  email: string;
  course: string;
  courseId: string;
  enrolledLabel: string;
  enrolledOrder: number;
  progress: number;
  lessonsCompleted: number;
  totalLessons: number;
  assessmentsPassed: number;
  totalAssessments: number;
  pendingAssignments: number;
  lastActivity: string;
  inactiveDays: number;
  status: ManagedStudentStatus;
  timeline: ManagedStudentTimelineEntry[];
}

export interface StudentManagementSummary {
  totalStudents: number;
  activeStudents: number;
  requiringAttention: number;
  pendingEnrollments: number;
}

export type AssessmentBuilderViewState =
  | 'default'
  | 'empty'
  | 'save-failed'
  | 'validation';

export type BuilderQuestionType =
  | 'mcq'
  | 'multi'
  | 'tf'
  | 'short'
  | 'long'
  | 'blank'
  | 'match';

export type BuilderAssessmentType =
  | 'Quiz'
  | 'Practice Test'
  | 'Graded Assessment'
  | 'Final Examination';

export interface BuilderQuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface BuilderMatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface BuilderAssessmentQuestion {
  id: string;
  type: BuilderQuestionType;
  prompt: string;
  marks: number;
  explanation: string;
  options?: BuilderQuestionOption[];
  trueFalseAnswer?: 'true' | 'false';
  blankAnswers?: string;
  matchingPairs?: BuilderMatchingPair[];
  rubricGuide?: string;
}

export interface AssessmentQuestionBankItem {
  id: string;
  title: string;
  type: BuilderQuestionType;
  typeLabel: string;
  topic: string;
  marks: number;
  explanation: string;
  options?: BuilderQuestionOption[];
  rubricGuide?: string;
}

export interface AssessmentBuilderDraft {
  id: string;
  title: string;
  courseTitle: string;
  assessmentType: BuilderAssessmentType;
  durationMinutes: number;
  passingScorePercent: number;
  maxAttemptsLabel: '1 Attempt' | '2 Attempts' | 'Unlimited';
  randomizeQuestions: boolean;
  showResultsImmediately: boolean;
  status: 'Draft' | 'Published';
  updatedLabel: string;
  questions: BuilderAssessmentQuestion[];
}

export type AssignmentManagementViewState =
  | 'default'
  | 'create'
  | 'details'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type ManagedAssignmentStatus = 'Draft' | 'Published' | 'Closed' | 'Archived';

export type ManagedAssignmentSort = 'due-asc' | 'newest' | 'oldest' | 'submissions';

export type AssignmentSubmissionMode =
  | 'File Upload'
  | 'Text Submission'
  | 'File and Text Submission';

export interface AssignmentRubricCriterion {
  id: string;
  title: string;
  description: string;
  levelsSummary: string;
  marks: number;
}

export interface ManagedAssignmentRecord {
  id: string;
  title: string;
  desc: string;
  course: string;
  module: string;
  dueDate: string;
  dueTime: string;
  dueLabel: string;
  urgency: string;
  assignedDate: string;
  submitted: number;
  eligible: number;
  awaitingReview: number;
  status: ManagedAssignmentStatus;
  instructions: string;
  learningObjectives: string;
  submissionMode: AssignmentSubmissionMode;
  allowedFormats: string;
  maxUploadSize: string;
  maxFiles: number;
  minWordCount: number;
  ownership: 'Individual' | 'Group';
  availableFrom: string;
  timezone: string;
  latePolicy: string;
  maxMarks: number;
  feedbackMode: string;
  resubmissionPolicy: string;
  rubricCriteria: AssignmentRubricCriterion[];
}

export type StudentSubmissionLifecycleStatus =
  | 'Submitted'
  | 'Submitted Late'
  | 'Resubmitted'
  | 'Under Review'
  | 'Graded'
  | 'Not Submitted';

export type StudentEvaluationStatus = 'Pending' | 'In Progress' | 'Graded';

export interface AssignmentSubmissionRecord {
  id: string;
  studentName: string;
  initials: string;
  submittedAt: string;
  subStatus: StudentSubmissionLifecycleStatus;
  evalStatus: StudentEvaluationStatus;
  marks: string;
  score?: number;
  feedback?: string;
  artifactSummary: string;
}

export type EvaluationWorkspaceViewState =
  | 'queue'
  | 'review'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type EvaluationSubmissionStatus =
  | 'Pending Review'
  | 'In Progress'
  | 'Evaluated'
  | 'Returned for Revision';

export type EvaluationSortOption = 'submitted-desc' | 'due-asc' | 'status';

export interface EvaluationRubricCriterion {
  id: string;
  title: string;
  max: number;
  score: number;
}

export interface EvaluationHistoryEntry {
  id: string;
  label: string;
  dateLabel: string;
  badgeText: string;
  note: string;
}

export interface EvaluationQueueItem {
  id: string;
  studentName: string;
  initials: string;
  studentId: string;
  assignment: string;
  course: string;
  submittedLabel: string;
  submittedOrder: number;
  dueLabel: string;
  dueOrder: number;
  status: EvaluationSubmissionStatus;
  marksLabel: string;
  pdfTitle: string;
  pdfFileName: string;
  pdfSummary: string;
  codeReflectionTitle: string;
  codeReflectionText: string;
  codeSnippet: string;
  archiveFileName: string;
  rubricCriteria: EvaluationRubricCriterion[];
  studentFeedback: string;
  privateNotes: string;
  aiSummary: string;
  aiDraftSuggestion: string;
  history: EvaluationHistoryEntry[];
}

export type InstructorAnalyticsViewState =
  | 'default'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type InstructorAnalyticsDateRange = '7d' | '30d' | '90d' | 'all';

export type InstructorAnalyticsInterval = 'Daily' | 'Weekly' | 'Monthly';

export interface AnalyticsCoursePerformanceRow {
  id: string;
  builderCourseId: string;
  title: string;
  category: string;
  tone: 'primary' | 'secondary';
  enrolled: number;
  active: number;
  completionRate: number;
  avgScorePercent: number;
  engagementLevel: 'High' | 'Moderate' | 'Low';
  status: 'Published' | 'Draft';
  priorDeltaStudents: number;
  priorDeltaCompletion: number;
  progressingCount: number;
  completedCount: number;
  notStartedCount: number;
  moduleCompletion: {
    foundations: number;
    core: number;
    capstone: number;
  };
  scoreDistribution: [number, number, number, number, number];
  completedAttempts: number;
  passRatePercent: number;
  pendingEvaluations: number;
  evaluatedSubmissions: number;
  avgTurnaroundHours: number;
  liveSessionsHosted: number;
}

export interface AnalyticsEngagementPoint {
  label: string;
  activeLearners: number;
  lessonSessions: number;
}

export interface AnalyticsStudentAttentionItem {
  id: string;
  studentName: string;
  course: string;
  progressPercent: number;
  indicatorLabel: string;
  indicatorTone: 'warning' | 'error';
  lastActivityLabel: string;
  actionLabel: string;
  targetRoute: AppRoute;
}

export interface AnalyticsContentInsightItem {
  id: string;
  lessonTitle: string;
  subtitle: string;
  course: string;
  completionPercent: number;
  tone: 'secondary' | 'warning';
}

export interface InstructorAnalyticsPayload {
  courses: AnalyticsCoursePerformanceRow[];
  attentionStudents: AnalyticsStudentAttentionItem[];
  contentInsights: AnalyticsContentInsightItem[];
}

export type LiveClassManagementViewState =
  | 'default'
  | 'calendar'
  | 'schedule'
  | 'details'
  | 'preclass'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type ManagedLiveSessionStatus = 'Live Now' | 'Upcoming' | 'Completed' | 'Cancelled';

export type LiveCalendarMode = 'Month' | 'Week' | 'Day';

export interface ManagedLiveAttendanceRow {
  id: string;
  studentName: string;
  studentId: string;
  joinedAt: string;
  leftAt: string;
  durationLabel: string;
  status: 'Attended' | 'Not Joined';
}

export interface ManagedLiveSessionRecord {
  id: string;
  classroomSessionId: string;
  title: string;
  course: string;
  moduleLabel: string;
  tone: 'primary' | 'secondary';
  dateIso: string;
  dateLabel: string;
  timeWindowLabel: string;
  timezone: string;
  durationMinutes: number;
  participants: number;
  eligibleCount: number;
  status: ManagedLiveSessionStatus;
  recordingAvailable: boolean;
  enrolledOnly: boolean;
  waitingRoom: boolean;
  allowChatQa: boolean;
  recordWithConsent: boolean;
  attendance: ManagedLiveAttendanceRow[];
}

export interface ScheduleLiveSessionInput {
  title: string;
  course: string;
  moduleLabel: string;
  dateIso: string;
  startTime: string;
  endTime: string;
  timezone: string;
  enrolledOnly: boolean;
  waitingRoom: boolean;
  allowChatQa: boolean;
  recordWithConsent: boolean;
}

export type AdminNavId =
  | 'admin-dashboard'
  | 'user-management'
  | 'institution-management'
  | 'program-management'
  | 'platform-analytics'
  | 'payment-management'
  | 'support-management'
  | 'system-settings'
  | 'audit-logs';

export type AdminDashboardViewState = 'default' | 'loading' | 'empty' | 'error' | 'denied';

export type AdminDateRange = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';

export type AdminGrowthMetric =
  | 'New User Registrations'
  | 'New Course Enrollments'
  | 'Published Courses';

export type AdminGrowthInterval = 'Daily' | 'Weekly' | 'Monthly';

export interface AdminKpiSnapshot {
  totalUsers: number;
  usersDeltaLabel: string;
  activeUsers: number;
  activePctLabel: string;
  totalInstitutions: number;
  pendingInstitutions: number;
  activeInstitutions: number;
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  archivedCourses: number;
  totalEnrollments: number;
  revenueUsd: number;
}

export interface AdminRoleDistributionItem {
  role: string;
  count: number;
  percentLabel: string;
  colorClass: string;
}

export interface AdminGrowthPoint {
  label: string;
  value: number;
}

export interface AdminInstitutionRow {
  id: string;
  name: string;
  type: 'University' | 'College' | 'Enterprise' | 'Bootcamp';
  usersCount: number;
  coursesCount: number;
  status: 'Active' | 'Pending' | 'Suspended';
  domain: string;
  submittedLabel: string;
}

export interface AdminAlertItem {
  id: string;
  title: string;
  subtitle: string;
  severity: 'Warning' | 'Critical';
  targetNav: AdminNavId;
  actionLabel: string;
}

export interface AdminPlatformActivityItem {
  id: string;
  message: string;
  timeAgo: string;
  category: string;
}

export interface AdminSystemHealthItem {
  id: string;
  service: string;
  status: 'Operational' | 'Degraded';
}

export interface AdminAuditLogItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface AdminDashboardPayload {
  updatedLabel: string;
  kpisByRange: Record<AdminDateRange, AdminKpiSnapshot>;
  roleDistribution: AdminRoleDistributionItem[];
  growthSeries: Record<AdminGrowthMetric, Record<AdminGrowthInterval, AdminGrowthPoint[]>>;
  institutions: AdminInstitutionRow[];
  courseProgramSummary: {
    published: number;
    drafts: number;
    pendingApproval: number;
    activePrograms: number;
  };
  alerts: AdminAlertItem[];
  recentActivity: AdminPlatformActivityItem[];
  systemHealth: AdminSystemHealthItem[];
  auditLogs: AdminAuditLogItem[];
}

export type AdminManagedUserRole =
  | 'Student'
  | 'Instructor'
  | 'Institution Admin'
  | 'Platform Admin';

export type AdminManagedUserVerification = 'Verified' | 'Pending';

export type AdminManagedUserStatus = 'Active' | 'Suspended' | 'Inactive';

export type AdminUserTabId =
  | 'all'
  | 'Student'
  | 'Instructor'
  | 'Institution Admin'
  | 'Platform Admin'
  | 'Pending';

export type AdminUserWorkspaceView =
  | 'default'
  | 'add'
  | 'profile'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export interface AdminManagedUserRecord {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: AdminManagedUserRole;
  institution: string;
  verification: AdminManagedUserVerification;
  status: AdminManagedUserStatus;
  scopeSummary: string;
  lastSignInLabel: string;
  auditSummary: string;
  suspendedReason?: string;
}

export interface AdminUserOverviewMetrics {
  totalUsers: number;
  students: number;
  instructors: number;
  institutionAdmins: number;
  activeUsers: number;
  pendingVerification: number;
}

export interface CreateAdminUserInput {
  name: string;
  email: string;
  role: AdminManagedUserRole;
  institution: string;
  sendInvite: boolean;
}

export type AdminInstitutionCategory = 'University' | 'College' | 'Academy' | 'Enterprise';

export type AdminManagedInstitutionStatus = 'Active' | 'Pending' | 'Suspended' | 'Inactive';

export type AdminInstitutionTabId = 'all' | 'Active' | 'Pending' | 'Suspended' | 'Inactive';

export type AdminInstitutionWorkspaceView =
  | 'default'
  | 'add'
  | 'details'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export interface AdminManagedInstitutionRecord {
  id: string;
  name: string;
  initials: string;
  type: AdminInstitutionCategory;
  location: string;
  domain: string;
  officialEmail: string;
  adminName: string;
  adminEmail: string;
  usersCount: number;
  coursesCount: number;
  programsCount: number;
  status: AdminManagedInstitutionStatus;
  verificationLabel: string;
  auditSummary: string;
  suspendedReason?: string;
}

export interface AdminInstitutionOverviewMetrics {
  totalInstitutions: number;
  activeInstitutions: number;
  pendingApproval: number;
  suspended: number;
  associatedUsers: number;
  institutionalCourses: number;
}

export interface CreateAdminInstitutionInput {
  name: string;
  type: AdminInstitutionCategory;
  officialEmail: string;
  location: string;
  adminName: string;
  adminEmail: string;
}

export type AdminProgramStatus = 'Active' | 'Draft' | 'Pending Review' | 'Archived' | 'Suspended';

export type AdminProgramCategory =
  | 'Computer Science & AI'
  | 'Data Engineering'
  | 'Product & Leadership'
  | 'Cybersecurity';

export type AdminProgramLevel =
  | 'Graduate'
  | 'Undergraduate'
  | 'Professional Certificate'
  | 'Bootcamp';

export type AdminProgramDeliveryMode =
  | 'Hybrid Cohort'
  | 'Self-Paced Online'
  | 'Live Virtual';

export type AdminProgramSortBy = 'updated' | 'alpha' | 'enrolled';

export type AdminProgramTabId = 'all' | 'Active' | 'Draft' | 'Pending Review' | 'Archived';

export type AdminProgramWorkspaceView =
  | 'default'
  | 'create'
  | 'details'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type AdminProgramDetailTabId =
  | 'overview'
  | 'curriculum'
  | 'courses'
  | 'enrollments'
  | 'instructors'
  | 'activity';

export interface AdminProgramCourseItem {
  id: string;
  code: string;
  title: string;
  term: string;
  category: string;
  duration: string;
  instructor: string;
  requirement: 'Required' | 'Elective';
  status: 'Active' | 'Draft';
}

export interface AdminProgramActivityEntry {
  id: string;
  summary: string;
  actor: string;
  date: string;
  reason?: string;
}

export interface AdminManagedProgramRecord {
  id: string;
  name: string;
  initials: string;
  institution: string;
  institutionCode: string;
  category: AdminProgramCategory;
  level: AdminProgramLevel;
  deliveryMode: AdminProgramDeliveryMode;
  duration: string;
  language: string;
  targetAudience: string;
  description: string;
  objectives: string;
  maxCapacity: number;
  requireInstitutionApproval: boolean;
  visibleInCatalog: boolean;
  coursesCount: number;
  enrollmentsCount: number;
  activeLearnersCount: number;
  completedLearnersCount: number;
  status: AdminProgramStatus;
  updatedAt: string;
  updatedOrder: number;
  linkedCourses: AdminProgramCourseItem[];
  instructorsSummary: string;
  activityHistory: AdminProgramActivityEntry[];
}

export interface AdminProgramOverviewMetrics {
  totalPrograms: number;
  activePrograms: number;
  draftPrograms: number;
  pendingReview: number;
  archivedPrograms: number;
  associatedInstitutions: number;
  totalEnrollments: number;
}

export interface CreateAdminProgramInput {
  name: string;
  code: string;
  category: AdminProgramCategory;
  level: AdminProgramLevel;
  targetAudience: string;
  description: string;
  institution: string;
  duration: string;
  deliveryMode: AdminProgramDeliveryMode;
  language: string;
  maxCapacity: number;
  requireInstitutionApproval: boolean;
  visibleInCatalog: boolean;
  selectedCourseIds: string[];
  saveAsDraft?: boolean;
}

export type PlatformAnalyticsWorkspaceView =
  | 'default'
  | 'partial'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type PlatformAnalyticsDateRange = 'today' | '7d' | '30d' | '90d' | '12m' | 'custom';

export type PlatformAnalyticsRoleFilter =
  | 'all'
  | 'Students'
  | 'Instructors'
  | 'Institution Admins';

export type PlatformAnalyticsInstSortBy = 'users' | 'courses' | 'enrollments';

export type PlatformAnalyticsReportType =
  | 'Platform Overview Report'
  | 'User Engagement Report'
  | 'Institutional Performance Report'
  | 'Course Performance Report'
  | 'Enrollment Report';

export type PlatformAnalyticsExportFormat = 'CSV' | 'XLSX' | 'PDF';

export interface PlatformGrowthSeriesPoint {
  weekLabel: string;
  newUsers: number;
  newEnrollments: number;
  coursePublications: number;
}

export interface PlatformInstitutionPerfRecord {
  name: string;
  type: string;
  usersCount: number;
  programsCount: number;
  coursesCount: number;
  enrollmentsCount: number;
  completionRate: number;
  status: 'Active' | 'Pending';
}

export interface PlatformCoursePerfRecord {
  title: string;
  institution: string;
  instructor: string;
  category: string;
  enrollmentsCount: number;
  completionRate: number;
  avgScore: number;
}

export interface PlatformAnalyticsReportRecord {
  id: string;
  reportType: PlatformAnalyticsReportType;
  format: PlatformAnalyticsExportFormat;
  filename: string;
  generatedAt: string;
  generatedBy: string;
}

export interface PlatformAnalyticsSnapshot {
  dateRange: PlatformAnalyticsDateRange;
  periodLabel: string;
  refreshedLabel: string;
  totalUsers: number;
  usersDeltaLabel: string;
  activeUsers: number;
  totalInstitutions: number;
  activeInstitutions: number;
  pendingInstitutions: number;
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  totalEnrollments: number;
  enrollmentsDeltaLabel: string;
  completionRate: number;
  growthSeries: PlatformGrowthSeriesPoint[];
  growthSummary: {
    registrations: string;
    onboarding: string;
    publications: string;
    enrollments: string;
  };
  roleDistribution: { label: string; pct: number; tone: 'primary' | 'secondary' | 'highlight' | 'muted' }[];
  activityWindows: {
    dau: number;
    wau: number;
    mau: number;
    verifiedPct: number;
    pendingPct: number;
  };
  engagementTiers: {
    label: string;
    pct: number;
    tone: 'secondary' | 'primary' | 'highlight';
  }[];
  institutions: PlatformInstitutionPerfRecord[];
  courses: PlatformCoursePerfRecord[];
  learningActivity: {
    lessonsCompleted: number;
    assessmentAttempts: number;
    evaluatedSubmissions: number;
    avgReleasedScore: number;
    activeEnrollments: number;
    completedEnrollments: number;
    pendingEnrollments: number;
  };
  operations: {
    status: 'Operational' | 'Unavailable';
    apiVolume24h: string;
    avgResponseMs: string;
    jobSuccessRate: string;
    storageUsed: string;
  };
  recentExports: PlatformAnalyticsReportRecord[];
}

export type AdminPaymentWorkspaceView =
  | 'default'
  | 'details'
  | 'refunds'
  | 'invoices'
  | 'gateways'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type AdminTransactionStatus = 'Successful' | 'Pending' | 'Failed' | 'Refunded';

export type AdminPaymentMethod = 'Card' | 'Digital Wallet' | 'Bank Transfer';

export type AdminPaymentTabId = 'all' | 'Successful' | 'Pending' | 'Failed' | 'Refunded';

export type AdminPaymentSortBy = 'newest' | 'highest' | 'lowest';

export type AdminPaymentDateRange = '30d' | '7d' | '90d' | '12m';

export type AdminFinancialReportType =
  | 'Revenue Report'
  | 'Transaction Report'
  | 'Refund Report'
  | 'Invoice Report';

export interface AdminManagedTransactionRecord {
  id: string;
  customerName: string;
  customerId: string;
  customerEmail: string;
  institution: string;
  description: string;
  subtotalUsd: number;
  discountUsd: number;
  taxUsd: number;
  amountUsd: number;
  gatewayFeeUsd: number;
  netSettlementUsd: number;
  method: AdminPaymentMethod;
  methodDetail: string;
  invoiceId: string;
  date: string;
  orderRank: number;
  status: AdminTransactionStatus;
  timeline: { label: string; timestamp: string }[];
}

export interface AdminManagedRefundRecord {
  id: string;
  transactionId: string;
  customerName: string;
  amountUsd: number;
  refundableUsd: number;
  reason: string;
  requestedAt: string;
  status: 'Under Review' | 'Submitted' | 'Refunded' | 'Declined';
}

export interface AdminManagedInvoiceRecord {
  id: string;
  transactionId: string;
  customerName: string;
  purchaseTitle: string;
  amountUsd: number;
  issueDate: string;
  status: 'Paid' | 'Pending' | 'Refunded';
}

export interface AdminGatewayChannelStatus {
  id: string;
  name: string;
  badgeLabel: string;
  badgeTone: 'success' | 'warning';
  description: string;
  summaryLine: string;
}

export interface AdminPaymentOverviewMetrics {
  netRevenueUsd: number;
  grossCollectedUsd: number;
  processedRefundsUsd: number;
  gatewayFeesUsd: number;
  totalTransactionsCount: number;
  successfulCount: number;
  pendingCount: number;
  pendingVolumeUsd: number;
  failedCount: number;
  refundsCount: number;
  avgTransactionUsd: number;
}

export interface AdminPaymentWorkspacePayload {
  transactions: AdminManagedTransactionRecord[];
  refunds: AdminManagedRefundRecord[];
  invoices: AdminManagedInvoiceRecord[];
  gateways: AdminGatewayChannelStatus[];
}

export type AdminSupportWorkspaceView =
  | 'default'
  | 'details'
  | 'create'
  | 'team'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type AdminSupportTicketStatus =
  | 'New'
  | 'Open'
  | 'In Progress'
  | 'Waiting for User'
  | 'Escalated'
  | 'Resolved';

export type AdminSupportTicketPriority = 'Urgent' | 'High' | 'Normal' | 'Low';

export type AdminSupportTicketCategory =
  | 'Account & Auth'
  | 'Courses & Learning'
  | 'Payments & Billing'
  | 'Technical Issues'
  | 'Live Classroom';

export type AdminSupportTabId = 'all' | AdminSupportTicketStatus;

export type AdminSupportMessageKind = 'requester' | 'internal' | 'public' | 'audit';

export interface AdminSupportTicketMessage {
  id: string;
  kind: AdminSupportMessageKind;
  authorLabel: string;
  timestamp: string;
  body: string;
}

export interface AdminManagedSupportTicketRecord {
  id: string;
  subject: string;
  requesterName: string;
  requesterRole: string;
  requesterInitials: string;
  requesterEmail: string;
  institution: string;
  category: AdminSupportTicketCategory;
  priority: AdminSupportTicketPriority;
  assignedAgent: string;
  status: AdminSupportTicketStatus;
  createdAtLabel: string;
  orderRank: number;
  messages: AdminSupportTicketMessage[];
}

export interface AdminSupportAgentMetric {
  id: string;
  name: string;
  roleTitle: string;
  assignedCount: number;
  openCount: number;
  resolvedCount: number;
  avgFirstResponseLabel: string;
  avgResolutionLabel: string;
  slaCompliancePct: number;
}

export interface AdminSupportOverviewMetrics {
  totalTickets: number;
  openTickets: number;
  unassignedTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  resolutionRatePct: number;
  avgResolutionLabel: string;
  unreadRequestsCount: number;
  tabCounts: Record<AdminSupportTabId, number>;
}

export interface AdminSupportWorkspacePayload {
  tickets: AdminManagedSupportTicketRecord[];
  agents: AdminSupportAgentMetric[];
}

export interface CreateSupportTicketInput {
  requesterAccount: string;
  category: AdminSupportTicketCategory;
  priority?: AdminSupportTicketPriority;
  subject: string;
  description: string;
  institution?: string;
}

export type AdminSystemSettingsView = 'default' | 'history' | 'loading' | 'error' | 'denied';

export type AdminSystemSettingsCategory =
  | 'general'
  | 'preferences'
  | 'security'
  | 'roles'
  | 'notifications'
  | 'email'
  | 'integrations'
  | 'branding'
  | 'localization'
  | 'ai'
  | 'storage'
  | 'maintenance';

export type AdminPlatformAvailabilityStatus =
  | 'Operational — Open Registration'
  | 'Operational — Invite Only'
  | 'Scheduled Maintenance';

export interface AdminSystemSettingsConfig {
  platformName: string;
  platformUrl: string;
  supportEmail: string;
  platformStatus: AdminPlatformAvailabilityStatus;
  platformDescription: string;
  allowNewRegistrations: boolean;
  requireInstitutionApproval: boolean;
  requireCourseApproval: boolean;
  minPasswordLength: number;
  idleSessionTimeoutMin: number;
  requireEmailVerification: boolean;
  enforceAdminMfa: boolean;
  loginRateLimitLockout: boolean;
  inAppNotificationsEnabled: boolean;
  transactionalEmailEnabled: boolean;
  senderName: string;
  senderEmail: string;
  defaultLanguage: string;
  defaultTimezone: string;
  aiAssistantEnabled: boolean;
  maxUploadSizeMb: number;
  submissionRetentionDays: number;
  maintenanceWindowNote: string;
}

export interface AdminSystemConfigHistoryEntry {
  id: string;
  item: string;
  previousValue: string;
  newValue: string;
  updatedBy: string;
  timestamp: string;
  result: 'Applied';
}

export interface AdminSystemSettingsPayload {
  environment: 'Production';
  lastUpdatedLabel: string;
  config: AdminSystemSettingsConfig;
  history: AdminSystemConfigHistoryEntry[];
}

export type AdminAuditLogsView =
  | 'default'
  | 'security'
  | 'config'
  | 'policies'
  | 'empty'
  | 'loading'
  | 'error'
  | 'denied';

export type AdminAuditCategory =
  | 'Authentication'
  | 'User Management'
  | 'Program & Course'
  | 'Payment'
  | 'System Config';

export type AdminAuditCategoryTab = 'all' | AdminAuditCategory;

export type AdminAuditResult = 'Success' | 'Failed' | 'Denied';

export type AdminAuditSeverity = 'Informational' | 'Warning' | 'High' | 'Critical';

export type AdminAuditDateRange = '30d' | 'today' | '7d' | '90d';

export type AdminAuditExportFormat = 'CSV' | 'XLSX' | 'PDF';

export interface AdminAuditChangeField {
  field: string;
  previous: string;
  current: string;
}

export interface AdminAuditEventRecord {
  id: string;
  timestampLabel: string;
  utcLabel: string;
  dateBuckets: AdminAuditDateRange[];
  actor: string;
  role: string;
  category: AdminAuditCategory;
  action: string;
  target: string;
  result: AdminAuditResult;
  severity: AdminAuditSeverity;
  correlationId: string;
  changes: AdminAuditChangeField[];
}

export interface AdminAuditConfigHistoryRecord {
  id: string;
  setting: string;
  previousValue: string;
  newValue: string;
  updatedBy: string;
  eventId: string;
  timestamp: string;
}

export interface AdminAuditOverviewMetrics {
  totalEvents: number;
  successfulEvents: number;
  failedEvents: number;
  securityEvents: number;
  successRatePct: string;
}

export interface AdminAuditLogsPayload {
  latestLogLabel: string;
  rangeLabel: string;
  events: AdminAuditEventRecord[];
  configHistory: AdminAuditConfigHistoryRecord[];
}
