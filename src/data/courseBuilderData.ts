import {
  BuilderAssessmentItem,
  BuilderLessonItem,
  BuilderLessonKind,
  BuilderModuleItem,
  BuilderResourceItem,
  CourseBuilderDraft,
  CourseBuilderSectionId,
} from '../types/edvoskill';

export const COURSE_BUILDER_CATEGORIES = [
  'Software Architecture',
  'Web Engineering',
  'Artificial Intelligence',
  'Business & Management',
  'Cloud Computing',
  'Data Science',
];

export const COURSE_BUILDER_SECTIONS: {
  id: CourseBuilderSectionId;
  label: string;
  icon: string;
}[] = [
  { id: 'overview', label: 'Course Overview', icon: 'space_dashboard' },
  { id: 'info', label: 'Course Information', icon: 'description' },
  { id: 'curriculum', label: 'Curriculum', icon: 'account_tree' },
  { id: 'materials', label: 'Learning Materials', icon: 'folder_open' },
  { id: 'assessments', label: 'Assessments', icon: 'quiz' },
  { id: 'pricing', label: 'Pricing & Enrollment', icon: 'payments' },
  { id: 'settings', label: 'Course Settings', icon: 'tune' },
  { id: 'review', label: 'Review & Publish', icon: 'fact_check' },
];

