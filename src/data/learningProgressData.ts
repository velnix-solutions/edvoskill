import {
  ProgressAchievementItem,
  ProgressActivityPoint,
  ProgressAssessmentRecord,
  ProgressConsistencyCell,
  ProgressCourseCardItem,
  ProgressDateRange,
  ProgressGranularity,
  ProgressNextStepItem,
  ProgressSkillIndicator,
} from '../types/edvoskill';

export interface DateRangeMetrics {
  range: ProgressDateRange;
  label: string;
  hoursText: string;
  hoursValue: number;
  subtitle: string;
  activeDays: number;
  sessionsCount: number;
}

export const DATE_RANGE_OPTIONS: { id: ProgressDateRange; label: string }[] = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
];

export const DATE_RANGE_METRICS: Record<ProgressDateRange, DateRangeMetrics> = {
  '7d': {
    range: '7d',
    label: 'Last 7 Days',
    hoursText: '7.0 hrs',
    hoursValue: 7.0,
    subtitle: 'Recorded in Last 7 Days',
    activeDays: 5,
    sessionsCount: 7,
  },
  '30d': {
    range: '30d',
    label: 'Last 30 Days',
    hoursText: '28.5 hrs',
    hoursValue: 28.5,
    subtitle: 'Recorded in Last 30 Days',
    activeDays: 18,
    sessionsCount: 24,
  },
  '90d': {
    range: '90d',
    label: 'Last 90 Days',
    hoursText: '74.2 hrs',
    hoursValue: 74.2,
    subtitle: 'Recorded in Last 90 Days',
    activeDays: 52,
    sessionsCount: 68,
  },
  all: {
    range: 'all',
    label: 'All Time',
    hoursText: '112.0 hrs',
    hoursValue: 112.0,
    subtitle: 'All recorded learning time',
    activeDays: 79,
    sessionsCount: 104,
  },
};

export interface ActivitySeriesConfig {
  subtitle: string;
  yMax: number;
  yTicks: number[];
  points: ProgressActivityPoint[];
}

export const ACTIVITY_SERIES_BY_GRANULARITY: Record<ProgressGranularity, ActivitySeriesConfig> = {
  daily: {
    subtitle: 'Daily recorded study hours across active sessions.',
    yMax: 3,
    yTicks: [3, 2, 1, 0],
    points: [
      { label: 'Mon', hours: 0.7 },
      { label: 'Tue', hours: 1.4 },
      { label: 'Wed', hours: 1.0 },
      { label: 'Thu', hours: 2.2 },
      { label: 'Fri', hours: 1.7 },
      { label: 'Sat', hours: 2.5 },
      { label: 'Sun', hours: 1.9 },
    ],
  },
  weekly: {
    subtitle: 'Weekly study totals across the current semester.',
    yMax: 12,
    yTicks: [12, 8, 4, 0],
    points: [
      { label: 'Wk 1', hours: 4.0 },
      { label: 'Wk 2', hours: 6.8 },
      { label: 'Wk 3', hours: 6.0 },
      { label: 'Wk 4', hours: 9.6 },
      { label: 'Wk 5', hours: 8.4 },
      { label: 'Wk 6', hours: 10.8 },
      { label: 'Wk 7', hours: 9.2 },
    ],
  },
  monthly: {
    subtitle: 'Monthly cumulative study hours across enrolled tracks.',
    yMax: 36,
    yTicks: [36, 24, 12, 0],
    points: [
      { label: 'Jun', hours: 4.8 },
      { label: 'Jul', hours: 9.6 },
      { label: 'Aug', hours: 15.6 },
      { label: 'Sep', hours: 21.6 },
      { label: 'Oct', hours: 26.4 },
      { label: 'Nov', hours: 31.2 },
      { label: 'Dec', hours: 33.6 },
    ],
  },
};

