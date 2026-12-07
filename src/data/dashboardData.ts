import {
  ActivityLogItem,
  DashboardCourse,
  DashboardTask,
  LiveClassSession,
  RecommendedCourse,
  UserDashboardState,
  WeeklyStudyBar,
} from '../types/edvoskill';

export const DASHBOARD_WEEKLY_BARS: WeeklyStudyBar[] = [
  { day: 'Mon', hours: 0.6, heightPercent: 38, toneClass: 'bg-primary/60' },
  { day: 'Tue', hours: 0.9, heightPercent: 56, toneClass: 'bg-primary/80' },
  { day: 'Wed', hours: 1.4, heightPercent: 88, toneClass: 'bg-secondary' },
  { day: 'Thu', hours: 0.8, heightPercent: 50, toneClass: 'bg-primary' },
  { day: 'Fri', hours: 1.1, heightPercent: 70, toneClass: 'bg-primary/85' },
  { day: 'Sat', hours: 0.5, heightPercent: 32, toneClass: 'bg-secondary/75' },
  { day: 'Sun', hours: 0.4, heightPercent: 24, toneClass: 'bg-highlight/60' },
];

export const INITIAL_DASHBOARD_COURSES: DashboardCourse[] = [
  {
    id: 'full-stack-web',
    category: 'Web Engineering',
    categoryTone: 'primary',
    icon: 'code',
    title: 'Full Stack Web Development',
    instructor: 'Sarah Ahmed',
    completedLessons: 17,
    totalLessons: 25,
    nextLesson: 'Server Actions & Caching',
    accent: 'primary',
  },
  {
    id: 'python-data-science',
    category: 'Data Science',
    categoryTone: 'secondary',
    icon: 'analytics',
    title: 'Python for Data Science',
    instructor: 'Michael Carter',
    completedLessons: 8,
    totalLessons: 19,
    nextLesson: 'DataFrame Joins & Grouping',
    accent: 'secondary',
  },
  {
    id: 'intro-machine-learning',
    category: 'Artificial Intelligence',
    categoryTone: 'primary',
    icon: 'psychology',
    title: 'Introduction to Machine Learning',
    instructor: 'David Wilson',
    completedLessons: 5,
    totalLessons: 20,
    nextLesson: 'Linear Regression Intuition',
    accent: 'primary',
  },
];

export const INITIAL_DASHBOARD_TASKS: DashboardTask[] = [
  {
    id: 'react-assignment-03',
    title: 'React Fundamentals — Assignment 03',
    course: 'Full Stack Web Development',
    dueLabel: 'Due Tomorrow, 11:59 PM',
    status: 'due-soon',
    actionLabel: 'View Assignment',
    kind: 'assignment',
  },
  {
    id: 'python-weekly-quiz',
    title: 'Python for Data Science — Weekly Quiz',
    course: 'Python for Data Science',
    dueLabel: 'Fri, 5:00 PM',
    status: 'upcoming',
    actionLabel: 'Start Quiz',
    kind: 'quiz',
  },
  {
    id: 'ml-project-submission',
    title: 'Machine Learning — Project Submission',
    course: 'Introduction to Machine Learning',
    dueLabel: 'Was due Yesterday',
    status: 'overdue',
    actionLabel: 'View Assignment',
    kind: 'assignment',
  },
];

export const INITIAL_LIVE_CLASSES: LiveClassSession[] = [
  {
    id: 'pandas-workshop',
    statusLabel: 'Starting Soon',
    isLiveSoon: true,
    durationLabel: '60 min',
    title: 'Pandas Data Cleaning Workshop',
    meta: 'Michael Carter · Today, 4:00 – 5:00 PM',
    joinReady: true,
  },
  {
    id: 'api-security-auth',
    statusLabel: 'Scheduled',
    isLiveSoon: false,
    durationLabel: '45 min',
    title: 'API Security & Auth Patterns',
    meta: 'Sarah Ahmed · Thu, 2:00 – 2:45 PM',
    joinReady: false,
  },
];