export const INITIAL_COURSE_BUILDER_DRAFTS: Record<string, CourseBuilderDraft> = {
  'inst-ts-system-design': {
    id: 'inst-ts-system-design',
    title: 'TypeScript System Design',
    shortDescription:
      'Type-safe domain modeling, generics, and scalable monorepo patterns for engineering teams.',
    category: 'Software Architecture',
    level: 'Intermediate',
    objectives:
      'Design discriminated unions for domain state, author type-safe API contracts, and structure shared packages.',
    status: 'Draft',
    tone: 'primary',
    updatedLabel: 'All changes saved · Just now',
    modules: [
      {
        id: 'mod-ts-1',
        title: 'Type-Safe Domain Modeling',
        collapsed: false,
        lessons: [
          {
            id: 'les-ts-1',
            title: 'Discriminated Unions',
            kind: 'video',
            durationLabel: '14m',
            notes:
              'Model finite domain states with tagged union types to eliminate impossible runtime combinations.',
            freePreview: true,
          },
          {
            id: 'les-ts-2',
            title: 'Branded Primitives',
            kind: 'text',
            durationLabel: '8m',
            notes:
              'Use nominal branding patterns for IDs, currencies, and validated tokens across module boundaries.',
            freePreview: false,
          },
        ],
      },
      {
        id: 'mod-ts-2',
        title: 'Generics & API Contracts',
        collapsed: false,
        lessons: [
          {
            id: 'les-ts-3',
            title: 'Type Inference Check',
            kind: 'quiz',
            durationLabel: '15m',
            notes:
              'Assess mastery of conditional types, mapped API schemas, and strict inference constraints.',
            freePreview: false,
          },
        ],
      },
    ],
    resources: [
      {
        id: 'res-ts-1',
        name: 'TypeScript_Domain_CheatSheet.pdf',
        metaLabel: 'PDF Document · 1.4 MB',
        moduleLabel: 'Module 01',
        statusLabel: 'Uploaded',
      },
      {
        id: 'res-ts-2',
        name: 'Monorepo_Architecture_Slides.pptx',
        metaLabel: 'Presentation · 4.2 MB',
        moduleLabel: 'Module 02',
        statusLabel: 'Uploaded',
      },
    ],
    assessments: [
      {
        id: 'asmt-ts-1',
        title: 'Type Inference Check',
        kind: 'Quiz',
        moduleLabel: 'Module 02',
        marks: 20,
        targetRoute: '/assessment',
      },
    ],
    enrollmentType: 'free',
    enrollmentAvailability: 'Open Enrollment',
    priceUsd: 79,
    maxCapacity: '',
    certificateEligible: true,
    discussionsEnabled: true,
    cohortPacingReminders: true,
  },
  'inst-full-stack-web': {
    id: 'inst-full-stack-web',
    title: 'Full-Stack Web Engineering',
    shortDescription:
      'Production React, RESTful Express services, relational schemas, and end-to-end deployment.',
    category: 'Web Engineering',
    level: 'Intermediate',
    objectives:
      'Architect clean frontend components, build authenticated Node/Express routes, and manage database migrations.',
    status: 'Published',
    tone: 'secondary',
    updatedLabel: 'Updated Dec 4, 2026',
    modules: [
      {
        id: 'mod-fsw-1',
        title: 'Modern Frontend Architecture',
        collapsed: false,
        lessons: [
          {
            id: 'les-fsw-1',
            title: 'Component Boundaries & State',
            kind: 'video',
            durationLabel: '18m',
            notes: 'Organize composable UI state with predictable data flow and strong types.',
            freePreview: true,
          },
          {
            id: 'les-fsw-2',
            title: 'Accessible Form Validation Lab',
            kind: 'lab',
            durationLabel: '25m',
            notes: 'Implement keyboard-accessible validation with live announcements.',
            freePreview: false,
          },
        ],
      },
      {
        id: 'mod-fsw-2',
        title: 'Server APIs & Persistence',
        collapsed: false,
        lessons: [
          {
            id: 'les-fsw-3',
            title: 'REST Contract Design',
            kind: 'text',
            durationLabel: '12m',
            notes: 'Structure predictable JSON responses, status codes, and bearer token auth.',
            freePreview: false,
          },
        ],
      },
    ],
    resources: [
      {
        id: 'res-fsw-1',
        name: 'REST_API_Design_Checklist.pdf',
        metaLabel: 'PDF Document · 980 KB',
        moduleLabel: 'Module 02',
        statusLabel: 'Uploaded',
      },
    ],
    assessments: [
      {
        id: 'asmt-fsw-1',
        title: 'Full-Stack SRS & API Spec',
        kind: 'Assignment',
        moduleLabel: 'Module 02',
        marks: 40,
        targetRoute: '/assignments',
      },
    ],
    enrollmentType: 'paid',
    enrollmentAvailability: 'Open Enrollment',
    priceUsd: 79,
    maxCapacity: '250',
    certificateEligible: true,
    discussionsEnabled: true,
    cohortPacingReminders: true,
  },
  'inst-ai-agents': {
    id: 'inst-ai-agents',
    title: 'AI Agents & Prompt Systems',
    shortDescription:
      'Design reliable tool-calling workflows, deterministic evaluations, and guarded production prompts.',
    category: 'Artificial Intelligence',
    level: 'Professional',
    objectives:
      'Build multi-step agent loops with structured outputs, evaluation harnesses, and fallback policies.',
    status: 'Published',
    tone: 'primary',
    updatedLabel: 'Updated Dec 2, 2026',
    modules: [
      {
        id: 'mod-ai-1',
        title: 'Tool-Calling & Orchestration',
        collapsed: false,
        lessons: [
          {
            id: 'les-ai-1',
            title: 'Schema-Validated Function Calling',
            kind: 'video',
            durationLabel: '16m',
            notes: 'Constrain model tool invocations with strict JSON schemas and retries.',
            freePreview: true,
          },
          {
            id: 'les-ai-2',
            title: 'Agent Evaluation Harness',
            kind: 'lab',
            durationLabel: '30m',
            notes: 'Score agent reliability across regression prompts and latency budgets.',
            freePreview: false,
          },
        ],
      },
    ],
    resources: [
      {
        id: 'res-ai-1',
        name: 'Agent_Safety_Rubric.pdf',
        metaLabel: 'PDF Document · 1.1 MB',
        moduleLabel: 'Module 01',
        statusLabel: 'Uploaded',
      },
    ],
    assessments: [
      {
        id: 'asmt-ai-1',
        title: 'Tool-Calling Reliability Quiz',
        kind: 'Quiz',
        moduleLabel: 'Module 01',
        marks: 25,
        targetRoute: '/assessment',
      },
    ],
    enrollmentType: 'paid',
    enrollmentAvailability: 'Open Enrollment',
    priceUsd: 99,
    maxCapacity: '150',
    certificateEligible: true,
    discussionsEnabled: true,
    cohortPacingReminders: false,
  },
};

