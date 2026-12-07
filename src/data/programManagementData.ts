import {
  AdminManagedProgramRecord,
  AdminProgramCategory,
  AdminProgramCourseItem,
  AdminProgramDeliveryMode,
  AdminProgramLevel,
  AdminProgramOverviewMetrics,
  AdminProgramSortBy,
  AdminProgramStatus,
  AdminProgramTabId,
  CreateAdminProgramInput,
} from '../types/edvoskill';

export const ADMIN_PROGRAM_CATEGORIES: AdminProgramCategory[] = [
  'Computer Science & AI',
  'Data Engineering',
  'Product & Leadership',
  'Cybersecurity',
];

export const ADMIN_PROGRAM_LEVELS: AdminProgramLevel[] = [
  'Graduate',
  'Undergraduate',
  'Professional Certificate',
  'Bootcamp',
];

export const ADMIN_PROGRAM_MODES: AdminProgramDeliveryMode[] = [
  'Hybrid Cohort',
  'Self-Paced Online',
  'Live Virtual',
];

export const ADMIN_PROGRAM_INSTITUTIONS: { name: string; code: string; label: string }[] = [
  { name: 'Northbridge Academy', code: 'INS-1042', label: 'Northbridge Academy (INS-1042)' },
  {
    name: 'Pacific Institute of Tech',
    code: 'INS-1039',
    label: 'Pacific Institute of Tech (INS-1039)',
  },
  {
    name: 'Meridian Business School',
    code: 'INS-1028',
    label: 'Meridian Business School (INS-1028)',
  },
  { name: 'Apex Global Training', code: 'INS-1031', label: 'Apex Global Training (INS-1031)' },
];

export const CATALOG_ELIGIBLE_COURSES: AdminProgramCourseItem[] = [
  {
    id: 'crs-301',
    code: 'CRS-301',
    title: 'Distributed Systems Architecture',
    term: 'Term 1',
    category: 'Computer Science & AI',
    duration: '8 Weeks',
    instructor: 'Dr. Elena Ross',
    requirement: 'Required',
    status: 'Active',
  },
  {
    id: 'crs-308',
    code: 'CRS-308',
    title: 'Production LLM Engineering',
    term: 'Term 1',
    category: 'Computer Science & AI',
    duration: '8 Weeks',
    instructor: 'Prof. Liam Chen',
    requirement: 'Required',
    status: 'Active',
  },
  {
    id: 'crs-319',
    code: 'CRS-319',
    title: 'AI Safety & Evaluation',
    term: 'Term 2',
    category: 'Computer Science & AI',
    duration: '8 Weeks',
    instructor: 'Dr. Priya Nair',
    requirement: 'Elective',
    status: 'Active',
  },
  {
    id: 'crs-214',
    code: 'CRS-214',
    title: 'Streaming Lakehouse Pipelines',
    term: 'Term 1',
    category: 'Data Engineering',
    duration: '8 Weeks',
    instructor: 'Prof. David Kim',
    requirement: 'Required',
    status: 'Active',
  },
  {
    id: 'crs-402',
    code: 'CRS-402',
    title: 'Zero-Trust Cloud Security Ops',
    term: 'Term 1',
    category: 'Cybersecurity',
    duration: '6 Weeks',
    instructor: 'Dr. Omar Hassan',
    requirement: 'Required',
    status: 'Active',
  },
  {
    id: 'crs-510',
    code: 'CRS-510',
    title: 'AI Product Strategy & Governance',
    term: 'Term 2',
    category: 'Product & Leadership',
    duration: '6 Weeks',
    instructor: 'Sarah Jenkins',
    requirement: 'Elective',
    status: 'Active',
  },
];

