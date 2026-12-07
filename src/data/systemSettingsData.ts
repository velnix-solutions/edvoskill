import {
  AdminPlatformAvailabilityStatus,
  AdminSystemConfigHistoryEntry,
  AdminSystemSettingsCategory,
  AdminSystemSettingsConfig,
  AdminSystemSettingsPayload,
} from '../types/edvoskill';

export interface SettingsCategoryItem {
  id: AdminSystemSettingsCategory;
  label: string;
  icon: string;
  keywords: string;
}

export const SYSTEM_SETTINGS_CATEGORIES: SettingsCategoryItem[] = [
  {
    id: 'general',
    label: 'General Settings',
    icon: 'settings',
    keywords: 'platform name url support email status description',
  },
  {
    id: 'preferences',
    label: 'Platform Preferences',
    icon: 'tune',
    keywords: 'registration institution approval course publication',
  },
  {
    id: 'security',
    label: 'Authentication & Security',
    icon: 'shield_lock',
    keywords: 'password length timeout session mfa rate limit lockout verification',
  },
  {
    id: 'roles',
    label: 'User & Role Policies',
    icon: 'admin_panel_settings',
    keywords: 'permissions matrix student instructor admin rbac',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'notifications_active',
    keywords: 'in-app alerts email channels opt-out',
  },
  {
    id: 'email',
    label: 'Email Configuration',
    icon: 'mail',
    keywords: 'smtp sender name address test email delivery',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: 'extension',
    keywords: 'oauth sso payment gateway webhook',
  },
  {
    id: 'branding',
    label: 'Branding & Appearance',
    icon: 'palette',
    keywords: 'midnight intelligence theme logo colors',
  },
  {
    id: 'localization',
    label: 'Localization & Regional',
    icon: 'language',
    keywords: 'language english spanish timezone utc pst est',
  },
  {
    id: 'ai',
    label: 'AI Configuration',
    icon: 'auto_awesome',
    keywords: 'ai assistant evaluation advisory',
  },
  {
    id: 'storage',
    label: 'File & Storage Settings',
    icon: 'cloud_upload',
    keywords: 'upload size limit mb submission retention days',
  },
  {
    id: 'maintenance',
    label: 'Maintenance & Operations',
    icon: 'build',
    keywords: 'maintenance mode window schedule downtime',
  },
];

export const PLATFORM_STATUS_OPTIONS: AdminPlatformAvailabilityStatus[] = [
  'Operational — Open Registration',
  'Operational — Invite Only',
  'Scheduled Maintenance',
];

export const SYSTEM_LANGUAGES = ['English (US)', 'English (UK)', 'Spanish'];
export const SYSTEM_TIMEZONES = [
  'UTC (Coordinated Universal Time)',
  'America/Los_Angeles (PST)',
  'America/New_York (EST)',
];

export const INITIAL_SYSTEM_CONFIG: AdminSystemSettingsConfig = {
  platformName: 'EdvoSkill',
  platformUrl: 'https://app.edvoskill.com',
  supportEmail: 'support@edvoskill.com',
  platformStatus: 'Operational — Open Registration',
  platformDescription:
    'AI-powered Learning Management System developed by Velnix Solutions for universities, academies, and enterprise cohorts.',
  allowNewRegistrations: true,
  requireInstitutionApproval: true,
  requireCourseApproval: false,
  minPasswordLength: 10,
  idleSessionTimeoutMin: 60,
  requireEmailVerification: true,
  enforceAdminMfa: true,
  loginRateLimitLockout: true,
  inAppNotificationsEnabled: true,
  transactionalEmailEnabled: true,
  senderName: 'EdvoSkill Platform',
  senderEmail: 'noreply@edvoskill.com',
  defaultLanguage: 'English (US)',
  defaultTimezone: 'UTC (Coordinated Universal Time)',
  aiAssistantEnabled: true,
  maxUploadSizeMb: 250,
  submissionRetentionDays: 1825,
  maintenanceWindowNote: '',
};

export const INITIAL_CONFIG_HISTORY: AdminSystemConfigHistoryEntry[] = [
  {
    id: 'cfg-hist-1',
    item: 'Idle Session Timeout',
    previousValue: '45 min',
    newValue: '60 min',
    updatedBy: 'Marcus Vance',
    timestamp: 'Dec 5, 2026 · 14:22',
    result: 'Applied',
  },
  {
    id: 'cfg-hist-2',
    item: 'Minimum Password Length',
    previousValue: '8 chars',
    newValue: '10 chars',
    updatedBy: 'Marcus Vance',
    timestamp: 'Dec 1, 2026 · 09:10',
    result: 'Applied',
  },
];

export function cloneAdminSystemSettings(): AdminSystemSettingsPayload {
  return {
    environment: 'Production',
    lastUpdatedLabel: 'Last updated: Dec 5, 2026 by Marcus Vance',
    config: { ...INITIAL_SYSTEM_CONFIG },
    history: INITIAL_CONFIG_HISTORY.map((h) => ({ ...h })),
  };
}