export function createDefaultCourseDraft(
  courseId?: string,
  overrides?: Partial<Pick<CourseBuilderDraft, 'title' | 'category' | 'status' | 'tone'>>
): CourseBuilderDraft {
  const cleanId = courseId?.trim() || 'inst-ts-system-design';
  const preset = INITIAL_COURSE_BUILDER_DRAFTS[cleanId];
  if (preset) {
    return {
      ...preset,
      modules: preset.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((l) => ({ ...l })),
      })),
      resources: preset.resources.map((r) => ({ ...r })),
      assessments: preset.assessments.map((a) => ({ ...a })),
      ...overrides,
    };
  }

  const title = overrides?.title || 'Untitled Course Draft';
  const category = overrides?.category || 'Software Architecture';

  return {
    id: cleanId,
    title,
    shortDescription: `Practical foundations, guided exercises, and assessments for ${title}.`,
    category,
    level: 'Intermediate',
    objectives: `Master core concepts and deliver an applied capstone project in ${category}.`,
    status: overrides?.status || 'Draft',
    tone: overrides?.tone || 'primary',
    updatedLabel: 'All changes saved · Just now',
    modules: [
      {
        id: `${cleanId}-mod-1`,
        title: 'Foundations & Orientation',
        collapsed: false,
        lessons: [
          {
            id: `${cleanId}-les-1`,
            title: `Welcome to ${title}`,
            kind: 'video',
            durationLabel: '6m',
            notes: 'Course roadmap, learning goals, and workspace orientation.',
            freePreview: true,
          },
        ],
      },
    ],
    resources: [],
    assessments: [],
    enrollmentType: 'free',
    enrollmentAvailability: 'Open Enrollment',
    priceUsd: 79,
    maxCapacity: '',
    certificateEligible: true,
    discussionsEnabled: true,
    cohortPacingReminders: true,
  };
}

export interface BuilderChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  sectionId: CourseBuilderSectionId;
}

export interface BuilderReadinessSummary {
  items: BuilderChecklistItem[];
  completedCount: number;
  totalCount: number;
  percent: number;
  canPublish: boolean;
  totalLessons: number;
}

export function computeBuilderReadiness(draft: CourseBuilderDraft): BuilderReadinessSummary {
  const totalLessons = draft.modules.reduce((acc, mod) => acc + mod.lessons.length, 0);
  const hasInfo =
    draft.title.trim().length >= 3 &&
    draft.shortDescription.trim().length >= 10 &&
    draft.objectives.trim().length >= 10;
  const hasCurriculum = draft.modules.length > 0 && totalLessons > 0;
  const hasMaterialsOrAssessments = draft.resources.length > 0 || draft.assessments.length > 0;
  const hasValidPricing =
    draft.enrollmentType === 'free' || (Number.isFinite(draft.priceUsd) && draft.priceUsd > 0);

  const items: BuilderChecklistItem[] = [
    {
      id: 'chk-info',
      label: 'Course Title, Description & Learning Objectives',
      completed: hasInfo,
      sectionId: 'info',
    },
    {
      id: 'chk-curriculum',
      label: 'Curriculum & Lessons Configured',
      completed: hasCurriculum,
      sectionId: 'curriculum',
    },
    {
      id: 'chk-materials',
      label: 'Learning Materials or Module Assessments Linked',
      completed: hasMaterialsOrAssessments,
      sectionId: 'materials',
    },
    {
      id: 'chk-pricing',
      label: 'Pricing, Enrollment & Visibility Settings',
      completed: hasValidPricing,
      sectionId: 'pricing',
    },
  ];

  const completedCount = items.filter((i) => i.completed).length;
  const totalCount = items.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const canPublish = hasInfo && hasCurriculum && hasValidPricing;

  return {
    items,
    completedCount,
    totalCount,
    percent,
    canPublish,
    totalLessons,
  };
}