export const INITIAL_RECENT_ACTIVITY: ActivityLogItem[] = [
  {
    id: 'act-1',
    icon: 'check_circle',
    iconTone: 'secondary',
    title: 'Completed lesson: State Management',
    meta: 'Full Stack Web · 2 hours ago',
  },
  {
    id: 'act-2',
    icon: 'assignment_turned_in',
    iconTone: 'highlight',
    title: 'Submitted NumPy Arrays Lab',
    meta: 'Python for Data Science · Yesterday',
  },
  {
    id: 'act-3',
    icon: 'workspace_premium',
    iconTone: 'secondary',
    title: 'Earned JavaScript Foundations Certificate',
    meta: '3 days ago',
  },
];

export const RECOMMENDED_DASHBOARD_COURSES: RecommendedCourse[] = [
  {
    id: 'docker-kubernetes',
    category: 'Cloud & DevOps',
    categoryTone: 'secondary',
    level: 'Intermediate',
    title: 'Docker & Kubernetes Essentials',
    description: 'Deploy containerized microservices with automated CI/CD pipelines.',
    instructor: 'Elena Rostova',
    duration: '12 hrs',
    totalLessons: 16,
    firstLesson: 'Container Images & Layer Caching',
    syllabus: ['Container Runtimes & Dockerfiles', 'Kubernetes Pods & Deployments', 'Automated CI/CD Rollouts'],
  },
  {
    id: 'prompt-rag-systems',
    category: 'AI Engineering',
    categoryTone: 'primary',
    level: 'Intermediate',
    title: 'Prompt Engineering & RAG Systems',
    description: 'Build retrieval-augmented generation workflows with vector databases.',
    instructor: 'Dr. Arjun Patel',
    duration: '9 hrs',
    totalLessons: 14,
    firstLesson: 'Structured Grounding & Citations',
    syllabus: ['Semantic Chunking & Embeddings', 'Hybrid Vector Retrieval', 'Evaluation & Hallucination Guards'],
  },
  {
    id: 'design-systems-saas',
    category: 'UI/UX Design',
    categoryTone: 'secondary',
    level: 'Beginner',
    title: 'Design Systems for SaaS Products',
    description: 'Architect accessible component tokens and dark-first product interfaces.',
    instructor: 'Maya Lin',
    duration: '8 hrs',
    totalLessons: 12,
    firstLesson: 'Color Tokens & Contrast Scales',
    syllabus: ['Design Token Architecture', 'Accessible Form Primitives', 'Component Documentation'],
  },
];

export const DEFAULT_USER_DASHBOARD_STATE: UserDashboardState = {
  courses: INITIAL_DASHBOARD_COURSES,
  tasks: INITIAL_DASHBOARD_TASKS,
  liveClasses: INITIAL_LIVE_CLASSES,
  activity: INITIAL_RECENT_ACTIVITY,
  weeklyGoalHours: 5.0,
  weeklyCompletedHours: 3.8,
  completedCoursesCount: 4,
  totalLearningHours: 38.5,
  streakDays: 12,
};

export const AI_COPILOT_PROMPTS: { label: string; answer: string }[] = [
  {
    label: 'Explain a difficult concept',
    answer:
      'In React Server Actions, mutations execute securely on the server before revalidating cached route segments—keeping database credentials off the browser while updating UI state in one round trip.',
  },
  {
    label: 'Summarize my lesson',
    answer:
      'Key takeaway from DataFrame Joins & Grouping: use `pd.merge(..., how="left")` to preserve primary learner records, then `.groupby("cohort").agg(...)` with named aggregations for clean column output.',
  },
  {
    label: 'Help me practice',
    answer:
      'Checkpoint question: In Linear Regression, why do we scale features with `StandardScaler` before running Gradient Descent? Because unscaled features create elongated cost contours that slow convergence.',
  },
  {
    label: 'Clarify a course topic',
    answer:
      'Overfitting happens when model variance is too high for the training set size. Check your validation loss curve: if validation loss rises while training loss keeps dropping, apply L2 regularization or early stopping.',
  },
];
