import { CatalogCourse, CourseDetailData } from '../types/edvoskill';
import { CATALOG_COURSES } from './discoverCoursesData';

export const FEATURED_FULL_STACK_COURSE_DETAIL: CourseDetailData = {
  id: 'full-stack-web',
  category: 'Software Engineering',
  level: 'Intermediate',
  title: 'Complete Full Stack Web Development',
  subtitle:
    'Learn modern frontend and backend development through structured lessons, practical projects, and hands-on exercises.',
  instructorName: 'Dr. Elena Rostova',
  instructorRole: 'Principal Full Stack Architect & Curriculum Lead',
  instructorBio:
    'Dr. Elena Rostova designs production web platforms and distributed APIs, mentoring engineers on clean TypeScript architecture, relational data modeling, and maintainable cloud deployments.',
  instructorExpertise: ['TypeScript', 'REST & GraphQL APIs', 'PostgreSQL', 'System Design'],
  durationLabel: '18.5 hrs',
  lessonsLabel: '12 lessons',
  language: 'English',
  updatedLabel: 'Updated Nov 24, 2026',
  priceLabel: '$79.00',
  outcomes: [
    'Build responsive frontend applications with modern layout systems.',
    'Understand modern JavaScript and TypeScript patterns.',
    'Develop structured, secure backend REST APIs.',
    'Work with relational databases and schema migrations.',
    'Integrate frontend clients with authenticated backend services.',
    'Build, test, and deploy complete web applications.',
  ],
  curriculumSummary: '4 Modules · 12 Lessons · 18.5 hrs',
  modules: [
    {
      id: 'mod-1',
      numberLabel: 'Module 01',
      title: 'Introduction',
      summary: 'Orientation, local tooling setup, and full-stack roadmap.',
      metaLabel: '3 lessons · 1.5 hrs',
      lessons: [
        {
          id: 'les-1-1',
          title: 'Welcome to the Course',
          kindLabel: 'Video',
          duration: '03:45',
          icon: 'play_circle',
          previewable: true,
        },
        {
          id: 'les-1-2',
          title: 'Development Environment Setup',
          kindLabel: 'Guided Lab',
          duration: '25:00',
          icon: 'terminal',
          previewable: true,
        },
        {
          id: 'les-1-3',
          title: 'Understanding the Learning Path',
          kindLabel: 'Reading',
          duration: '15:00',
          icon: 'article',
        },
      ],
    },
    {
      id: 'mod-2',
      numberLabel: 'Module 02',
      title: 'Frontend Development',
      summary: 'Semantic HTML, responsive CSS systems, and TypeScript fundamentals.',
      metaLabel: '3 lessons · 5.5 hrs',
      lessons: [
        {
          id: 'les-2-1',
          title: 'HTML Fundamentals',
          kindLabel: 'Video',
          duration: '45:00',
          icon: 'play_circle',
        },
        {
          id: 'les-2-2',
          title: 'CSS Layout and Responsive Design',
          kindLabel: 'Video',
          duration: '55:00',
          icon: 'play_circle',
        },
        {
          id: 'les-2-3',
          title: 'JavaScript Essentials',
          kindLabel: 'Guided Lab',
          duration: '60:00',
          icon: 'terminal',
        },
      ],
    },
    {
      id: 'mod-3',
      numberLabel: 'Module 03',
      title: 'Backend Development',
      summary: 'API routing, authentication flows, and relational database modeling.',
      metaLabel: '3 lessons · 6.0 hrs',
      lessons: [
        {
          id: 'les-3-1',
          title: 'Introduction to Backend Architecture',
          kindLabel: 'Video',
          duration: '40:00',
          icon: 'play_circle',
        },
        {
          id: 'les-3-2',
          title: 'Building REST APIs',
          kindLabel: 'Guided Lab',
          duration: '55:00',
          icon: 'terminal',
        },
        {
          id: 'les-3-3',
          title: 'Database Integration',
          kindLabel: 'Guided Lab',
          duration: '50:00',
          icon: 'database',
        },
      ],
    },
    {
      id: 'mod-4',
      numberLabel: 'Module 04',
      title: 'Final Project',
      summary: 'End-to-end capstone architecture, implementation, and review.',
      metaLabel: '3 lessons · 5.5 hrs',
      lessons: [
        {
          id: 'les-4-1',
          title: 'Project Planning',
          kindLabel: 'Reading',
          duration: '30:00',
          icon: 'article',
        },
        {
          id: 'les-4-2',
          title: 'Full Stack Implementation',
          kindLabel: 'Capstone Project',
          duration: '240:00',
          icon: 'assignment',
        },
        {
          id: 'les-4-3',
          title: 'Final Project Review',
          kindLabel: 'Assessment',
          duration: '60:00',
          icon: 'fact_check',
        },
      ],
    },
  ],
  requirements: [
    'Access to a desktop or laptop computer.',
    'Stable internet connection for labs and video lessons.',
    'Basic familiarity with HTML, CSS, or any scripting language.',
  ],
  audiences: [
    'Students transitioning from fundamentals to full-stack builds.',
    'Frontend learners ready to design APIs and databases.',
    'Professionals strengthening end-to-end engineering skills.',
  ],
  tone: 'primary',
};