export function addModuleToDraft(
  draft: CourseBuilderDraft,
  title: string
): CourseBuilderDraft {
  const cleanTitle = title.trim();
  if (!cleanTitle) return draft;
  const nextModule: BuilderModuleItem = {
    id: `mod-${Date.now()}-${draft.modules.length + 1}`,
    title: cleanTitle,
    collapsed: false,
    lessons: [],
  };
  return {
    ...draft,
    modules: [...draft.modules, nextModule],
  };
}

export function addLessonToModule(
  draft: CourseBuilderDraft,
  moduleId: string,
  lesson: { title: string; kind: BuilderLessonKind; durationLabel?: string }
): CourseBuilderDraft {
  const cleanTitle = lesson.title.trim();
  if (!cleanTitle) return draft;
  const newLesson: BuilderLessonItem = {
    id: `les-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: cleanTitle,
    kind: lesson.kind,
    durationLabel: lesson.durationLabel?.trim() || (lesson.kind === 'quiz' ? '15m' : '10m'),
    notes: `Structured notes and hands-on guidance for ${cleanTitle}.`,
    freePreview: false,
  };
  return {
    ...draft,
    modules: draft.modules.map((m) =>
      m.id === moduleId ? { ...m, collapsed: false, lessons: [...m.lessons, newLesson] } : m
    ),
  };
}

export function updateLessonInDraft(
  draft: CourseBuilderDraft,
  moduleId: string,
  lessonId: string,
  updates: Partial<Pick<BuilderLessonItem, 'title' | 'kind' | 'durationLabel' | 'notes' | 'freePreview'>>
): CourseBuilderDraft {
  return {
    ...draft,
    modules: draft.modules.map((m) =>
      m.id !== moduleId
        ? m
        : {
            ...m,
            lessons: m.lessons.map((l) => (l.id === lessonId ? { ...l, ...updates } : l)),
          }
    ),
  };
}

export function removeLessonFromModule(
  draft: CourseBuilderDraft,
  moduleId: string,
  lessonId: string
): CourseBuilderDraft {
  return {
    ...draft,
    modules: draft.modules.map((m) =>
      m.id !== moduleId
        ? m
        : { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
    ),
  };
}

export function moveModuleInDraft(
  draft: CourseBuilderDraft,
  moduleId: string,
  direction: 'up' | 'down'
): CourseBuilderDraft {
  const idx = draft.modules.findIndex((m) => m.id === moduleId);
  if (idx === -1) return draft;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= draft.modules.length) return draft;
  const copy = [...draft.modules];
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return { ...draft, modules: copy };
}

export function addResourceToDraft(
  draft: CourseBuilderDraft,
  resource: Omit<BuilderResourceItem, 'id'>
): CourseBuilderDraft {
  if (!resource.name.trim()) return draft;
  return {
    ...draft,
    resources: [
      ...draft.resources,
      {
        id: `res-${Date.now()}-${draft.resources.length + 1}`,
        ...resource,
        name: resource.name.trim(),
      },
    ],
  };
}

export function addAssessmentToDraft(
  draft: CourseBuilderDraft,
  assessment: Omit<BuilderAssessmentItem, 'id'>
): CourseBuilderDraft {
  if (!assessment.title.trim()) return draft;
  return {
    ...draft,
    assessments: [
      ...draft.assessments,
      {
        id: `asmt-${Date.now()}-${draft.assessments.length + 1}`,
        ...assessment,
        title: assessment.title.trim(),
      },
    ],
  };
}
