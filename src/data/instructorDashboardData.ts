import {
  AppRoute,
  InstructorDashboardData,
  InstructorEngagementBar,
  InstructorEngagementRange,
  InstructorNavId,
  InstructorReviewItem,
  UserSession,
} from '../types/edvoskill';

export const INSTRUCTOR_NAV_ITEMS: { id: InstructorNavId; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'courses', label: 'My Courses', icon: 'menu_book' },
  { id: 'course-management', label: 'Course Management', icon: 'folder_managed' },
  { id: 'course-builder', label: 'Course Builder', icon: 'add_box' },
  { id: 'students', label: 'Students', icon: 'groups' },
  { id: 'assessment-builder', label: 'Assessment Builder', icon: 'quiz' },
  { id: 'assignments', label: 'Assignments', icon: 'assignment' },
  { id: 'evaluation', label: 'Evaluation Workspace', icon: 'rate_review' },
  { id: 'analytics', label: 'Instructor Analytics', icon: 'analytics' },
  { id: 'live-classes', label: 'Live Class Management', icon: 'videocam' },
];

export const INITIAL_INSTRUCTOR_DASHBOARD: InstructorDashboardData = {
  totalCoursesLabel: '4',
  coursesBreakdownLabel: '3 Published • 1 Draft',
  totalStudentsCount: 148,
  pendingAssignmentsCount: 4,
  pendingAssessmentsCount: 3,
  averageRating: 4.8,
  verifiedReviewsCount: 92,
  courses: [
    {
      id: 'inst-full-stack-web',
      category: 'Web Engineering',
      tone: 'secondary',
      status: 'Published',
      title: 'Full-Stack Web Engineering',
      enrolledCount: 64,
      updatedLabel: 'Updated Dec 4, 2026',
      primaryActionLabel: 'Edit Course',
      secondaryActionLabel: 'Manage Students',
    },
    {
      id: 'inst-ai-agents',
      category: 'Artificial Intelligence',
      tone: 'primary',
      status: 'Published',
      title: 'AI Agents & Prompt Systems',
      enrolledCount: 52,
      updatedLabel: 'Updated Dec 2, 2026',
      primaryActionLabel: 'Edit Course',
      secondaryActionLabel: 'Manage Students',
    },
    {
      id: 'inst-ts-system-design',
      category: 'Software Architecture',
      tone: 'primary',
      status: 'Draft',
      title: 'TypeScript System Design',
      enrolledCount: 0,
      updatedLabel: 'Updated Nov 29, 2026',
      primaryActionLabel: 'Continue Editing',
      secondaryActionLabel: 'View Course',
    },
  ],
  reviews: [
    {
      id: 'rev-maya-lin',
      studentName: 'Maya Lin',
      status: 'Overdue',
      detail: 'REST API Architecture • Full-Stack Web',
      courseTitle: 'Full-Stack Web Engineering',
      submittedLabel: 'Submitted 2 days ago',
    },
    {
      id: 'rev-liam-patel',
      studentName: 'Liam Patel',
      status: 'Pending',
      detail: 'Tool-Calling Quiz • AI Agents',
      courseTitle: 'AI Agents & Prompt Systems',
      submittedLabel: 'Submitted 4 hours ago',
    },
    {
      id: 'rev-alex-johnson',
      studentName: 'Alex Johnson',
      status: 'Resubmitted',
      detail: 'Module 3 Lab • Full-Stack Web',
      courseTitle: 'Full-Stack Web Engineering',
      submittedLabel: 'Resubmitted 1 hour ago',
    },
  ],
  liveClasses: [
    {
      id: 'live-react-qa',
      statusLabel: 'Scheduled',
      title: 'React State & Architecture Q&A',
      scheduleLabel: 'Dec 7, 2026 • 2:00 PM (60 min) • Full-Stack Web Engineering',
      courseTitle: 'Full-Stack Web Engineering',
    },
    {
      id: 'live-agentic-workshop',
      statusLabel: 'Scheduled',
      title: 'Agentic Tool-Calling Workshop',
      scheduleLabel: 'Dec 9, 2026 • 11:00 AM (45 min) • AI Agents & Prompt Systems',
      courseTitle: 'AI Agents & Prompt Systems',
    },
  ],
  activities: [
    {
      id: 'inst-act-1',
      icon: 'assignment_turned_in',
      tone: 'warning',
      title: 'Maya Lin submitted Module 4 Project',
      meta: 'Full-Stack Web Engineering • 12m ago',
      actionLabel: 'View',
    },
    {
      id: 'inst-act-2',
      icon: 'person_add',
      tone: 'secondary',
      title: '3 new students enrolled in AI Agents & Prompt Systems',
      meta: 'AI Agents & Prompt Systems • 1h ago',
      actionLabel: 'View',
    },
    {
      id: 'inst-act-3',
      icon: 'forum',
      tone: 'highlight',
      title: 'New discussion question posted in Lesson 5',
      meta: 'Full-Stack Web Engineering • 3h ago',
      actionLabel: 'Reply',
    },
  ],
  notifications: [
    {
      id: 'inst-notif-1',
      title: 'New assignment submission',
      detail: 'Maya Lin submitted Module 4 Project • 12m ago',
      unread: true,
    },
    {
      id: 'inst-notif-2',
      title: 'Live session reminder',
      detail: 'React Architecture Q&A starts tomorrow at 2:00 PM',
      unread: true,
    },
  ],
};