export function validateSystemSettingsConfig(config: AdminSystemSettingsConfig): string | null {
  if (!config.platformName || config.platformName.trim().length < 2) {
    return 'Platform name must be at least 2 characters.';
  }
  try {
    const parsedUrl = new URL(config.platformUrl.trim());
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return 'Platform website URL must use HTTP or HTTPS.';
    }
  } catch {
    return 'Please enter a valid platform website URL.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.supportEmail.trim())) {
    return 'Please provide a valid official support email address.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.senderEmail.trim())) {
    return 'Please provide a valid email sender address.';
  }
  if (
    !Number.isFinite(config.minPasswordLength) ||
    config.minPasswordLength < 8 ||
    config.minPasswordLength > 32
  ) {
    return 'Minimum password length must be between 8 and 32 characters.';
  }
  if (
    !Number.isFinite(config.idleSessionTimeoutMin) ||
    config.idleSessionTimeoutMin < 5 ||
    config.idleSessionTimeoutMin > 480
  ) {
    return 'Idle session timeout must be between 5 and 480 minutes.';
  }
  if (
    !Number.isFinite(config.maxUploadSizeMb) ||
    config.maxUploadSizeMb < 10 ||
    config.maxUploadSizeMb > 1000
  ) {
    return 'Max upload size must be between 10 MB and 1,000 MB.';
  }
  if (
    !Number.isFinite(config.submissionRetentionDays) ||
    config.submissionRetentionDays < 30 ||
    config.submissionRetentionDays > 3650
  ) {
    return 'Submission retention must be between 30 and 3,650 days.';
  }
  return null;
}

const CONFIG_LABELS: {
  key: keyof AdminSystemSettingsConfig;
  label: string;
  format?: (val: AdminSystemSettingsConfig[keyof AdminSystemSettingsConfig]) => string;
}[] = [
  { key: 'platformName', label: 'Platform Name' },
  { key: 'platformUrl', label: 'Platform Website URL' },
  { key: 'supportEmail', label: 'Official Support Email' },
  { key: 'platformStatus', label: 'Default Platform Status' },
  {
    key: 'allowNewRegistrations',
    label: 'Allow New Registrations',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'requireInstitutionApproval',
    label: 'Require Institution Approval',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'requireCourseApproval',
    label: 'Require Course Publication Approval',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'minPasswordLength',
    label: 'Minimum Password Length',
    format: (v) => `${String(v)} chars`,
  },
  {
    key: 'idleSessionTimeoutMin',
    label: 'Idle Session Timeout',
    format: (v) => `${String(v)} min`,
  },
  {
    key: 'requireEmailVerification',
    label: 'Require Email Verification',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'enforceAdminMfa',
    label: 'Enforce MFA for Administrators',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'loginRateLimitLockout',
    label: 'Login Rate Limiting & Lockout',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'inAppNotificationsEnabled',
    label: 'In-App Notifications',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'transactionalEmailEnabled',
    label: 'Transactional Email',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  { key: 'senderName', label: 'Email Sender Name' },
  { key: 'senderEmail', label: 'Email Sender Address' },
  { key: 'defaultLanguage', label: 'Default Language' },
  { key: 'defaultTimezone', label: 'Default Time Zone' },
  {
    key: 'aiAssistantEnabled',
    label: 'AI Learning Assistant',
    format: (v) => (v ? 'Enabled' : 'Disabled'),
  },
  {
    key: 'maxUploadSizeMb',
    label: 'Max Upload Size',
    format: (v) => `${String(v)} MB`,
  },
  {
    key: 'submissionRetentionDays',
    label: 'Submission Retention',
    format: (v) => `${String(v)} days`,
  },
];

export function applySystemSettingsUpdate(
  current: AdminSystemSettingsPayload,
  nextConfig: AdminSystemSettingsConfig,
  actorName: string
): { payload: AdminSystemSettingsPayload; error?: string; changesCount: number } {
  const sanitized: AdminSystemSettingsConfig = {
    ...nextConfig,
    platformName: nextConfig.platformName.trim().slice(0, 80),
    platformUrl: nextConfig.platformUrl.trim().slice(0, 160),
    supportEmail: nextConfig.supportEmail.trim().slice(0, 120),
    platformDescription: nextConfig.platformDescription.trim().slice(0, 500),
    senderName: nextConfig.senderName.trim().slice(0, 80),
    senderEmail: nextConfig.senderEmail.trim().slice(0, 120),
    maintenanceWindowNote: nextConfig.maintenanceWindowNote.trim().slice(0, 240),
  };

  const validationError = validateSystemSettingsConfig(sanitized);
  if (validationError) {
    return { payload: current, error: validationError, changesCount: 0 };
  }

  const newHistoryEntries: AdminSystemConfigHistoryEntry[] = [];
  for (const field of CONFIG_LABELS) {
    const prevRaw = current.config[field.key];
    const nextRaw = sanitized[field.key];
    if (prevRaw !== nextRaw) {
      const fmt = field.format || ((v) => String(v));
      newHistoryEntries.push({
        id: `cfg-hist-${Date.now()}-${field.key}`,
        item: field.label,
        previousValue: fmt(prevRaw),
        newValue: fmt(nextRaw),
        updatedBy: actorName,
        timestamp: 'Dec 6, 2026 · Just now',
        result: 'Applied',
      });
    }
  }

  if (
    sanitized.platformStatus === 'Scheduled Maintenance' &&
    current.config.platformStatus !== 'Scheduled Maintenance' &&
    newHistoryEntries.length === 0
  ) {
    newHistoryEntries.push({
      id: `cfg-hist-${Date.now()}-maint`,
      item: 'Maintenance Window',
      previousValue: current.config.platformStatus,
      newValue: sanitized.platformStatus,
      updatedBy: actorName,
      timestamp: 'Dec 6, 2026 · Just now',
      result: 'Applied',
    });
  }

  return {
    changesCount: newHistoryEntries.length,
    payload: {
      ...current,
      lastUpdatedLabel: `Last updated: Dec 6, 2026 by ${actorName}`,
      config: sanitized,
      history: [...newHistoryEntries, ...current.history].slice(0, 30),
    },
  };
}