export const INITIAL_ADMIN_MANAGED_PROGRAMS: AdminManagedProgramRecord[] = [
  {
    id: 'PRG-2026-104',
    name: 'Applied AI & Distributed Systems',
    initials: 'AI',
    institution: 'Northbridge Academy',
    institutionCode: 'INS-1042',
    category: 'Computer Science & AI',
    level: 'Graduate',
    deliveryMode: 'Hybrid Cohort',
    duration: '24 Weeks',
    language: 'English',
    targetAudience: 'Senior engineers, ML practitioners, and technical leads',
    description:
      'Comprehensive graduate track covering distributed computing primitives, production LLM orchestration, and fault-tolerant AI deployment pipelines.',
    objectives:
      'Design scalable inference services, evaluate model reliability, and architect multi-region data pipelines.',
    maxCapacity: 250,
    requireInstitutionApproval: true,
    visibleInCatalog: true,
    coursesCount: 6,
    enrollmentsCount: 1420,
    activeLearnersCount: 964,
    completedLearnersCount: 456,
    status: 'Active',
    updatedAt: 'Dec 4, 2026',
    updatedOrder: 600,
    linkedCourses: [
      CATALOG_ELIGIBLE_COURSES[0],
      CATALOG_ELIGIBLE_COURSES[1],
      CATALOG_ELIGIBLE_COURSES[2],
    ],
    instructorsSummary:
      'Dr. Elena Ross (Northbridge Academy · 2 courses) · Prof. Liam Chen (Northbridge Academy · 2 courses)',
    activityHistory: [
      {
        id: 'act-104-1',
        summary: 'Program published to Northbridge Academy catalog',
        actor: 'Marcus Vance',
        date: 'Dec 4, 2026',
      },
      {
        id: 'act-104-2',
        summary: 'Course CRS-308 linked to Term 1',
        actor: 'Marcus Vance',
        date: 'Dec 2, 2026',
      },
    ],
  },
  {
    id: 'PRG-2026-109',
    name: 'Cloud Data Engineering Track',
    initials: 'CD',
    institution: 'Pacific Institute of Tech',
    institutionCode: 'INS-1039',
    category: 'Data Engineering',
    level: 'Professional Certificate',
    deliveryMode: 'Self-Paced Online',
    duration: '16 Weeks',
    language: 'English',
    targetAudience: 'Data analysts, backend developers, and cloud engineers',
    description:
      'Industry-aligned track focused on lakehouse storage, streaming ingestion pipelines, and automated data quality observability.',
    objectives:
      'Build resilient ELT workflows, govern analytical schemas, and optimize distributed query performance.',
    maxCapacity: 400,
    requireInstitutionApproval: true,
    visibleInCatalog: true,
    coursesCount: 5,
    enrollmentsCount: 2180,
    activeLearnersCount: 1490,
    completedLearnersCount: 690,
    status: 'Active',
    updatedAt: 'Dec 3, 2026',
    updatedOrder: 500,
    linkedCourses: [CATALOG_ELIGIBLE_COURSES[3], CATALOG_ELIGIBLE_COURSES[0]],
    instructorsSummary:
      'Prof. David Kim (Pacific Institute of Tech · 3 courses) · Dr. Hannah Patel (Pacific Institute of Tech · 2 courses)',
    activityHistory: [
      {
        id: 'act-109-1',
        summary: 'Enrollment capacity verified for Winter cohort',
        actor: 'Marcus Vance',
        date: 'Dec 3, 2026',
      },
    ],
  },
  {
    id: 'PRG-2026-112',
    name: 'Enterprise Cybersecurity Ops',
    initials: 'EC',
    institution: 'Apex Global Training',
    institutionCode: 'INS-1031',
    category: 'Cybersecurity',
    level: 'Bootcamp',
    deliveryMode: 'Live Virtual',
    duration: '12 Weeks',
    language: 'English',
    targetAudience: 'SOC analysts, cloud administrators, and incident responders',
    description:
      'Intensive live cohort preparing security operators for cloud threat detection, zero-trust enforcement, and incident response drills.',
    objectives:
      'Detect lateral movement in multi-cloud workloads and automate SOC response playbooks.',
    maxCapacity: 180,
    requireInstitutionApproval: true,
    visibleInCatalog: false,
    coursesCount: 4,
    enrollmentsCount: 890,
    activeLearnersCount: 615,
    completedLearnersCount: 275,
    status: 'Pending Review',
    updatedAt: 'Dec 2, 2026',
    updatedOrder: 400,
    linkedCourses: [CATALOG_ELIGIBLE_COURSES[4]],
    instructorsSummary:
      'Dr. Omar Hassan (Apex Global Training · 2 courses) · Nadia Volkov (Apex Global Training · 2 courses)',
    activityHistory: [
      {
        id: 'act-112-1',
        summary: 'Submitted for academic governance compliance review',
        actor: 'Dr. Omar Hassan',
        date: 'Dec 2, 2026',
      },
    ],
  },
  {
    id: 'PRG-2026-115',
    name: 'AI Product Leadership',
    initials: 'PL',
    institution: 'Meridian Business School',
    institutionCode: 'INS-1028',
    category: 'Product & Leadership',
    level: 'Graduate',
    deliveryMode: 'Hybrid Cohort',
    duration: '18 Weeks',
    language: 'English',
    targetAudience: 'Product directors, engineering managers, and AI founders',
    description:
      'Executive curriculum bridging AI capability evaluation, responsible deployment governance, and enterprise product economics.',
    objectives:
      'Define measurable AI product roadmaps and oversee cross-functional model risk audits.',
    maxCapacity: 140,
    requireInstitutionApproval: true,
    visibleInCatalog: false,
    coursesCount: 5,
    enrollmentsCount: 0,
    activeLearnersCount: 0,
    completedLearnersCount: 0,
    status: 'Draft',
    updatedAt: 'Dec 1, 2026',
    updatedOrder: 300,
    linkedCourses: [CATALOG_ELIGIBLE_COURSES[5], CATALOG_ELIGIBLE_COURSES[2]],
    instructorsSummary: 'Sarah Jenkins (Meridian Business School · 3 courses)',
    activityHistory: [
      {
        id: 'act-115-1',
        summary: 'Draft syllabus saved pending final Term 2 course assignment',
        actor: 'Marcus Vance',
        date: 'Dec 1, 2026',
      },
    ],
  },
  {
    id: 'PRG-2025-088',
    name: 'Full-Stack TypeScript Foundations',
    initials: 'FS',
    institution: 'Northbridge Academy',
    institutionCode: 'INS-1042',
    category: 'Computer Science & AI',
    level: 'Undergraduate',
    deliveryMode: 'Self-Paced Online',
    duration: '32 Weeks',
    language: 'English',
    targetAudience: 'Undergraduate CS learners and career-switchers',
    description:
      'Foundational software engineering program covering strong TypeScript architectures, relational modeling, and tested web systems.',
    objectives:
      'Build accessible React applications backed by type-safe APIs and automated integration suites.',
    maxCapacity: 800,
    requireInstitutionApproval: false,
    visibleInCatalog: true,
    coursesCount: 8,
    enrollmentsCount: 4610,
    activeLearnersCount: 2840,
    completedLearnersCount: 1770,
    status: 'Active',
    updatedAt: 'Nov 28, 2026',
    updatedOrder: 200,
    linkedCourses: [CATALOG_ELIGIBLE_COURSES[0], CATALOG_ELIGIBLE_COURSES[1]],
    instructorsSummary:
      'Prof. Liam Chen (Northbridge Academy · 4 courses) · Dr. Elena Ross (Northbridge Academy · 4 courses)',
    activityHistory: [
      {
        id: 'act-088-1',
        summary: 'Curriculum refreshed with TypeScript 5.8 laboratory modules',
        actor: 'Marcus Vance',
        date: 'Nov 28, 2026',
      },
    ],
  },
  {
    id: 'PRG-2024-041',
    name: 'Legacy Infrastructure Security',
    initials: 'LI',
    institution: 'Apex Global Training',
    institutionCode: 'INS-1031',
    category: 'Cybersecurity',
    level: 'Professional Certificate',
    deliveryMode: 'Self-Paced Online',
    duration: '14 Weeks',
    language: 'English',
    targetAudience: 'Enterprise network administrators maintaining legacy systems',
    description:
      'Archived certification track retained for historical transcript verification and alumni credential lookups.',
    objectives:
      'Audit perimeter firewalls and maintain compliance records for legacy enterprise infrastructure.',
    maxCapacity: 200,
    requireInstitutionApproval: true,
    visibleInCatalog: false,
    coursesCount: 4,
    enrollmentsCount: 1105,
    activeLearnersCount: 0,
    completedLearnersCount: 1105,
    status: 'Archived',
    updatedAt: 'Oct 19, 2026',
    updatedOrder: 100,
    linkedCourses: [CATALOG_ELIGIBLE_COURSES[4]],
    instructorsSummary: 'Dr. Omar Hassan (Apex Global Training · 4 courses)',
    activityHistory: [
      {
        id: 'act-041-1',
        summary: 'Program archived after migration to Enterprise Cybersecurity Ops',
        actor: 'Marcus Vance',
        date: 'Oct 19, 2026',
        reason: 'Superseded by 2026 cloud-native cybersecurity curriculum',
      },
    ],
  },
];