const ENGAGEMENT_SERIES: Record<
  InstructorEngagementRange,
  { bars: InstructorEngagementBar[]; summarySr: string }
> = {
  '7d': {
    bars: [
      { label: 'Mon', completions: 42, heightPercent: 55, accent: 'primary' },
      { label: 'Tue', completions: 58, heightPercent: 72, accent: 'primary' },
      { label: 'Wed', completions: 51, heightPercent: 64, accent: 'primary' },
      { label: 'Thu', completions: 71, heightPercent: 88, accent: 'secondary' },
      { label: 'Fri', completions: 62, heightPercent: 76, accent: 'primary' },
      { label: 'Sat', completions: 34, heightPercent: 42, accent: 'muted' },
      { label: 'Sun', completions: 39, heightPercent: 48, accent: 'muted' },
    ],
    summarySr:
      'Weekly lesson completions peaked on Thursday with 71 completions and totaled 357 completions across the last 7 days.',
  },
  '30d': {
    bars: [
      { label: 'W1', completions: 245, heightPercent: 62, accent: 'primary' },
      { label: 'W2', completions: 298, heightPercent: 75, accent: 'primary' },
      { label: 'W3', completions: 334, heightPercent: 84, accent: 'primary' },
      { label: 'W4', completions: 392, heightPercent: 94, accent: 'secondary' },
      { label: 'Avg', completions: 317, heightPercent: 78, accent: 'primary' },
      { label: 'Peak', completions: 392, heightPercent: 94, accent: 'secondary' },
      { label: 'Low', completions: 210, heightPercent: 52, accent: 'muted' },
    ],
    summarySr:
      '30-day lesson completions reached 1,269 across all cohorts with Week 4 peaking at 392 completions.',
  },
  '90d': {
    bars: [
      { label: 'Sep', completions: 680, heightPercent: 58, accent: 'muted' },
      { label: 'Oct', completions: 940, heightPercent: 78, accent: 'primary' },
      { label: 'Nov', completions: 1120, heightPercent: 90, accent: 'secondary' },
      { label: 'Dec*', completions: 510, heightPercent: 48, accent: 'primary' },
      { label: 'Web', completions: 1380, heightPercent: 86, accent: 'primary' },
      { label: 'AI', completions: 1180, heightPercent: 76, accent: 'secondary' },
      { label: 'Arch', completions: 690, heightPercent: 54, accent: 'muted' },
    ],
    summarySr:
      '90-day cohort completions totaled 3,250 across Fall cohorts, led by November with 1,120 completions.',
  },
};

export function canAccessInstructorDashboard(session: UserSession | null): boolean {
  return Boolean(session && session.role === 'instructor');
}

export function getPostLoginRoute(session: UserSession | null): AppRoute {
  if (session?.role === 'instructor') {
    return '/instructor-dashboard';
  }
  if (session?.role === 'institution') {
    return '/admin-dashboard';
  }
  return '/dashboard';
}

export function resolveEngagementSeries(range: InstructorEngagementRange) {
  return ENGAGEMENT_SERIES[range];
}

export function filterInstructorItems(data: InstructorDashboardData, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      courses: data.courses,
      reviews: data.reviews,
      liveClasses: data.liveClasses,
    };
  }

  return {
    courses: data.courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
    ),
    reviews: data.reviews.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    ),
    liveClasses: data.liveClasses.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.courseTitle.toLowerCase().includes(q) ||
        l.scheduleLabel.toLowerCase().includes(q)
    ),
  };
}

export function markSubmissionReviewed(
  reviews: InstructorReviewItem[],
  reviewId: string
): InstructorReviewItem[] {
  return reviews.map((item) =>
    item.id === reviewId ? { ...item, status: 'Reviewed' as const } : item
  );
}

export function countPendingReviews(reviews: InstructorReviewItem[]): number {
  return reviews.filter((r) => r.status !== 'Reviewed').length;
}