export const PROGRESS_COURSES: ProgressCourseCardItem[] = [
  {
    id: 'prog-python',
    courseDetailId: 'python-data-science',
    category: 'Data Science',
    tone: 'secondary',
    title: 'Introduction to Python Programming',
    completedLessons: 18,
    totalLessons: 24,
    lastActiveLabel: 'Last active Dec 5, 2026',
    ctaLabel: 'Continue Learning',
  },
  {
    id: 'prog-db',
    courseDetailId: 'full-stack-web',
    category: 'Database Systems',
    tone: 'primary',
    title: 'Database Management Systems',
    completedLessons: 9,
    totalLessons: 14,
    lastActiveLabel: 'Last active Dec 6, 2026',
    ctaLabel: 'Continue Learning',
  },
  {
    id: 'prog-ml',
    courseDetailId: 'intro-machine-learning',
    category: 'Artificial Intelligence',
    tone: 'primary',
    title: 'Machine Learning Fundamentals',
    completedLessons: 7,
    totalLessons: 20,
    lastActiveLabel: 'Last active Dec 2, 2026',
    ctaLabel: 'Continue Learning',
  },
  {
    id: 'prog-se',
    courseDetailId: 'typescript-architecture',
    category: 'Software Engineering',
    tone: 'secondary',
    title: 'Software Engineering Principles',
    completedLessons: 12,
    totalLessons: 12,
    lastActiveLabel: 'Completed Nov 28, 2026',
    completed: true,
    ctaLabel: 'Review Course',
  },
];

export const PROGRESS_ASSESSMENTS: ProgressAssessmentRecord[] = [
  {
    id: 'pa-python',
    title: 'Python Basics Quiz',
    courseName: 'Python Programming',
    scorePercent: 85,
    statusLabel: 'Graded',
    quizId: 'python-weekly-quiz',
  },
  {
    id: 'pa-db',
    title: 'Database Quiz',
    courseName: 'Database Systems',
    scorePercent: 92,
    statusLabel: 'Graded',
    quizId: 'database-fundamentals-quiz-01',
  },
  {
    id: 'pa-se',
    title: 'Software Engineering Test',
    courseName: 'Software Engineering',
    scorePercent: null,
    statusLabel: 'Under Review',
    quizId: 'frontend-architecture-quiz',
  },
];

export const PROGRESS_SKILLS: ProgressSkillIndicator[] = [
  {
    id: 'sk-prog',
    label: 'Programming Fundamentals',
    percent: 75,
    barToneClass: 'bg-primary',
  },
  {
    id: 'sk-db',
    label: 'Database Management',
    percent: 64,
    barToneClass: 'bg-secondary',
  },
  {
    id: 'sk-se',
    label: 'Software Design',
    percent: 100,
    barToneClass: 'bg-success',
  },
  {
    id: 'sk-data',
    label: 'Data Analysis',
    percent: 35,
    barToneClass: 'bg-highlight',
  },
];

export const PROGRESS_CONSISTENCY_HEATMAP: ProgressConsistencyCell[] = [
  { id: 'c1', dayLabel: 'Nov 23', hours: 1.0, level: 1 },
  { id: 'c2', dayLabel: 'Nov 24', hours: 2.5, level: 3 },
  { id: 'c3', dayLabel: 'Nov 25', hours: 0, level: 0 },
  { id: 'c4', dayLabel: 'Nov 26', hours: 1.8, level: 2 },
  { id: 'c5', dayLabel: 'Nov 27', hours: 2.0, level: 4 },
  { id: 'c6', dayLabel: 'Nov 28', hours: 2.8, level: 3 },
  { id: 'c7', dayLabel: 'Nov 29', hours: 0.8, level: 1 },
  { id: 'c8', dayLabel: 'Nov 30', hours: 1.6, level: 2 },
  { id: 'c9', dayLabel: 'Dec 1', hours: 0, level: 0 },
  { id: 'c10', dayLabel: 'Dec 2', hours: 2.2, level: 3 },
  { id: 'c11', dayLabel: 'Dec 3', hours: 1.5, level: 2 },
  { id: 'c12', dayLabel: 'Dec 4', hours: 2.1, level: 4 },
  { id: 'c13', dayLabel: 'Dec 5', hours: 0, level: 0 },
  { id: 'c14', dayLabel: 'Dec 6', hours: 0.9, level: 1 },
];

