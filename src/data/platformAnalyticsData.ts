import {
  PlatformAnalyticsDateRange,
  PlatformAnalyticsExportFormat,
  PlatformAnalyticsInstSortBy,
  PlatformAnalyticsReportRecord,
  PlatformAnalyticsReportType,
  PlatformAnalyticsRoleFilter,
  PlatformAnalyticsSnapshot,
  PlatformCoursePerfRecord,
  PlatformGrowthSeriesPoint,
  PlatformInstitutionPerfRecord,
} from '../types/edvoskill';

export const ANALYTICS_DATE_RANGE_LABELS: Record<PlatformAnalyticsDateRange, string> = {
  today: 'Today (Dec 6, 2026)',
  '7d': 'Last 7 Days (Nov 29 – Dec 6, 2026)',
  '30d': 'Last 30 Days (Nov 6 – Dec 6, 2026)',
  '90d': 'Last 90 Days (Sep 7 – Dec 6, 2026)',
  '12m': 'Last 12 Months (Dec 2025 – Dec 2026)',
  custom: 'Custom Range',
};

export const ANALYTICS_REPORT_TYPES: PlatformAnalyticsReportType[] = [
  'Platform Overview Report',
  'User Engagement Report',
  'Institutional Performance Report',
  'Course Performance Report',
  'Enrollment Report',
];

export const ANALYTICS_EXPORT_FORMATS: PlatformAnalyticsExportFormat[] = ['CSV', 'XLSX', 'PDF'];

export const ANALYTICS_INSTITUTIONS = [
  'Northbridge Academy',
  'Pacific Institute of Tech',
  'Apex Global Training',
  'Meridian Business School',
];

export const ANALYTICS_CATEGORIES = [
  'Computer Science & AI',
  'Data Engineering',
  'Product & Leadership',
  'Cybersecurity',
];

export const INITIAL_INSTITUTION_PERF: PlatformInstitutionPerfRecord[] = [
  {
    name: 'Northbridge Academy',
    type: 'University',
    usersCount: 14280,
    programsCount: 18,
    coursesCount: 142,
    enrollmentsCount: 28940,
    completionRate: 81.2,
    status: 'Active',
  },
  {
    name: 'Pacific Institute of Tech',
    type: 'Technical College',
    usersCount: 11410,
    programsCount: 14,
    coursesCount: 118,
    enrollmentsCount: 22180,
    completionRate: 78.6,
    status: 'Active',
  },
  {
    name: 'Apex Global Training',
    type: 'Corporate Academy',
    usersCount: 9850,
    programsCount: 12,
    coursesCount: 96,
    enrollmentsCount: 18420,
    completionRate: 74.9,
    status: 'Active',
  },
  {
    name: 'Meridian Business School',
    type: 'Graduate School',
    usersCount: 6340,
    programsCount: 9,
    coursesCount: 64,
    enrollmentsCount: 11290,
    completionRate: 83.4,
    status: 'Active',
  },
];

export const INITIAL_COURSE_PERF: PlatformCoursePerfRecord[] = [
  {
    title: 'Distributed Systems Architecture',
    institution: 'Northbridge Academy',
    instructor: 'Dr. E. Ross',
    category: 'Computer Science & AI',
    enrollmentsCount: 4280,
    completionRate: 82.4,
    avgScore: 86.1,
  },
  {
    title: 'Production LLM Engineering',
    institution: 'Pacific Institute of Tech',
    instructor: 'Prof. L. Chen',
    category: 'Computer Science & AI',
    enrollmentsCount: 3910,
    completionRate: 79.1,
    avgScore: 84.5,
  },
  {
    title: 'Full-Stack TypeScript Patterns',
    institution: 'Northbridge Academy',
    instructor: 'M. Patel',
    category: 'Computer Science & AI',
    enrollmentsCount: 3540,
    completionRate: 75.8,
    avgScore: 81.9,
  },
  {
    title: 'Streaming Lakehouse Pipelines',
    institution: 'Pacific Institute of Tech',
    instructor: 'Prof. D. Kim',
    category: 'Data Engineering',
    enrollmentsCount: 2940,
    completionRate: 78.4,
    avgScore: 83.2,
  },
  {
    title: 'Zero-Trust Cloud Security Ops',
    institution: 'Apex Global Training',
    instructor: 'Dr. O. Hassan',
    category: 'Cybersecurity',
    enrollmentsCount: 2410,
    completionRate: 74.6,
    avgScore: 80.7,
  },
  {
    title: 'AI Product Strategy & Governance',
    institution: 'Meridian Business School',
    instructor: 'S. Jenkins',
    category: 'Product & Leadership',
    enrollmentsCount: 1980,
    completionRate: 84.2,
    avgScore: 87.3,
  },
];