export const PROGRAM_ENROLLMENT_TRENDS: Record<
  '6m' | '12m',
  { month: string; display: string; heightPct: number; accent: 'primary' | 'secondary' }[]
> = {
  '6m': [
    { month: 'Jul', display: '3.4k', heightPct: 52, accent: 'primary' },
    { month: 'Aug', display: '4.1k', heightPct: 64, accent: 'primary' },
    { month: 'Sep', display: '5.2k', heightPct: 82, accent: 'primary' },
    { month: 'Oct', display: '4.8k', heightPct: 75, accent: 'primary' },
    { month: 'Nov', display: '5.6k', heightPct: 90, accent: 'secondary' },
    { month: 'Dec', display: '5.3k', heightPct: 85, accent: 'secondary' },
  ],
  '12m': [
    { month: 'Jan', display: '2.1k', heightPct: 36, accent: 'primary' },
    { month: 'Feb', display: '2.4k', heightPct: 41, accent: 'primary' },
    { month: 'Mar', display: '2.9k', heightPct: 48, accent: 'primary' },
    { month: 'Apr', display: '3.1k', heightPct: 51, accent: 'primary' },
    { month: 'May', display: '3.6k', heightPct: 58, accent: 'primary' },
    { month: 'Jun', display: '3.8k', heightPct: 61, accent: 'primary' },
    { month: 'Jul', display: '3.4k', heightPct: 55, accent: 'primary' },
    { month: 'Aug', display: '4.1k', heightPct: 66, accent: 'primary' },
    { month: 'Sep', display: '5.2k', heightPct: 84, accent: 'secondary' },
    { month: 'Oct', display: '4.8k', heightPct: 77, accent: 'primary' },
    { month: 'Nov', display: '5.6k', heightPct: 92, accent: 'secondary' },
    { month: 'Dec', display: '5.3k', heightPct: 86, accent: 'secondary' },
  ],
};