function buildCourseDetailFromCatalog(course: CatalogCourse): CourseDetailData {
  const formattedPrice =
    course.courseType === 'Free'
      ? 'Free'
      : course.priceLabel.includes('.')
      ? course.priceLabel
      : `${course.priceLabel}.00`;

  return {
    id: course.id,
    category: course.category,
    level: course.level,
    title: course.title,
    subtitle: course.description,
    instructorName: course.instructor,
    instructorRole: `${course.category} Lead Instructor`,
    instructorBio: `${course.instructor} builds production systems and structured curricula in ${course.category}, guiding learners through real-world labs and capstone assessments.`,
    instructorExpertise: [course.category, course.level, 'Practical Labs', 'System Architecture'],
    durationLabel: `${course.durationHours} hrs`,
    lessonsLabel: `${course.lessonsCount} lessons`,
    language: course.language,
    updatedLabel: `Updated ${course.publishedAt}`,
    priceLabel: formattedPrice,
    outcomes: [
      `Master core foundations and workflows in ${course.category}.`,
      `Apply ${course.syllabus[0] || course.firstLesson} in guided hands-on labs.`,
      `Implement ${course.syllabus[1] || 'structured production patterns'} end to end.`,
      `Validate mastery with ${course.syllabus[2] || 'capstone checkpoints'} and assessments.`,
    ],
    curriculumSummary: `${course.syllabus.length + 1} Modules · ${course.lessonsCount} Lessons · ${course.durationHours} hrs`,
    modules: [
      {
        id: `${course.id}-mod-1`,
        numberLabel: 'Module 01',
        title: 'Foundations & Orientation',
        summary: `Core mental models and setup for ${course.title}.`,
        metaLabel: '2 lessons · 40 min',
        lessons: [
          {
            id: `${course.id}-les-1`,
            title: `Welcome to ${course.title}`,
            kindLabel: 'Video',
            duration: '04:15',
            icon: 'play_circle',
            previewable: true,
          },
          {
            id: `${course.id}-les-2`,
            title: course.firstLesson,
            kindLabel: 'Guided Lab',
            duration: '22:00',
            icon: 'terminal',
            previewable: true,
          },
        ],
      },
      ...course.syllabus.map((topic, idx) => ({
        id: `${course.id}-mod-${idx + 2}`,
        numberLabel: `Module 0${idx + 2}`,
        title: topic,
        summary: `Applied walkthroughs, patterns, and exercises covering ${topic}.`,
        metaLabel: '3 lessons · 2.5 hrs',
        lessons: [
          {
            id: `${course.id}-les-${idx + 2}-1`,
            title: `${topic} — Core Concepts`,
            kindLabel: 'Video',
            duration: '35:00',
            icon: 'play_circle',
          },
          {
            id: `${course.id}-les-${idx + 2}-2`,
            title: `${topic} — Hands-On Lab`,
            kindLabel: 'Guided Lab',
            duration: '45:00',
            icon: 'terminal',
          },
          {
            id: `${course.id}-les-${idx + 2}-3`,
            title: `${topic} — Checkpoint Quiz`,
            kindLabel: 'Assessment',
            duration: '20:00',
            icon: 'fact_check',
          },
        ],
      })),
    ],
    requirements: [
      'Access to a desktop or laptop computer.',
      'Stable internet connection for labs and video lessons.',
      'Curiosity and commitment to hands-on practice.',
    ],
    audiences: [
      `Learners building practical proficiency in ${course.category}.`,
      course.level === 'Professional'
        ? 'Industry practitioners and technical leaders seeking applied mastery and credentials.'
        : `${course.level}-level learners seeking guided labs and portfolio projects.`,
      'Engineers looking for structured, verifiable skill progression.',
    ],
    tone: course.tone,
  };
}

export function resolveCourseDetail(courseId?: string | null): CourseDetailData {
  if (!courseId || courseId === 'full-stack-web') {
    return FEATURED_FULL_STACK_COURSE_DETAIL;
  }
  const found = CATALOG_COURSES.find((c) => c.id === courseId);
  return found ? buildCourseDetailFromCatalog(found) : FEATURED_FULL_STACK_COURSE_DETAIL;
}

export interface RelatedCourseCard {
  id: string;
  category: string;
  level: string;
  durationLabel: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  tone: 'primary' | 'secondary';
}

export const DEFAULT_RELATED_COURSES: RelatedCourseCard[] = [
  {
    id: 'ai-agent-workflows',
    category: 'AI & ML',
    level: 'Advanced',
    durationLabel: '7 hrs',
    title: 'AI Agent Workflows in Production',
    subtitle: 'Dr. Arjun Patel · Tool-calling pipelines, evaluation, and observability.',
    priceLabel: '$89.00',
    tone: 'primary',
  },
  {
    id: 'typescript-architecture',
    category: 'Software Engineering',
    level: 'Intermediate',
    durationLabel: '6 hrs',
    title: 'TypeScript Architecture Patterns',
    subtitle: 'Sarah Ahmed · Type-safe domain modeling, generics, and API contracts.',
    priceLabel: 'Free',
    tone: 'secondary',
  },
];