const SERIES_BY_RANGE: Record<PlatformAnalyticsDateRange, PlatformGrowthSeriesPoint[]> = {
  today: [
    { weekLabel: '04:00', newUsers: 22, newEnrollments: 48, coursePublications: 1 },
    { weekLabel: '08:00', newUsers: 45, newEnrollments: 102, coursePublications: 2 },
    { weekLabel: '12:00', newUsers: 68, newEnrollments: 148, coursePublications: 3 },
    { weekLabel: '16:00', newUsers: 84, newEnrollments: 190, coursePublications: 4 },
    { weekLabel: '20:00', newUsers: 96, newEnrollments: 215, coursePublications: 4 },
    { weekLabel: '24:00', newUsers: 112, newEnrollments: 246, coursePublications: 5 },
  ],
  '7d': [
    { weekLabel: 'Mon', newUsers: 94, newEnrollments: 210, coursePublications: 2 },
    { weekLabel: 'Tue', newUsers: 112, newEnrollments: 244, coursePublications: 2 },
    { weekLabel: 'Wed', newUsers: 128, newEnrollments: 290, coursePublications: 3 },
    { weekLabel: 'Thu', newUsers: 140, newEnrollments: 318, coursePublications: 3 },
    { weekLabel: 'Fri', newUsers: 156, newEnrollments: 364, coursePublications: 4 },
    { weekLabel: 'Sun', newUsers: 174, newEnrollments: 392, coursePublications: 5 },
  ],
  '30d': [
    { weekLabel: 'Wk 1', newUsers: 390, newEnrollments: 860, coursePublications: 4 },
    { weekLabel: 'Wk 2', newUsers: 435, newEnrollments: 980, coursePublications: 5 },
    { weekLabel: 'Wk 3', newUsers: 480, newEnrollments: 1120, coursePublications: 6 },
    { weekLabel: 'Wk 4', newUsers: 515, newEnrollments: 1210, coursePublications: 7 },
    { weekLabel: 'Wk 5', newUsers: 545, newEnrollments: 1245, coursePublications: 8 },
    { weekLabel: 'Wk 6', newUsers: 575, newEnrollments: 1295, coursePublications: 8 },
  ],
  '90d': [
    { weekLabel: 'Sep W1', newUsers: 1120, newEnrollments: 2540, coursePublications: 14 },
    { weekLabel: 'Sep W3', newUsers: 1280, newEnrollments: 2890, coursePublications: 16 },
    { weekLabel: 'Oct W1', newUsers: 1410, newEnrollments: 3180, coursePublications: 19 },
    { weekLabel: 'Oct W3', newUsers: 1590, newEnrollments: 3620, coursePublications: 21 },
    { weekLabel: 'Nov W1', newUsers: 1740, newEnrollments: 3980, coursePublications: 24 },
    { weekLabel: 'Dec W1', newUsers: 1890, newEnrollments: 4340, coursePublications: 26 },
  ],
  '12m': [
    { weekLabel: 'Jan–Feb', newUsers: 3100, newEnrollments: 6800, coursePublications: 42 },
    { weekLabel: 'Mar–Apr', newUsers: 3640, newEnrollments: 7920, coursePublications: 51 },
    { weekLabel: 'May–Jun', newUsers: 4210, newEnrollments: 9340, coursePublications: 58 },
    { weekLabel: 'Jul–Aug', newUsers: 4890, newEnrollments: 10840, coursePublications: 67 },
    { weekLabel: 'Sep–Oct', newUsers: 5620, newEnrollments: 12490, coursePublications: 74 },
    { weekLabel: 'Nov–Dec', newUsers: 6180, newEnrollments: 13860, coursePublications: 86 },
  ],
  custom: [
    { weekLabel: 'Pt 1', newUsers: 390, newEnrollments: 860, coursePublications: 4 },
    { weekLabel: 'Pt 2', newUsers: 435, newEnrollments: 980, coursePublications: 5 },
    { weekLabel: 'Pt 3', newUsers: 480, newEnrollments: 1120, coursePublications: 6 },
    { weekLabel: 'Pt 4', newUsers: 515, newEnrollments: 1210, coursePublications: 7 },
    { weekLabel: 'Pt 5', newUsers: 545, newEnrollments: 1245, coursePublications: 8 },
    { weekLabel: 'Pt 6', newUsers: 575, newEnrollments: 1295, coursePublications: 8 },
  ],
};

