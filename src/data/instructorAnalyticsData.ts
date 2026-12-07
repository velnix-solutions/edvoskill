import {
  AnalyticsContentInsightItem,
  AnalyticsCoursePerformanceRow,
  AnalyticsEngagementPoint,
  AnalyticsStudentAttentionItem,
  InstructorAnalyticsDateRange,
  InstructorAnalyticsInterval,
  InstructorAnalyticsPayload,
} from '../types/edvoskill';

export const ANALYTICS_COURSE_OPTIONS = [
  'Full-Stack TypeScript',
  'Distributed Databases',
  'AI Agents & LLM Systems',
] as const;

export const INITIAL_ANALYTICS_COURSES: AnalyticsCoursePerformanceRow[] = [
  {
    id: 'an-fullstack-ts',
    builderCourseId: 'inst-ts-system-design',
    title: 'Full-Stack TypeScript',
    category: 'Web Engineering',
    tone: 'primary',
    enrolled: 56,
    active: 47,
    completionRate: 79,
    avgScorePercent: 86.4,
    engagementLevel: 'High',
    status: 'Published',
    priorDeltaStudents: 4,
    priorDeltaCompletion: 3.6,
    progressingCount: 31,
    completedCount: 18,
    notStartedCount: 7,
    moduleCompletion: { foundations: 95, core: 76, capstone: 54 },
    scoreDistribution: [38, 42, 18, 5, 2],
    completedAttempts: 105,
    passRatePercent: 93.3,
    pendingEvaluations: 7,
    evaluatedSubmissions: 16,
    avgTurnaroundHours: 16.2,
    liveSessionsHosted: 2,
  },
  {
    id: 'an-distributed-db',
    builderCourseId: 'inst-full-stack-web',
    title: 'Distributed Databases',
    category: 'Systems & Data',
    tone: 'secondary',
    enrolled: 42,
    active: 33,
    completionRate: 72,
    avgScorePercent: 82.1,
    engagementLevel: 'Moderate',
    status: 'Published',
    priorDeltaStudents: 2,
    priorDeltaCompletion: 2.4,
    progressingCount: 23,
    completedCount: 12,
    notStartedCount: 7,
    moduleCompletion: { foundations: 91, core: 68, capstone: 44 },
    scoreDistribution: [24, 31, 18, 6, 4],
    completedAttempts: 83,
    passRatePercent: 88.0,
    pendingEvaluations: 8,
    evaluatedSubmissions: 13,
    avgTurnaroundHours: 19.8,
    liveSessionsHosted: 2,
  },
  {
    id: 'an-ai-agents',
    builderCourseId: 'inst-ai-agents',
    title: 'AI Agents & LLM Systems',
    category: 'Artificial Intelligence',
    tone: 'primary',
    enrolled: 31,
    active: 24,
    completionRate: 68,
    avgScorePercent: 85.2,
    engagementLevel: 'High',
    status: 'Published',
    priorDeltaStudents: 2,
    priorDeltaCompletion: 3.3,
    progressingCount: 17,
    completedCount: 8,
    notStartedCount: 6,
    moduleCompletion: { foundations: 89, core: 67, capstone: 42 },
    scoreDistribution: [20, 23, 12, 3, 2],
    completedAttempts: 60,
    passRatePercent: 91.7,
    pendingEvaluations: 4,
    evaluatedSubmissions: 9,
    avgTurnaroundHours: 19.6,
    liveSessionsHosted: 2,
  },
];

export const INITIAL_ANALYTICS_ATTENTION: AnalyticsStudentAttentionItem[] = [
  {
    id: 'att-lucas-meyer',
    studentName: 'Lucas Meyer',
    course: 'Full-Stack TypeScript',
    progressPercent: 38,
    indicatorLabel: 'No activity in 10 days',
    indicatorTone: 'warning',
    lastActivityLabel: 'Nov 26, 2026',
    actionLabel: 'View Progress',
    targetRoute: '/instructor-students',
  },
  {
    id: 'att-amina-hassan',
    studentName: 'Amina Hassan',
    course: 'Distributed Databases',
    progressPercent: 52,
    indicatorLabel: '1 overdue assignment',
    indicatorTone: 'warning',
    lastActivityLabel: 'Dec 03, 2026',
    actionLabel: 'Review Assignment',
    targetRoute: '/evaluation-workspace',
  },
  {
    id: 'att-devon-brooks',
    studentName: 'Devon Brooks',
    course: 'AI Agents & LLM Systems',
    progressPercent: 44,
    indicatorLabel: '2 quiz retakes below pass threshold',
    indicatorTone: 'error',
    lastActivityLabel: 'Dec 01, 2026',
    actionLabel: 'View Progress',
    targetRoute: '/instructor-students',
  },
];

