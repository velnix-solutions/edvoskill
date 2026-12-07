import { UserRole } from '../types/edvoskill';

export function formatRoleLabel(role?: UserRole | string): string {
  if (role === 'professional') return 'Professional';
  if (role === 'instructor') return 'Instructor';
  if (role === 'institution') return 'Institution Admin';
  return 'Student';
}

export function resolveDefaultTrackLabel(
  accountType: UserRole,
  options?: { institutionName?: string; companyName?: string; jobTitle?: string }
): string {
  if (accountType === 'institution') {
    return options?.institutionName
      ? `${options.institutionName} · Campus Workspace`
      : 'Institution Governance Track';
  }
  if (accountType === 'instructor') {
    return 'Instructor Cohort Workspace';
  }
  if (accountType === 'professional') {
    if (options?.jobTitle && options?.companyName) {
      return `${options.jobTitle} · ${options.companyName}`;
    }
    if (options?.jobTitle) {
      return `${options.jobTitle} · Professional Track`;
    }
    if (options?.companyName) {
      return `${options.companyName} · Professional Upskilling`;
    }
    return 'Career & Executive Upskilling Track';
  }
  return 'Fall Semester · Computer Science Track';
}

export function getPortalBreadcrumbLabel(role?: UserRole | string): string {
  if (role === 'professional') return 'Professional Portal';
  if (role === 'instructor') return 'Instructor Portal';
  if (role === 'institution') return 'Institution Portal';
  return 'Student Portal';
}