const RANGE_SCALES: Record<
  PlatformAnalyticsDateRange,
  {
    activeUsers: number;
    enrollments: number;
    usersDelta: string;
    enrollDelta: string;
    completionRate: number;
    registrations: string;
    onboarding: string;
    publications: string;
    newEnrollments: string;
    dau: number;
    wau: number;
    mau: number;
    lessons: number;
    attempts: number;
    evaluated: number;
  }
> = {
  today: {
    activeUsers: 14210,
    enrollments: 89340,
    usersDelta: '+0.8% vs yesterday',
    enrollDelta: '+246 today',
    completionRate: 77.2,
    registrations: '+112',
    onboarding: '+0',
    publications: '+5',
    newEnrollments: '+246',
    dau: 14210,
    wau: 24890,
    mau: 31480,
    lessons: 6420,
    attempts: 1840,
    evaluated: 1590,
  },
  '7d': {
    activeUsers: 24890,
    enrollments: 89340,
    usersDelta: '+2.1% vs prev 7d',
    enrollDelta: '+1,818 in 7d',
    completionRate: 76.9,
    registrations: '+804',
    onboarding: '+1',
    publications: '+19',
    newEnrollments: '+1,818',
    dau: 14210,
    wau: 24890,
    mau: 31480,
    lessons: 38420,
    attempts: 9640,
    evaluated: 8510,
  },
  '30d': {
    activeUsers: 31480,
    enrollments: 89340,
    usersDelta: '+6.4% vs prev 30d',
    enrollDelta: '+8.1% enrollment records',
    completionRate: 76.8,
    registrations: '+2,940',
    onboarding: '+4',
    publications: '+38',
    newEnrollments: '+6,710',
    dau: 14210,
    wau: 24890,
    mau: 31480,
    lessons: 142800,
    attempts: 38910,
    evaluated: 34120,
  },
  '90d': {
    activeUsers: 36920,
    enrollments: 89340,
    usersDelta: '+14.2% vs prev 90d',
    enrollDelta: '+16.5% enrollment records',
    completionRate: 77.4,
    registrations: '+9,030',
    onboarding: '+9',
    publications: '+120',
    newEnrollments: '+20,550',
    dau: 14210,
    wau: 24890,
    mau: 36920,
    lessons: 412600,
    attempts: 112400,
    evaluated: 98750,
  },
  '12m': {
    activeUsers: 42150,
    enrollments: 89340,
    usersDelta: '+34.8% YoY',
    enrollDelta: '+41.2% YoY enrollments',
    completionRate: 78.1,
    registrations: '+27,640',
    onboarding: '+18',
    publications: '+378',
    newEnrollments: '+61,250',
    dau: 14210,
    wau: 24890,
    mau: 42150,
    lessons: 1482000,
    attempts: 406500,
    evaluated: 361200,
  },
  custom: {
    activeUsers: 31480,
    enrollments: 89340,
    usersDelta: '+6.4% vs prev period',
    enrollDelta: '+8.1% enrollment records',
    completionRate: 76.8,
    registrations: '+2,940',
    onboarding: '+4',
    publications: '+38',
    newEnrollments: '+6,710',
    dau: 14210,
    wau: 24890,
    mau: 31480,
    lessons: 142800,
    attempts: 38910,
    evaluated: 34120,
  },
};