export const INITIAL_ANALYTICS_INSIGHTS: AnalyticsContentInsightItem[] = [
  {
    id: 'ins-raft',
    lessonTitle: 'Raft Consensus & Leader Election',
    subtitle: 'Most viewed lesson · Distributed Databases',
    course: 'Distributed Databases',
    completionPercent: 94,
    tone: 'secondary',
  },
  {
    id: 'ins-tool-use',
    lessonTitle: 'Tool-Use Schema Validation Lab',
    subtitle: 'Highest drop-off · AI Agents & LLM Systems',
    course: 'AI Agents & LLM Systems',
    completionPercent: 61,
    tone: 'warning',
  },
  {
    id: 'ins-ts-types',
    lessonTitle: 'Discriminated Unions & State Machines',
    subtitle: 'Most rewatched clip · Full-Stack TypeScript',
    course: 'Full-Stack TypeScript',
    completionPercent: 89,
    tone: 'secondary',
  },
];

export const INITIAL_INSTRUCTOR_ANALYTICS_PAYLOAD: InstructorAnalyticsPayload = {
  courses: INITIAL_ANALYTICS_COURSES,
  attentionStudents: INITIAL_ANALYTICS_ATTENTION,
  contentInsights: INITIAL_ANALYTICS_INSIGHTS,
};

const RANGE_MULTIPLIER: Record<
  InstructorAnalyticsDateRange,
  { activityScale: number; submissionScale: number; completionOffset: number }
> = {
  '7d': { activityScale: 0.88, submissionScale: 0.35, completionOffset: -2.4 },
  '30d': { activityScale: 1.0, submissionScale: 1.0, completionOffset: 0 },
  '90d': { activityScale: 1.08, submissionScale: 2.35, completionOffset: 4.1 },
  all: { activityScale: 1.12, submissionScale: 3.1, completionOffset: 6.2 },
};

export function filterAnalyticsCourses(
  courses: AnalyticsCoursePerformanceRow[],
  courseFilter: string,
  searchQuery: string
): AnalyticsCoursePerformanceRow[] {
  const q = searchQuery.trim().toLowerCase();
  return courses.filter((c) => {
    const matchesCourse = courseFilter === 'all' || c.title === courseFilter;
    const matchesQuery =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q);
    return matchesCourse && matchesQuery;
  });
}

export function filterAnalyticsAttentionStudents(
  items: AnalyticsStudentAttentionItem[],
  courseFilter: string,
  searchQuery: string
): AnalyticsStudentAttentionItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    const matchesCourse = courseFilter === 'all' || item.course === courseFilter;
    const matchesQuery =
      !q ||
      item.studentName.toLowerCase().includes(q) ||
      item.course.toLowerCase().includes(q) ||
      item.indicatorLabel.toLowerCase().includes(q);
    return matchesCourse && matchesQuery;
  });
}

export function filterAnalyticsInsights(
  items: AnalyticsContentInsightItem[],
  courseFilter: string,
  searchQuery: string
): AnalyticsContentInsightItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    const matchesCourse = courseFilter === 'all' || item.course === courseFilter;
    const matchesQuery =
      !q ||
      item.lessonTitle.toLowerCase().includes(q) ||
      item.course.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q);
    return matchesCourse && matchesQuery;
  });
}

export interface ComputedAnalyticsSummary {
  totalStudents: number;
  activeStudents: number;
  activeRatePercent: number;
  priorDeltaStudents: number;
  avgCompletionPercent: number;
  priorDeltaCompletion: number;
  avgAssessmentScorePercent: number;
  progressingCount: number;
  completedCount: number;
  notStartedCount: number;
  moduleCompletion: { foundations: number; core: number; capstone: number };
  scoreBands: { label: string; count: number; heightPercent: number; toneClass: string }[];
  completedAttempts: number;
  passRatePercent: number;
  pendingEvaluations: number;
  evaluatedSubmissions: number;
  avgTurnaroundHours: number;
  liveSessionsHosted: number;
  engagementTiers: {
    highlyActiveCount: number;
    highlyActivePct: number;
    moderateCount: number;
    moderatePct: number;
    lowCount: number;
    lowPct: number;
    inactiveCount: number;
    inactivePct: number;
  };
}

