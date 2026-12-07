import {
  CertificateQuickFilter,
  CertificateSortOption,
  CertificateVerificationStatus,
  IssuedCertificate,
  PendingCertificateCourse,
} from '../types/edvoskill';

export const CERTIFICATE_CATEGORIES = [
  'Programming',
  'AI & Machine Learning',
  'Data & Databases',
  'Software Engineering',
] as const;

export const INITIAL_CERTIFICATES: IssuedCertificate[] = [
  {
    id: 'EDV-PYF-2026-8412',
    courseId: 'python-data-science',
    title: 'Python Programming Fundamentals',
    recipient: 'Alex Johnson',
    issuer: 'EdvoSkill Academy',
    instructor: 'Dr. Elena Ross',
    issueDate: 'Nov 18, 2026',
    timestamp: 20261118,
    category: 'Programming',
    hoursLabel: '18.5 hrs',
    status: 'verified',
    recent: true,
  },
  {
    id: 'EDV-MLI-2026-5190',
    courseId: 'intro-machine-learning',
    title: 'Introduction to Machine Learning',
    recipient: 'Alex Johnson',
    issuer: 'EdvoSkill Academy',
    instructor: 'Prof. Marcus Chen',
    issueDate: 'Oct 24, 2026',
    timestamp: 20261024,
    category: 'AI & Machine Learning',
    hoursLabel: '24.0 hrs',
    status: 'verified',
    recent: true,
  },
  {
    id: 'EDV-DBM-2026-3044',
    courseId: 'database-fundamentals',
    title: 'Database Management Systems',
    recipient: 'Alex Johnson',
    issuer: 'EdvoSkill Academy',
    instructor: 'Sarah Jenkins',
    issueDate: 'Sep 09, 2026',
    timestamp: 20260909,
    category: 'Data & Databases',
    hoursLabel: '16.0 hrs',
    status: 'pending',
    recent: false,
  },
  {
    id: 'EDV-SEE-2026-1920',
    courseId: 'full-stack-web',
    title: 'Software Engineering Essentials',
    recipient: 'Alex Johnson',
    issuer: 'EdvoSkill Academy',
    instructor: 'David Okafor',
    issueDate: 'Aug 14, 2026',
    timestamp: 20260814,
    category: 'Software Engineering',
    hoursLabel: '21.0 hrs',
    status: 'revoked',
    recent: false,
  },
];

export const PENDING_CERTIFICATE_COURSES: PendingCertificateCourse[] = [
  {
    id: 'pending-ml-fundamentals',
    courseId: 'intro-machine-learning',
    category: 'AI & Machine Learning',
    categoryTone: 'highlight',
    title: 'Machine Learning Fundamentals',
    progressPercent: 85,
    progressTone: 'primary',
    requirements: [
      'Complete final assessment',
      'Finish remaining course lessons (2 left)',
    ],
  },
  {
    id: 'pending-fullstack-ts',
    courseId: 'full-stack-web',
    category: 'Web Engineering',
    categoryTone: 'secondary',
    title: 'Full-Stack TypeScript Architecture',
    progressPercent: 62,
    progressTone: 'secondary',
    requirements: [
      'Submit capstone architecture assignment',
      'Pass Module 4 Quiz (70% minimum)',
    ],
  },
];

export interface CertificateFilterOptions {
  query: string;
  category: string;
  status: 'all' | CertificateVerificationStatus;
  quickFilter: CertificateQuickFilter;
  sortBy: CertificateSortOption;
}

export function filterAndSortCertificates(
  certificates: IssuedCertificate[],
  options: CertificateFilterOptions
): IssuedCertificate[] {
  const q = options.query.trim().toLowerCase();

  const filtered = certificates.filter((cert) => {
    const matchesQuery =
      !q ||
      cert.title.toLowerCase().includes(q) ||
      cert.id.toLowerCase().includes(q) ||
      cert.category.toLowerCase().includes(q) ||
      cert.instructor.toLowerCase().includes(q);
    const matchesCategory = options.category === 'all' || cert.category === options.category;
    const matchesStatus = options.status === 'all' || cert.status === options.status;
    const matchesQuick =
      options.quickFilter === 'all' ||
      (options.quickFilter === 'recent' && cert.recent) ||
      (options.quickFilter === 'edvoskill' && cert.issuer === 'EdvoSkill Academy');

    return matchesQuery && matchesCategory && matchesStatus && matchesQuick;
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'newest') return b.timestamp - a.timestamp;
    if (options.sortBy === 'oldest') return a.timestamp - b.timestamp;
    return a.title.localeCompare(b.title);
  });
}

export function computeCertificateMetrics(
  certificates: IssuedCertificate[],
  pendingCourses: PendingCertificateCourse[]
) {
  const verifiedCount = certificates.filter((c) => c.status === 'verified').length;
  const pendingVerificationCount = certificates.filter((c) => c.status === 'pending').length;
  const revokedCount = certificates.filter((c) => c.status === 'revoked').length;

  return {
    earnedTotal: certificates.length,
    verifiedCount,
    pendingVerificationCount,
    revokedCount,
    coursesCompletedCount: certificates.length + 1,
    pendingCoursesCount: pendingCourses.length,
  };
}

export function buildVerificationUrl(certificateId: string): string {
  return `https://verify.edvoskill.example/cert/${certificateId}`;
}

export function buildCertificateDocumentText(cert: IssuedCertificate): string {
  return [
    'EDVOSKILL OFFICIAL CERTIFICATE RECORD',
    'Issuing Platform: EdvoSkill by Velnix Solutions',
    '====================================================',
    `Certificate ID: ${cert.id}`,
    `Course Title:   ${cert.title}`,
    `Recipient:      ${cert.recipient}`,
    `Instructor:     ${cert.instructor}`,
    `Issuer:         ${cert.issuer}`,
    `Issue Date:     ${cert.issueDate}`,
    `Hours:          ${cert.hoursLabel}`,
    `Status:         ${cert.status.toUpperCase()}`,
    `Verify URL:     ${buildVerificationUrl(cert.id)}`,
    '====================================================',
  ].join('\n');
}