export const PROGRAM_CATEGORY_DISTRIBUTION: {
  category: AdminProgramCategory;
  count: number;
  completionRate: number;
  widthPct: number;
  barColor: string;
}[] = [
  {
    category: 'Computer Science & AI',
    count: 42,
    completionRate: 81,
    widthPct: 72,
    barColor: 'bg-primary',
  },
  {
    category: 'Data Engineering',
    count: 31,
    completionRate: 79,
    widthPct: 56,
    barColor: 'bg-secondary',
  },
  {
    category: 'Product & Leadership',
    count: 28,
    completionRate: 84,
    widthPct: 48,
    barColor: 'bg-highlight',
  },
  {
    category: 'Cybersecurity',
    count: 23,
    completionRate: 74,
    widthPct: 38,
    barColor: 'bg-primary/70',
  },
];

export function cloneAdminManagedPrograms(): AdminManagedProgramRecord[] {
  return INITIAL_ADMIN_MANAGED_PROGRAMS.map((p) => ({
    ...p,
    linkedCourses: p.linkedCourses.map((c) => ({ ...c })),
    activityHistory: p.activityHistory.map((a) => ({ ...a })),
  }));
}

function getProgramInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['&', 'and', 'of', 'the'].includes(w.toLowerCase()));
  if (words.length === 0) return 'PR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function computeProgramOverviewMetrics(
  programs: AdminManagedProgramRecord[]
): AdminProgramOverviewMetrics {
  const baselineTotal = 124;
  const baselineActive = 89;
  const baselineDraft = 14;
  const baselinePending = 9;
  const baselineArchived = 12;
  const baselineInstitutions = 32;
  const baselineEnrollments = 28450;

  const seededActive = INITIAL_ADMIN_MANAGED_PROGRAMS.filter((p) => p.status === 'Active').length;
  const seededDraft = INITIAL_ADMIN_MANAGED_PROGRAMS.filter((p) => p.status === 'Draft').length;
  const seededPending = INITIAL_ADMIN_MANAGED_PROGRAMS.filter(
    (p) => p.status === 'Pending Review'
  ).length;
  const seededArchived = INITIAL_ADMIN_MANAGED_PROGRAMS.filter(
    (p) => p.status === 'Archived' || p.status === 'Suspended'
  ).length;
  const seededEnrollments = INITIAL_ADMIN_MANAGED_PROGRAMS.reduce(
    (acc, p) => acc + p.enrollmentsCount,
    0
  );
  const seededInstCount = new Set(INITIAL_ADMIN_MANAGED_PROGRAMS.map((p) => p.institution)).size;

  const currentActive = programs.filter((p) => p.status === 'Active').length;
  const currentDraft = programs.filter((p) => p.status === 'Draft').length;
  const currentPending = programs.filter((p) => p.status === 'Pending Review').length;
  const currentArchived = programs.filter(
    (p) => p.status === 'Archived' || p.status === 'Suspended'
  ).length;
  const currentEnrollments = programs.reduce((acc, p) => acc + p.enrollmentsCount, 0);
  const currentInstCount = new Set(programs.map((p) => p.institution)).size;

  return {
    totalPrograms: Math.max(
      0,
      baselineTotal + (programs.length - INITIAL_ADMIN_MANAGED_PROGRAMS.length)
    ),
    activePrograms: Math.max(0, baselineActive + (currentActive - seededActive)),
    draftPrograms: Math.max(0, baselineDraft + (currentDraft - seededDraft)),
    pendingReview: Math.max(0, baselinePending + (currentPending - seededPending)),
    archivedPrograms: Math.max(0, baselineArchived + (currentArchived - seededArchived)),
    associatedInstitutions: Math.max(
      1,
      baselineInstitutions + (currentInstCount - seededInstCount)
    ),
    totalEnrollments: Math.max(0, baselineEnrollments + (currentEnrollments - seededEnrollments)),
  };
}