export function computeAnalyticsSummary(
  courses: AnalyticsCoursePerformanceRow[],
  range: InstructorAnalyticsDateRange
): ComputedAnalyticsSummary {
  if (courses.length === 0) {
    return {
      totalStudents: 0,
      activeStudents: 0,
      activeRatePercent: 0,
      priorDeltaStudents: 0,
      avgCompletionPercent: 0,
      priorDeltaCompletion: 0,
      avgAssessmentScorePercent: 0,
      progressingCount: 0,
      completedCount: 0,
      notStartedCount: 0,
      moduleCompletion: { foundations: 0, core: 0, capstone: 0 },
      scoreBands: [
        { label: '90–100', count: 0, heightPercent: 0, toneClass: 'bg-primary' },
        { label: '80–89', count: 0, heightPercent: 0, toneClass: 'bg-secondary' },
        { label: '70–79', count: 0, heightPercent: 0, toneClass: 'bg-highlight' },
        { label: '60–69', count: 0, heightPercent: 0, toneClass: 'bg-warning' },
        { label: '<60', count: 0, heightPercent: 0, toneClass: 'bg-error' },
      ],
      completedAttempts: 0,
      passRatePercent: 0,
      pendingEvaluations: 0,
      evaluatedSubmissions: 0,
      avgTurnaroundHours: 0,
      liveSessionsHosted: 0,
      engagementTiers: {
        highlyActiveCount: 0,
        highlyActivePct: 0,
        moderateCount: 0,
        moderatePct: 0,
        lowCount: 0,
        lowPct: 0,
        inactiveCount: 0,
        inactivePct: 0,
      },
    };
  }

  const mult = RANGE_MULTIPLIER[range];
  const totalStudents = courses.reduce((sum, c) => sum + c.enrolled, 0);
  const baseActive = courses.reduce((sum, c) => sum + c.active, 0);
  const activeStudents = Math.min(totalStudents, Math.max(1, Math.round(baseActive * mult.activityScale)));
  const activeRatePercent =
    totalStudents > 0 ? Math.round((activeStudents / totalStudents) * 1000) / 10 : 0;
  const priorDeltaStudents = courses.reduce((sum, c) => sum + c.priorDeltaStudents, 0);

  const weightedCompletion =
    courses.reduce((sum, c) => sum + c.completionRate * c.enrolled, 0) / Math.max(1, totalStudents);
  const avgCompletionPercent = Math.min(
    99,
    Math.max(10, Math.round((weightedCompletion + mult.completionOffset) * 10) / 10)
  );
  const priorDeltaCompletion =
    Math.round(
      (courses.reduce((sum, c) => sum + c.priorDeltaCompletion, 0) / courses.length) * 10
    ) / 10;

  const avgAssessmentScorePercent =
    Math.round(
      (courses.reduce((sum, c) => sum + c.avgScorePercent * c.enrolled, 0) /
        Math.max(1, totalStudents)) *
        10
    ) / 10;

  const progressingCount = courses.reduce((sum, c) => sum + c.progressingCount, 0);
  const completedCount = courses.reduce((sum, c) => sum + c.completedCount, 0);
  const notStartedCount = Math.max(0, totalStudents - progressingCount - completedCount);

  const foundations = Math.round(
    courses.reduce((sum, c) => sum + c.moduleCompletion.foundations, 0) / courses.length
  );
  const core = Math.round(
    courses.reduce((sum, c) => sum + c.moduleCompletion.core, 0) / courses.length
  );
  const capstone = Math.round(
    courses.reduce((sum, c) => sum + c.moduleCompletion.capstone, 0) / courses.length
  );

  const bandTotals: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const c of courses) {
    for (let i = 0; i < 5; i += 1) {
      bandTotals[i] += Math.max(1, Math.round(c.scoreDistribution[i] * mult.submissionScale));
    }
  }
  const maxBand = Math.max(1, ...bandTotals);
  const bandLabels = ['90–100', '80–89', '70–79', '60–69', '<60'];
  const bandTones = ['bg-primary', 'bg-secondary', 'bg-highlight', 'bg-warning', 'bg-error'];
  const scoreBands = bandTotals.map((count, idx) => ({
    label: bandLabels[idx],
    count,
    heightPercent: Math.max(8, Math.round((count / maxBand) * 92)),
    toneClass: bandTones[idx],
  }));

  const completedAttempts = bandTotals.reduce((a, b) => a + b, 0);
  const passRatePercent =
    Math.round(
      (courses.reduce((sum, c) => sum + c.passRatePercent, 0) / courses.length) * 10
    ) / 10;
  const pendingEvaluations = courses.reduce((sum, c) => sum + c.pendingEvaluations, 0);

  const evaluatedSubmissions = Math.max(
    1,
    Math.round(courses.reduce((sum, c) => sum + c.evaluatedSubmissions, 0) * mult.submissionScale)
  );
  const avgTurnaroundHours =
    Math.round(
      (courses.reduce((sum, c) => sum + c.avgTurnaroundHours, 0) / courses.length) * 10
    ) / 10;
  const liveSessionsHosted = Math.max(
    1,
    Math.round(courses.reduce((sum, c) => sum + c.liveSessionsHosted, 0) * (range === '7d' ? 0.5 : mult.submissionScale > 1.5 ? 2 : 1))
  );

  const highlyActiveCount = Math.round(activeStudents * 0.46);
  const moderateCount = Math.max(0, activeStudents - highlyActiveCount);
  const remaining = Math.max(0, totalStudents - activeStudents);
  const lowCount = Math.round(remaining * 0.6);
  const inactiveCount = Math.max(0, remaining - lowCount);

  const pct = (val: number) => (totalStudents > 0 ? Math.round((val / totalStudents) * 100) : 0);

  return {
    totalStudents,
    activeStudents,
    activeRatePercent,
    priorDeltaStudents,
    avgCompletionPercent,
    priorDeltaCompletion,
    avgAssessmentScorePercent,
    progressingCount,
    completedCount,
    notStartedCount,
    moduleCompletion: { foundations, core, capstone },
    scoreBands,
    completedAttempts,
    passRatePercent,
    pendingEvaluations,
    evaluatedSubmissions,
    avgTurnaroundHours,
    liveSessionsHosted,
    engagementTiers: {
      highlyActiveCount,
      highlyActivePct: pct(highlyActiveCount),
      moderateCount,
      moderatePct: pct(moderateCount),
      lowCount,
      lowPct: pct(lowCount),
      inactiveCount,
      inactivePct: pct(inactiveCount),
    },
  };
}

