import {
  DashboardTask,
  LearningWorkspaceData,
  WorkspaceLesson,
} from '../types/edvoskill';
import { resolveCourseDetail } from './courseDetailsData';

export const WORKSPACE_TASKS: DashboardTask[] = [
  {
    id: 'reusable-component-library',
    title: 'Reusable Component Library',
    course: 'Module 02 · Complete Full Stack Web Development',
    dueLabel: 'Due Dec 10, 2026 · Pending',
    status: 'due-soon',
    actionLabel: 'Open',
    kind: 'assignment',
  },
  {
    id: 'frontend-architecture-quiz',
    title: 'Frontend Architecture Quiz',
    course: 'Module 02 · Complete Full Stack Web Development',
    dueLabel: 'Due Dec 12, 2026 · Ready',
    status: 'upcoming',
    actionLabel: 'Open',
    kind: 'quiz',
  },
];

export const WORKSPACE_AI_SHORTCUTS: string[] = [
  'Explain this lesson in simple terms',
  'Summarize the key concepts',
  'Give me a practical example',
  'Create practice questions',
];

const FULL_STACK_WORKSPACE: LearningWorkspaceData = {
  courseId: 'full-stack-web',
  courseTitle: 'Complete Full Stack Web Development',
  defaultLessonId: 'react-component-architecture',
  initialCompletedLessonIds: [
    'welcome-course',
    'environment-setup',
    'css-layout-responsive',
  ],
  modules: [
    {
      id: 'ws-mod-1',
      numberLabel: 'Module 01',
      title: 'Introduction & Setup',
      statusLabel: 'Completed',
      lessons: [
        {
          id: 'welcome-course',
          number: 1,
          moduleId: 'ws-mod-1',
          moduleLabel: 'Module 01 · Introduction',
          title: 'Welcome to the Course',
          shortTitle: '1. Welcome to the Course',
          durationLabel: '03:45',
          durationSeconds: 225,
          kindLabel: 'Video Lesson',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Meet your curriculum roadmap, capstone architecture goals, and how weekly guided labs build production full-stack fluency.',
          objectives: [
            'Understand how frontend, API, and database modules connect across the 4-stage track.',
            'Configure your study cadence and EdvoAI Copilot workflow.',
          ],
          keyConcepts: ['Course Roadmap', 'Capstone Milestones', 'Local Tooling'],
          captionExcerpt:
            '"Every project in this track builds incrementally toward a deployed full-stack architecture."',
          codePreviewTitle: 'roadmap.config.ts',
          codeLines: [
            'export const trackMilestones = [',
            '  "01 · Environment & Tooling",',
            '  "02 · Composable React UI",',
            '  "03 · Typed REST & PostgreSQL",',
            '  "04 · Production Deployment",',
            '];',
          ],
        },
        {
          id: 'environment-setup',
          number: 2,
          moduleId: 'ws-mod-1',
          moduleLabel: 'Module 01 · Introduction',
          title: 'Development Environment Setup',
          shortTitle: '2. Environment Setup',
          durationLabel: '25:00',
          durationSeconds: 1500,
          kindLabel: 'Guided Lab',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Configure Node.js LTS, TypeScript strict checking, ESLint, and Git hooks for repeatable local engineering.',
          objectives: [
            'Verify Node.js runtime versions and workspace dependencies.',
            'Enable strict TypeScript compiler diagnostics before shipping code.',
          ],
          keyConcepts: ['TypeScript Strictness', 'Node.js Tooling', 'Editor Diagnostics'],
          captionExcerpt:
            '"Consistent compiler checks catch integration mismatches long before runtime."',
          codePreviewTitle: 'tsconfig.json',
          codeLines: [
            '{',
            '  "compilerOptions": {',
            '    "target": "ES2022",',
            '    "strict": true,',
            '    "noEmit": true',
            '  }',
            '}',
          ],
        },
      ],
    },
    {
      id: 'ws-mod-2',
      numberLabel: 'Module 02',
      title: 'Frontend Development',
      statusLabel: 'In Progress',
      lessons: [
        {
          id: 'css-layout-responsive',
          number: 3,
          moduleId: 'ws-mod-2',
          moduleLabel: 'Module 02 · Frontend Development',
          title: 'CSS Layout and Responsive Design',
          shortTitle: '3. CSS Layout & Responsive',
          durationLabel: '55:00',
          durationSeconds: 3300,
          kindLabel: 'Video Lesson',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Master CSS Grid, Flexbox alignment, fluid spacing, and responsive breakpoints without horizontal overflow.',
          objectives: [
            'Combine 12-column Grid regions with Flexbox component rows.',
            'Enforce consistent spacing math across mobile and 1440px viewports.',
          ],
          keyConcepts: ['CSS Grid', 'Flexbox', 'Responsive Breakpoints'],
          captionExcerpt:
            '"Use CSS Grid for two-dimensional page structure and Flexbox for linear alignment."',
          codePreviewTitle: 'DashboardGrid.tsx',
          codeLines: [
            '<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">',
            '  <main className="lg:col-span-8 flex flex-col gap-6" />',
            '  <aside className="lg:col-span-4 lg:sticky lg:top-20" />',
            '</div>',
          ],
        },
        {
          id: 'react-component-architecture',
          number: 4,
          moduleId: 'ws-mod-2',
          moduleLabel: 'Module 02 · Frontend Development',
          title: 'Understanding React Component Architecture',
          shortTitle: '4. React Component Architecture',
          durationLabel: '24:10',
          durationSeconds: 1450,
          kindLabel: 'Video Lesson',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'In this lesson, you will understand how React components organize application interfaces and how reusable components improve frontend development.',
          objectives: [
            'Decompose complex user interfaces into focused, composable React components.',
            'Design unidirectional prop contracts with TypeScript interfaces.',
            'Avoid prop drilling by structuring layout and container components cleanly.',
          ],
          keyConcepts: [
            'Component Composition',
            'Props & Children',
            'Presentational vs Container',
            'Reusability',
          ],
          captionExcerpt:
            '"By isolating UI state inside well-defined component boundaries, your application stays predictable as it scales."',
          codePreviewTitle: 'CourseCard.tsx',
          codeLines: [
            'interface CourseCardProps {',
            '  title: string;',
            '  progress: number;',
            '  onResume: () => void;',
            '}',
            '',
            'export function CourseCard({',
            '  title,',
            '  progress,',
            '  onResume,',
            '}: CourseCardProps) {',
            '  return (',
            '    <button onClick={onResume}>',
            '      {title} · {progress}%',
            '    </button>',
            '  );',
            '}',
          ],
        },
        {
          id: 'state-management-hooks',
          number: 5,
          moduleId: 'ws-mod-2',
          moduleLabel: 'Module 02 · Frontend Development',
          title: 'State Management & Hooks',
          shortTitle: '5. State Management & Hooks',
          durationLabel: '38:00',
          durationSeconds: 2280,
          kindLabel: 'Guided Lab',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Derive state cleanly with useMemo, synchronize async requests with useEffect cleanup, and colocate state where it belongs.',
          objectives: [
            'Distinguish derived values from source state to avoid sync bugs.',
            'Cancel stale async requests cleanly during rapid navigation.',
          ],
          keyConcepts: ['Derived State', 'useEffect Cleanup', 'Custom Hooks'],
          captionExcerpt:
            '"If a value can be computed from existing props or state, derive it during render instead of duplicating it."',
          codePreviewTitle: 'useCourseProgress.ts',
          codeLines: [
            'const averageProgress = useMemo(() => {',
            '  if (!courses.length) return 0;',
            '  return Math.round(totalPct / courses.length);',
            '}, [courses]);',
          ],
        },
      ],
    },
    {
      id: 'ws-mod-3',
      numberLabel: 'Module 03',
      title: 'Backend Development',
      statusLabel: 'Available',
      lessons: [
        {
          id: 'building-rest-apis',
          number: 6,
          moduleId: 'ws-mod-3',
          moduleLabel: 'Module 03 · Backend Development',
          title: 'Building REST APIs',
          shortTitle: '6. Building REST APIs',
          durationLabel: '55:00',
          durationSeconds: 3300,
          kindLabel: 'Guided Lab',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Design authenticated Express routes with explicit status codes, input validation, and clean JSON contracts.',
          objectives: [
            'Validate every request payload before mutating server state.',
            'Enforce Bearer token verification on user-scoped endpoints.',
          ],
          keyConcepts: ['REST Contracts', 'Input Validation', 'Bearer Auth'],
          captionExcerpt:
            '"Treat every incoming request parameter as untrusted until validated on the server."',
          codePreviewTitle: 'server.ts',
          codeLines: [
            'app.post("/api/dashboard/enroll", (req, res) => {',
            '  const user = authenticateUser(req, res);',
            '  if (!user) return;',
            '  // Validate catalog allowlist before updating state',
            '});',
          ],
        },
        {
          id: 'database-integration',
          number: 7,
          moduleId: 'ws-mod-3',
          moduleLabel: 'Module 03 · Backend Development',
          title: 'Database Integration & Persistence',
          shortTitle: '7. Database Integration',
          durationLabel: '50:00',
          durationSeconds: 3000,
          kindLabel: 'Guided Lab',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Model normalized tables, parameterized queries, and transactional updates for multi-user workspaces.',
          objectives: [
            'Write parameterized queries preventing injection vulnerabilities.',
            'Keep relational foreign keys consistent across user enrollments.',
          ],
          keyConcepts: ['Relational Modeling', 'Parameterized Queries', 'Transactions'],
          captionExcerpt:
            '"Parameterized queries separate SQL structure from user-supplied values at the driver boundary."',
          codePreviewTitle: 'schema.sql',
          codeLines: [
            'SELECT id, title, completed_lessons',
            'FROM enrollments',
            'WHERE user_id = $1;',
          ],
        },
      ],
    },
    {
      id: 'ws-mod-4',
      numberLabel: 'Module 04',
      title: 'Final Project',
      statusLabel: 'Available',
      lessons: [
        {
          id: 'capstone-implementation',
          number: 8,
          moduleId: 'ws-mod-4',
          moduleLabel: 'Module 04 · Final Project',
          title: 'Full Stack Implementation & Review',
          shortTitle: '8. Full Stack Capstone',
          durationLabel: '60:00',
          durationSeconds: 3600,
          kindLabel: 'Capstone Project',
          updatedLabel: 'Updated Nov 24, 2026',
          description:
            'Integrate frontend components, authenticated REST endpoints, and automated verification checks into a production build.',
          objectives: [
            'Verify end-to-end flows across authentication, state sync, and accessibility.',
            'Ship a type-checked, cleanly bundled Vite + Express application.',
          ],
          keyConcepts: ['End-to-End Integration', 'Accessibility Audit', 'Production Build'],
          captionExcerpt:
            '"Ship with automated type checking, build verification, and end-to-end API smoke tests."',
          codePreviewTitle: 'verify.mjs',
          codeLines: [
            'npm run lint && npm run build',
            '// All client & server contracts verified',
          ],
        },
      ],
    },
  ],
  resources: [
    {
      id: 'res-notes-pdf',
      title: 'Lesson Notes PDF',
      meta: 'PDF · 1.8 MB · Architecture diagrams & summary',
      icon: 'picture_as_pdf',
      tone: 'primary',
      filename: 'edvoskill-react-architecture-notes.txt',
      content:
        'EdvoSkill Lesson Notes: Understanding React Component Architecture\n\n1. Isolate UI state inside focused component boundaries.\n2. Define strict TypeScript prop interfaces.\n3. Compose layout wrappers using children props instead of deep prop drilling.',
    },
    {
      id: 'res-source-zip',
      title: 'Source Code ZIP',
      meta: 'ZIP · 4.2 MB · Starter & completed component tree',
      icon: 'folder_zip',
      tone: 'secondary',
      filename: 'edvoskill-component-starter.json',
      content: JSON.stringify(
        {
          lesson: 'Understanding React Component Architecture',
          files: ['src/components/CourseCard.tsx', 'src/components/ModuleAccordion.tsx'],
        },
        null,
        2
      ),
    },
    {
      id: 'res-slides',
      title: 'Presentation Slides',
      meta: 'PDF · 3.1 MB · Instructor lecture deck',
      icon: 'slideshow',
      tone: 'primary',
      filename: 'edvoskill-lecture-slides-outline.txt',
      content:
        'Slide 01: Component Trees & Boundaries\nSlide 02: Unidirectional Data Flow\nSlide 03: Presentational vs Container Components\nSlide 04: TypeScript Prop Contracts',
    },
    {
      id: 'res-practice',
      title: 'Practice Materials',
      meta: 'MD · 850 KB · Component refactoring exercises',
      icon: 'assignment',
      tone: 'secondary',
      filename: 'edvoskill-refactoring-exercises.md',
      content:
        '# Component Refactoring Exercises\n\n- Extract CourseHeader into a presentational component.\n- Replace prop drilling with children composition.\n- Add explicit TypeScript types for all callbacks.',
    },
  ],
  discussions: [
    {
      id: 'disc-1',
      author: 'Maya Lin',
      postedAt: '2 days ago',
      question:
        'When should we split a form component into smaller field components vs keeping validation in one parent?',
      reply: {
        author: 'Dr. Elena Rostova',
        roleLabel: 'Instructor',
        body: 'Split field inputs when they carry reusable formatting or accessibility logic, while keeping cross-field validation at the form level.',
      },
    },
  ],
  initialNotes: [
    {
      id: 'note-seed-1',
      timestampLabel: '06:18',
      createdAtLabel: 'Dec 6, 2026',
      text: 'Prefer composition with children props over deeply nested configuration props for layout cards.',
    },
  ],
};