export interface ProgramFilterOptions {
  tab: AdminProgramTabId;
  searchQuery: string;
  institutionFilter: string;
  levelFilter: string;
  categoryFilter: string;
  modeFilter: string;
  sortBy: AdminProgramSortBy;
}

export function filterAndSortAdminPrograms(
  programs: AdminManagedProgramRecord[],
  options: ProgramFilterOptions
): AdminManagedProgramRecord[] {
  const q = options.searchQuery.trim().toLowerCase();

  const filtered = programs.filter((program) => {
    if (options.tab !== 'all') {
      if (options.tab === 'Archived') {
        if (program.status !== 'Archived' && program.status !== 'Suspended') return false;
      } else if (program.status !== options.tab) {
        return false;
      }
    }
    if (options.institutionFilter !== 'all' && program.institution !== options.institutionFilter) {
      return false;
    }
    if (options.levelFilter !== 'all' && program.level !== options.levelFilter) {
      return false;
    }
    if (options.categoryFilter !== 'all' && program.category !== options.categoryFilter) {
      return false;
    }
    if (options.modeFilter !== 'all' && program.deliveryMode !== options.modeFilter) {
      return false;
    }
    if (q) {
      const hay = `${program.name} ${program.id} ${program.institution} ${program.category} ${program.level}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (options.sortBy === 'alpha') {
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (options.sortBy === 'enrolled') {
    return [...filtered].sort((a, b) => b.enrollmentsCount - a.enrollmentsCount);
  }
  return [...filtered].sort((a, b) => b.updatedOrder - a.updatedOrder);
}

export function validateCreateProgramInput(input: CreateAdminProgramInput): string | null {
  if (!input.name.trim() || input.name.trim().length < 3) {
    return 'Program name must be at least 3 characters.';
  }
  if (!input.code.trim() || !/^[A-Za-z0-9-]{4,32}$/.test(input.code.trim())) {
    return 'Program code must be 4–32 alphanumeric or hyphen characters (e.g., PRG-2026-412).';
  }
  if (!input.institution.trim()) {
    return 'Primary institution is required.';
  }
  if (!Number.isFinite(input.maxCapacity) || input.maxCapacity < 1 || input.maxCapacity > 50000) {
    return 'Max enrollment capacity must be between 1 and 50,000.';
  }
  return null;
}

export function createOrUpdateProgramRecord(
  programs: AdminManagedProgramRecord[],
  input: CreateAdminProgramInput,
  actorName: string,
  editingProgramId?: string | null
): { nextPrograms: AdminManagedProgramRecord[]; record: AdminManagedProgramRecord } {
  const cleanCode = input.code.trim().toUpperCase();
  const cleanName = input.name.trim();
  const cleanInstName = input.institution.replace(/\s*\(INS-\d+\)$/, '').trim();
  const instMatch = ADMIN_PROGRAM_INSTITUTIONS.find((i) => i.name === cleanInstName);
  const selectedCourses = CATALOG_ELIGIBLE_COURSES.filter((c) =>
    input.selectedCourseIds.includes(c.id)
  );
  const linkedCourses =
    selectedCourses.length > 0 ? selectedCourses : CATALOG_ELIGIBLE_COURSES.slice(0, 3);
  const nextStatus: AdminProgramStatus = input.saveAsDraft ? 'Draft' : 'Active';
  const todayLabel = 'Dec 6, 2026';
  const maxOrder = programs.reduce((max, item) => Math.max(max, item.updatedOrder), 600);

  if (editingProgramId) {
    let updatedRecord: AdminManagedProgramRecord | null = null;
    const nextPrograms = programs.map((existing) => {
      if (existing.id !== editingProgramId) return existing;
      updatedRecord = {
        ...existing,
        name: cleanName,
        initials: getProgramInitials(cleanName),
        institution: cleanInstName,
        institutionCode: instMatch?.code || existing.institutionCode,
        category: input.category,
        level: input.level,
        deliveryMode: input.deliveryMode,
        duration: input.duration.trim() || existing.duration,
        language: input.language.trim() || 'English',
        targetAudience: input.targetAudience.trim() || existing.targetAudience,
        description: input.description.trim() || existing.description,
        maxCapacity: input.maxCapacity,
        requireInstitutionApproval: input.requireInstitutionApproval,
        visibleInCatalog: input.visibleInCatalog,
        coursesCount: linkedCourses.length,
        linkedCourses,
        status: nextStatus,
        updatedAt: todayLabel,
        updatedOrder: maxOrder + 10,
        activityHistory: [
          {
            id: `act-${Date.now()}`,
            summary: input.saveAsDraft
              ? 'Program configuration updated and saved as Draft'
              : 'Program configuration updated and published to catalog',
            actor: actorName,
            date: todayLabel,
          },
          ...existing.activityHistory,
        ],
      };
      return updatedRecord;
    });
    if (updatedRecord) {
      return { nextPrograms, record: updatedRecord };
    }
  }

  const uniqueCode = programs.some((p) => p.id === cleanCode)
    ? `${cleanCode}-${programs.length + 1}`
    : cleanCode;

  const newRecord: AdminManagedProgramRecord = {
    id: uniqueCode,
    name: cleanName,
    initials: getProgramInitials(cleanName),
    institution: cleanInstName,
    institutionCode: instMatch?.code || 'INS-1042',
    category: input.category,
    level: input.level,
    deliveryMode: input.deliveryMode,
    duration: input.duration.trim() || '24 Weeks',
    language: input.language.trim() || 'English',
    targetAudience: input.targetAudience.trim() || 'Software engineers and domain specialists',
    description:
      input.description.trim() ||
      `${cleanName} structured academic track governed by ${cleanInstName}.`,
    objectives:
      'Deliver verifiable competency mastery across core curriculum courses and capstone assessments.',
    maxCapacity: input.maxCapacity,
    requireInstitutionApproval: input.requireInstitutionApproval,
    visibleInCatalog: input.visibleInCatalog,
    coursesCount: linkedCourses.length,
    enrollmentsCount: 0,
    activeLearnersCount: 0,
    completedLearnersCount: 0,
    status: nextStatus,
    updatedAt: todayLabel,
    updatedOrder: maxOrder + 10,
    linkedCourses,
    instructorsSummary: `Assigned ${cleanInstName} faculty leads (${linkedCourses.length} courses)`,
    activityHistory: [
      {
        id: `act-${Date.now()}`,
        summary: input.saveAsDraft
          ? `Program created as Draft under ${cleanInstName}`
          : `Program published to ${cleanInstName} catalog`,
        actor: actorName,
        date: todayLabel,
      },
    ],
  };

  return {
    nextPrograms: [newRecord, ...programs],
    record: newRecord,
  };
}

export function applyProgramStatusMutation(
  programs: AdminManagedProgramRecord[],
  programId: string,
  nextStatus: AdminProgramStatus,
  actorName: string,
  reason?: string
): AdminManagedProgramRecord[] {
  const cleanReason = reason?.trim();
  const todayLabel = 'Dec 6, 2026';
  const maxOrder = programs.reduce((max, item) => Math.max(max, item.updatedOrder), 600);

  return programs.map((program) => {
    if (program.id !== programId) return program;
    const summary = cleanReason
      ? `Status changed from ${program.status} to ${nextStatus} — ${cleanReason}`
      : `Status changed from ${program.status} to ${nextStatus}`;

    return {
      ...program,
      status: nextStatus,
      visibleInCatalog: nextStatus === 'Active' ? true : nextStatus === 'Archived' ? false : program.visibleInCatalog,
      updatedAt: todayLabel,
      updatedOrder: maxOrder + 10,
      activityHistory: [
        {
          id: `act-${Date.now()}-${program.id}`,
          summary,
          actor: actorName,
          date: todayLabel,
          reason: cleanReason,
        },
        ...program.activityHistory,
      ],
    };
  });
}

export function applyBulkProgramAction(
  programs: AdminManagedProgramRecord[],
  programIds: string[],
  action: 'publish' | 'suspend' | 'archive',
  actorName: string,
  reason?: string
): AdminManagedProgramRecord[] {
  const idSet = new Set(programIds);
  const targetStatus: AdminProgramStatus =
    action === 'publish' ? 'Active' : action === 'suspend' ? 'Suspended' : 'Archived';
  const cleanReason = reason?.trim();
  const todayLabel = 'Dec 6, 2026';
  const maxOrder = programs.reduce((max, item) => Math.max(max, item.updatedOrder), 600);

  return programs.map((program) => {
    if (!idSet.has(program.id)) return program;
    const summary = cleanReason
      ? `Bulk ${action} applied (${program.status} -> ${targetStatus}) — ${cleanReason}`
      : `Bulk ${action} applied (${program.status} -> ${targetStatus})`;
    return {
      ...program,
      status: targetStatus,
      visibleInCatalog: targetStatus === 'Active' ? true : false,
      updatedAt: todayLabel,
      updatedOrder: maxOrder + 10,
      activityHistory: [
        {
          id: `act-${Date.now()}-${program.id}`,
          summary,
          actor: actorName,
          date: todayLabel,
          reason: cleanReason,
        },
        ...program.activityHistory,
      ],
    };
  });
}

export function addCourseToProgramRecord(
  programs: AdminManagedProgramRecord[],
  programId: string,
  courseId: string,
  actorName: string
): AdminManagedProgramRecord[] {
  const course = CATALOG_ELIGIBLE_COURSES.find((c) => c.id === courseId);
  if (!course) return programs;
  const todayLabel = 'Dec 6, 2026';
  const maxOrder = programs.reduce((max, item) => Math.max(max, item.updatedOrder), 600);

  return programs.map((program) => {
    if (program.id !== programId) return program;
    if (program.linkedCourses.some((c) => c.id === course.id)) return program;
    const nextCourses = [...program.linkedCourses, course];
    return {
      ...program,
      linkedCourses: nextCourses,
      coursesCount: program.coursesCount + 1,
      updatedAt: todayLabel,
      updatedOrder: maxOrder + 10,
      activityHistory: [
        {
          id: `act-${Date.now()}-${course.id}`,
          summary: `Course ${course.code} (${course.title}) linked to ${course.term}`,
          actor: actorName,
          date: todayLabel,
        },
        ...program.activityHistory,
      ],
    };
  });
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildAdminProgramsCsv(programs: AdminManagedProgramRecord[]): string {
  const header = [
    'Program ID',
    'Program Name',
    'Institution',
    'Category',
    'Academic Level',
    'Delivery Mode',
    'Courses',
    'Enrollments',
    'Duration',
    'Status',
    'Last Updated',
  ];
  const rows = programs.map((p) =>
    [
      p.id,
      p.name,
      p.institution,
      p.category,
      p.level,
      p.deliveryMode,
      p.coursesCount,
      p.enrollmentsCount,
      p.duration,
      p.status,
      p.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