export function resolveAnalyticsEngagementSeries(
  interval: InstructorAnalyticsInterval,
  courses: AnalyticsCoursePerformanceRow[]
): AnalyticsEngagementPoint[] {
  const totalEnrolled = courses.reduce((s, c) => s + c.enrolled, 0);
  const ratio = Math.max(0.25, totalEnrolled / 129);

  if (interval === 'Daily') {
    const base = [
      { label: 'Mon', active: 68, sessions: 96 },
      { label: 'Tue', active: 74, sessions: 112 },
      { label: 'Wed', active: 79, sessions: 118 },
      { label: 'Thu', active: 91, sessions: 138 },
      { label: 'Fri', active: 86, sessions: 126 },
      { label: 'Sat', active: 52, sessions: 74 },
      { label: 'Sun', active: 61, sessions: 88 },
    ];
    return base.map((p) => ({
      label: p.label,
      activeLearners: Math.round(p.active * ratio),
      lessonSessions: Math.round(p.sessions * ratio),
    }));
  }

  if (interval === 'Monthly') {
    const base = [
      { label: 'Jun', active: 62, sessions: 290 },
      { label: 'Jul', active: 71, sessions: 340 },
      { label: 'Aug', active: 78, sessions: 385 },
      { label: 'Sep', active: 88, sessions: 440 },
      { label: 'Oct', active: 96, sessions: 495 },
      { label: 'Nov', active: 102, sessions: 530 },
      { label: 'Dec', active: 104, sessions: 560 },
    ];
    return base.map((p) => ({
      label: p.label,
      activeLearners: Math.round(p.active * ratio),
      lessonSessions: Math.round(p.sessions * ratio),
    }));
  }

  const weekly = [
    { label: 'W1', active: 64, sessions: 140 },
    { label: 'W2', active: 72, sessions: 168 },
    { label: 'W3', active: 78, sessions: 184 },
    { label: 'W4', active: 86, sessions: 215 },
    { label: 'W5', active: 94, sessions: 242 },
    { label: 'W6', active: 100, sessions: 268 },
    { label: 'W7', active: 104, sessions: 290 },
  ];
  return weekly.map((p) => ({
    label: p.label,
    activeLearners: Math.round(p.active * ratio),
    lessonSessions: Math.round(p.sessions * ratio),
  }));
}

export function buildAnalyticsReportCsv(
  courses: AnalyticsCoursePerformanceRow[],
  summary: ComputedAnalyticsSummary,
  range: InstructorAnalyticsDateRange
): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines: string[] = [
    'EdvoSkill Instructor Analytics Report',
    `Date Range,${escape(range)}`,
    `Total Students,${summary.totalStudents}`,
    `Active Students,${summary.activeStudents} (${summary.activeRatePercent}%)`,
    `Avg Course Completion,${summary.avgCompletionPercent}%`,
    `Avg Assessment Score,${summary.avgAssessmentScorePercent}%`,
    '',
    'Course,Category,Enrolled,Active,Completion Rate (%),Avg Score (%),Engagement,Status',
    ...courses.map((c) =>
      [
        escape(c.title),
        escape(c.category),
        c.enrolled,
        c.active,
        c.completionRate,
        c.avgScorePercent,
        escape(c.engagementLevel),
        escape(c.status),
      ].join(',')
    ),
  ];

  return lines.join('\n');
}