export const PROGRESS_ACHIEVEMENTS: ProgressAchievementItem[] = [
  {
    id: 'ach-first-course',
    icon: 'workspace_premium',
    tone: 'secondary',
    title: 'First Course Completed',
    earnedLabel: 'Earned Nov 28, 2026',
  },
  {
    id: 'ach-assessment',
    icon: 'star',
    tone: 'primary',
    title: 'Assessment Excellence',
    earnedLabel: 'Earned Dec 4, 2026',
  },
];

export const PROGRESS_NEXT_STEPS: ProgressNextStepItem[] = [
  {
    id: 'ns-python',
    title: 'Finish Python Module 04',
    description: '6 lessons remaining to complete your Python course.',
    ctaLabel: 'Resume',
    ctaTone: 'primary',
    targetRoute: '/learn',
    courseId: 'python-data-science',
  },
  {
    id: 'ns-db-ai',
    title: 'Review Database Normalization',
    description: 'Practice 1NF–3NF examples with your AI Assistant.',
    ctaLabel: 'Open AI Assistant',
    ctaTone: 'neutral',
    targetRoute: '/ai-assistant',
    courseId: 'full-stack-web',
  },
  {
    id: 'ns-goal',
    title: 'Complete Weekly Goal',
    description: '3 hours left to reach your 10-hour weekly target.',
    ctaLabel: 'Start Session',
    ctaTone: 'secondary',
    targetRoute: '/learn',
    courseId: 'intro-machine-learning',
  },
];

export function computeOverallLessonTotals(courses: ProgressCourseCardItem[]): {
  completedLessons: number;
  totalLessons: number;
  percent: number;
} {
  if (courses.length === 0) {
    return { completedLessons: 0, totalLessons: 0, percent: 0 };
  }
  const completedLessons = courses.reduce((sum, c) => sum + c.completedLessons, 0);
  const totalLessons = courses.reduce((sum, c) => sum + c.totalLessons, 0);
  const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  return { completedLessons, totalLessons, percent };
}

export function computeAverageAssessmentScore(records: ProgressAssessmentRecord[]): {
  averagePercent: number;
  gradedCount: number;
} {
  const graded = records.filter((r) => typeof r.scorePercent === 'number');
  if (graded.length === 0) {
    return { averagePercent: 0, gradedCount: 0 };
  }
  const sum = graded.reduce((acc, r) => acc + (r.scorePercent || 0), 0);
  return {
    averagePercent: Math.round((sum / graded.length) * 10) / 10,
    gradedCount: graded.length,
  };
}

export function buildActivitySvgGeometry(
  points: ProgressActivityPoint[],
  yMax: number,
  options: { leftX?: number; rightX?: number; topY?: number; bottomY?: number } = {}
): {
  coords: { x: number; y: number; label: string; hours: number }[];
  linePath: string;
  areaPath: string;
} {
  const leftX = options.leftX ?? 60;
  const rightX = options.rightX ?? 690;
  const topY = options.topY ?? 30;
  const bottomY = options.bottomY ?? 180;
  const safeMax = Math.max(1, yMax);
  const spanX = points.length > 1 ? (rightX - leftX) / (points.length - 1) : 0;

  const coords = points.map((pt, idx) => {
    const x = Math.round(leftX + idx * spanX);
    const ratio = Math.max(0, Math.min(1, pt.hours / safeMax));
    const y = Math.round(bottomY - ratio * (bottomY - topY));
    return { x, y, label: pt.label, hours: pt.hours };
  });

  if (coords.length === 0) {
    return { coords: [], linePath: '', areaPath: '' };
  }

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`)
    .join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x},${bottomY} L${coords[0].x},${bottomY} Z`;

  return { coords, linePath, areaPath };
}