export function resolveLearningWorkspace(courseId?: string | null): LearningWorkspaceData {
  if (!courseId || courseId === 'full-stack-web') {
    return FULL_STACK_WORKSPACE;
  }

  const detail = resolveCourseDetail(courseId);
  let lessonCounter = 0;

  const modules = detail.modules.map((mod, mIdx) => {
    const lessons: WorkspaceLesson[] = mod.lessons.map((les) => {
      lessonCounter += 1;
      const parts = les.duration.split(':').map((n) => Number(n));
      const durationSeconds =
        parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])
          ? parts[0] * 60 + parts[1]
          : 900;

      return {
        id: les.id,
        number: lessonCounter,
        moduleId: mod.id,
        moduleLabel: `${mod.numberLabel} · ${mod.title}`,
        title: les.title,
        shortTitle: `${lessonCounter}. ${les.title}`,
        durationLabel: les.duration,
        durationSeconds,
        kindLabel: les.kindLabel,
        updatedLabel: detail.updatedLabel,
        description: `${detail.subtitle} Focus area: ${les.title} inside ${mod.title}.`,
        objectives: detail.outcomes.slice(0, 3),
        keyConcepts: detail.instructorExpertise,
        captionExcerpt: `"Applying ${les.title} cleanly keeps ${detail.category} systems resilient in production."`,
        codePreviewTitle: `${detail.id}.module${mIdx + 1}.ts`,
        codeLines: [
          `// ${detail.title}`,
          `export const lessonTopic = "${les.title}";`,
          `export const instructor = "${detail.instructorName}";`,
          `// Duration: ${les.duration} (${les.kindLabel})`,
        ],
      };
    });

    return {
      id: mod.id,
      numberLabel: mod.numberLabel,
      title: mod.title,
      statusLabel: mIdx === 0 ? ('In Progress' as const) : ('Available' as const),
      lessons,
    };
  });

  const firstLessonId = modules[0]?.lessons[0]?.id || FULL_STACK_WORKSPACE.defaultLessonId;

  return {
    ...FULL_STACK_WORKSPACE,
    courseId: detail.id,
    courseTitle: detail.title,
    defaultLessonId: firstLessonId,
    initialCompletedLessonIds: [],
    modules,
  };
}