export const INITIAL_RECENT_EXPORTS: PlatformAnalyticsReportRecord[] = [
  {
    id: 'rep-2026-001',
    reportType: 'Platform Overview Report',
    format: 'CSV',
    filename: 'Platform_Overview_Nov_2026.csv',
    generatedAt: 'Dec 5, 2026',
    generatedBy: 'Marcus Vance',
  },
];

export interface AnalyticsFilterInput {
  dateRange: PlatformAnalyticsDateRange;
  institutionFilter: string;
  categoryFilter: string;
  roleFilter: PlatformAnalyticsRoleFilter;
  searchQuery: string;
  instSortBy: PlatformAnalyticsInstSortBy;
  partialMode?: boolean;
  recentExports?: PlatformAnalyticsReportRecord[];
}

export function resolveFilteredAnalyticsSnapshot(
  filters: AnalyticsFilterInput
): PlatformAnalyticsSnapshot {
  const scale = RANGE_SCALES[filters.dateRange] || RANGE_SCALES['30d'];
  const q = filters.searchQuery.trim().toLowerCase();

  let institutions = INITIAL_INSTITUTION_PERF.filter((inst) => {
    if (filters.institutionFilter !== 'all' && inst.name !== filters.institutionFilter) {
      return false;
    }
    if (q) {
      const matchesInst =
        inst.name.toLowerCase().includes(q) || inst.type.toLowerCase().includes(q);
      const matchesCourse = INITIAL_COURSE_PERF.some(
        (c) =>
          c.institution === inst.name &&
          (c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q))
      );
      if (!matchesInst && !matchesCourse) return false;
    }
    return true;
  });

  if (filters.instSortBy === 'courses') {
    institutions = [...institutions].sort((a, b) => b.coursesCount - a.coursesCount);
  } else if (filters.instSortBy === 'enrollments') {
    institutions = [...institutions].sort((a, b) => b.enrollmentsCount - a.enrollmentsCount);
  } else {
    institutions = [...institutions].sort((a, b) => b.usersCount - a.usersCount);
  }

  const courses = INITIAL_COURSE_PERF.filter((course) => {
    if (filters.institutionFilter !== 'all' && course.institution !== filters.institutionFilter) {
      return false;
    }
    if (filters.categoryFilter !== 'all' && course.category !== filters.categoryFilter) {
      return false;
    }
    if (q) {
      const hay = `${course.title} ${course.institution} ${course.instructor} ${course.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Compute scoped multiplier cleanly when narrowed to institution, category, or role
  const instRatio =
    filters.institutionFilter === 'all'
      ? 1
      : (() => {
          const match = INITIAL_INSTITUTION_PERF.find((i) => i.name === filters.institutionFilter);
          return match ? Math.max(0.12, match.usersCount / 48920) : 0.25;
        })();

  const catRatio = filters.categoryFilter === 'all' ? 1 : 0.32;
  const roleRatio =
    filters.roleFilter === 'all'
      ? 1
      : filters.roleFilter === 'Students'
        ? 0.84
        : filters.roleFilter === 'Instructors'
          ? 0.11
          : 0.04;

  const combinedRatio = instRatio * catRatio * roleRatio;
  const totalUsers = Math.round(48920 * instRatio * roleRatio);
  const activeUsers = Math.round(scale.activeUsers * instRatio * roleRatio);
  const totalInstitutions = filters.institutionFilter === 'all' ? 36 : institutions.length || 1;
  const totalCourses =
    filters.institutionFilter === 'all' && filters.categoryFilter === 'all'
      ? 642
      : Math.max(courses.length * 14, courses.length);
  const publishedCourses = Math.round(totalCourses * 0.81);
  const draftCourses = Math.max(0, totalCourses - publishedCourses);
  const totalEnrollments = Math.round(scale.enrollments * combinedRatio);

  const rawSeries = SERIES_BY_RANGE[filters.dateRange] || SERIES_BY_RANGE['30d'];
  const growthSeries = rawSeries.map((pt) => ({
    weekLabel: pt.weekLabel,
    newUsers: Math.max(1, Math.round(pt.newUsers * instRatio * roleRatio)),
    newEnrollments: Math.max(1, Math.round(pt.newEnrollments * combinedRatio)),
    coursePublications: Math.max(1, Math.round(pt.coursePublications * instRatio * catRatio)),
  }));

  return {
    dateRange: filters.dateRange,
    periodLabel: ANALYTICS_DATE_RANGE_LABELS[filters.dateRange],
    refreshedLabel: '2m ago',
    totalUsers,
    usersDeltaLabel: scale.usersDelta,
    activeUsers,
    totalInstitutions,
    activeInstitutions: filters.institutionFilter === 'all' ? 32 : totalInstitutions,
    pendingInstitutions: filters.institutionFilter === 'all' ? 4 : 0,
    totalCourses,
    publishedCourses,
    draftCourses,
    totalEnrollments,
    enrollmentsDeltaLabel: scale.enrollDelta,
    completionRate:
      courses.length > 0 && (filters.institutionFilter !== 'all' || filters.categoryFilter !== 'all')
        ? Number(
            (
              courses.reduce((sum, c) => sum + c.completionRate, 0) / courses.length
            ).toFixed(1)
          )
        : scale.completionRate,
    growthSeries,
    growthSummary: {
      registrations:
        instRatio === 1 && roleRatio === 1
          ? scale.registrations
          : `+${Math.round(Number(scale.registrations.replace(/[^0-9]/g, '')) * instRatio * roleRatio).toLocaleString()}`,
      onboarding: filters.institutionFilter === 'all' ? scale.onboarding : '+0',
      publications:
        instRatio === 1 && catRatio === 1
          ? scale.publications
          : `+${Math.max(1, Math.round(Number(scale.publications.replace(/[^0-9]/g, '')) * instRatio * catRatio)).toLocaleString()}`,
      enrollments:
        combinedRatio === 1
          ? scale.newEnrollments
          : `+${Math.round(Number(scale.newEnrollments.replace(/[^0-9]/g, '')) * combinedRatio).toLocaleString()}`,
    },
    roleDistribution: [
      { label: 'Students', pct: 84, tone: 'primary' },
      { label: 'Instructors', pct: 11, tone: 'secondary' },
      { label: 'Institution Admins', pct: 4, tone: 'highlight' },
      { label: 'Platform Admins', pct: 1, tone: 'muted' },
    ],
    activityWindows: {
      dau: Math.max(1, Math.round(scale.dau * instRatio * roleRatio)),
      wau: Math.max(1, Math.round(scale.wau * instRatio * roleRatio)),
      mau: Math.max(1, Math.round(scale.mau * instRatio * roleRatio)),
      verifiedPct: 94.2,
      pendingPct: 5.8,
    },
    engagementTiers: [
      { label: 'Highly Active (12+ sessions)', pct: 42, tone: 'secondary' },
      { label: 'Moderately Active (4–11)', pct: 39, tone: 'primary' },
      { label: 'Low Activity (1–3)', pct: 19, tone: 'highlight' },
    ],
    institutions,
    courses,
    learningActivity: {
      lessonsCompleted: Math.round(scale.lessons * combinedRatio),
      assessmentAttempts: Math.round(scale.attempts * combinedRatio),
      evaluatedSubmissions: Math.round(scale.evaluated * combinedRatio),
      avgReleasedScore: 81.2,
      activeEnrollments: Math.round(74120 * combinedRatio),
      completedEnrollments: Math.round(19480 * combinedRatio),
      pendingEnrollments: Math.round(1410 * combinedRatio),
    },
    operations: filters.partialMode
      ? {
          status: 'Unavailable',
          apiVolume24h: '—',
          avgResponseMs: '—',
          jobSuccessRate: '—',
          storageUsed: '—',
        }
      : {
          status: 'Operational',
          apiVolume24h: '2.41M',
          avgResponseMs: '118 ms',
          jobSuccessRate: '99.4%',
          storageUsed: '4.8 TB / 10 TB',
        },
    recentExports: filters.recentExports || INITIAL_RECENT_EXPORTS,
  };
}

export function createGeneratedReportRecord(
  reportType: PlatformAnalyticsReportType,
  format: PlatformAnalyticsExportFormat,
  actorName: string
): PlatformAnalyticsReportRecord {
  const slug = reportType.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const ext = format.toLowerCase();
  return {
    id: `rep-${Date.now()}`,
    reportType,
    format,
    filename: `${slug}_Dec_2026.${ext}`,
    generatedAt: 'Dec 6, 2026',
    generatedBy: actorName,
  };
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildPlatformAnalyticsAggregateCsv(
  reportType: PlatformAnalyticsReportType,
  snapshot: PlatformAnalyticsSnapshot
): string {
  const lines: string[] = [];
  lines.push(['Report Type', reportType].map(escapeCsvCell).join(','));
  lines.push(['Reporting Period', snapshot.periodLabel].map(escapeCsvCell).join(','));
  lines.push(['Privacy Scope', 'Aggregate metrics only (no PII)'].map(escapeCsvCell).join(','));
  lines.push('');

  if (reportType === 'Institutional Performance Report') {
    lines.push(
      ['Institution', 'Type', 'Users', 'Programs', 'Courses', 'Enrollments', 'Completion Rate', 'Status'].join(
        ','
      )
    );
    snapshot.institutions.forEach((inst) => {
      lines.push(
        [
          inst.name,
          inst.type,
          inst.usersCount,
          inst.programsCount,
          inst.coursesCount,
          inst.enrollmentsCount,
          `${inst.completionRate}%`,
          inst.status,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });
    return lines.join('\n');
  }

  if (reportType === 'Course Performance Report') {
    lines.push(['Course Title', 'Institution', 'Instructor', 'Category', 'Enrollments', 'Completion', 'Avg Score'].join(','));
    snapshot.courses.forEach((c) => {
      lines.push(
        [
          c.title,
          c.institution,
          c.instructor,
          c.category,
          c.enrollmentsCount,
          `${c.completionRate}%`,
          `${c.avgScore}%`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });
    return lines.join('\n');
  }

  lines.push(['Metric', 'Value'].join(','));
  const summaryRows: [string, string | number][] = [
    ['Total Users', snapshot.totalUsers],
    ['Active Users', snapshot.activeUsers],
    ['Total Institutions', snapshot.totalInstitutions],
    ['Total Courses', snapshot.totalCourses],
    ['Total Enrollments', snapshot.totalEnrollments],
    ['Completion Rate', `${snapshot.completionRate}%`],
    ['DAU', snapshot.activityWindows.dau],
    ['WAU', snapshot.activityWindows.wau],
    ['MAU', snapshot.activityWindows.mau],
    ['Lessons Completed', snapshot.learningActivity.lessonsCompleted],
    ['Assessment Attempts', snapshot.learningActivity.assessmentAttempts],
    ['Evaluated Submissions', snapshot.learningActivity.evaluatedSubmissions],
  ];
  summaryRows.forEach(([k, v]) => lines.push([k, v].map(escapeCsvCell).join(',')));
  return lines.join('\n');
}
