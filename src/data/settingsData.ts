import {
  AcademicRecord,
  AccountPreferencesState,
  ActiveDeviceSession,
  ConnectedProviderItem,
  LearningPreferencesState,
  NotificationPreferenceState,
  PrivacySettingsState,
  SettingsPanelId,
  StudentProfileForm,
} from '../types/edvoskill';
import { INITIAL_NOTIFICATION_PREFERENCES } from './notificationsData';

export const SETTINGS_CATEGORIES: { id: SettingsPanelId; label: string; icon: string }[] = [
  { id: 'personal', label: 'Personal Information', icon: 'person' },
  { id: 'academic', label: 'Academic Information', icon: 'school' },
  { id: 'account', label: 'Account Preferences', icon: 'tune' },
  { id: 'learning', label: 'Learning Preferences', icon: 'psychology' },
  { id: 'notifications', label: 'Notifications', icon: 'notifications' },
  { id: 'privacy', label: 'Privacy & Data', icon: 'shield' },
  { id: 'security', label: 'Security', icon: 'lock' },
  { id: 'connected', label: 'Connected Accounts', icon: 'link' },
];

export const INITIAL_STUDENT_PROFILE: StudentProfileForm = {
  fullName: 'Alex Johnson',
  email: 'alex.johnson@edvoskill.example',
  phone: '+1 (555) 234-8910',
  country: 'United States',
  city: 'Seattle, WA',
  bio: 'Computer science student focused on full-stack TypeScript systems and applied machine learning.',
  avatarUploaded: true,
};

export const ACADEMIC_RECORD: AcademicRecord = {
  institution: 'Velnix Partner Institute',
  studentId: 'STU-2026-0418',
  department: 'Computer Science',
  program: 'B.Sc. Software Engineering',
  level: 'Undergraduate — Year 3',
  enrollmentDate: 'Sep 01, 2024',
};

export const INITIAL_ACCOUNT_PREFERENCES: AccountPreferencesState = {
  language: 'English (US)',
  timezone: 'America/Los_Angeles (PST)',
  dateFormat: 'MMM DD, YYYY (Dec 06, 2026)',
  timeFormat: '12-hour (2:30 PM)',
  theme: 'Dark (Default EdvoSkill Experience)',
};

export const INITIAL_LEARNING_PREFERENCES: LearningPreferencesState = {
  weeklyHours: 8,
  coursesToComplete: 4,
  studyFrequency: '5 days / week',
  captionsByDefault: true,
  personalizedRecommendations: true,
};

export const INITIAL_PRIVACY_SETTINGS: PrivacySettingsState = {
  profileVisibility: true,
  aiPersonalization: true,
};

export const INITIAL_ACTIVE_SESSIONS: ActiveDeviceSession[] = [
  {
    id: 'sess-macbook',
    deviceName: 'MacBook Pro • Chrome',
    icon: 'laptop_mac',
    location: 'Seattle, US',
    statusLabel: 'Current Session',
    isCurrent: true,
  },
  {
    id: 'sess-iphone',
    deviceName: 'iPhone • Safari',
    icon: 'smartphone',
    location: 'Seattle, US',
    statusLabel: 'Active 2 hrs ago',
    isCurrent: false,
  },
];

export const INITIAL_CONNECTED_PROVIDERS: ConnectedProviderItem[] = [
  {
    id: 'google',
    name: 'Google',
    description: 'Not connected',
    connected: false,
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    description: 'Not connected',
    connected: false,
  },
  {
    id: 'institution-sso',
    name: 'Institution Single Sign-On',
    description: 'Velnix Partner Institute • Connected',
    connected: true,
    institutionManaged: true,
  },
];

export function validatePersonalProfileForm(form: StudentProfileForm): {
  valid: boolean;
  error?: string;
} {
  const fullName = form.fullName.trim();
  const email = form.email.trim();
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      valid: false,
      error: 'Please enter a valid full name and email address.',
    };
  }
  return { valid: true };
}

export function validatePasswordUpdate(params: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): { valid: boolean; error?: string } {
  if (!params.currentPassword.trim()) {
    return {
      valid: false,
      error: 'Please enter your current password.',
    };
  }
  if (params.newPassword.length < 8) {
    return {
      valid: false,
      error: 'Please ensure your new password is at least 8 characters and matches confirmation.',
    };
  }
  if (params.newPassword !== params.confirmPassword) {
    return {
      valid: false,
      error: 'New password and confirmation do not match.',
    };
  }
  return { valid: true };
}

export function revokeActiveSession(
  sessions: ActiveDeviceSession[],
  sessionId?: string
): ActiveDeviceSession[] {
  if (!sessionId) {
    return sessions.filter((s) => s.isCurrent);
  }
  return sessions.filter((s) => s.isCurrent || s.id !== sessionId);
}

export function toggleConnectedProvider(
  providers: ConnectedProviderItem[],
  providerId: string
): ConnectedProviderItem[] {
  return providers.map((provider) => {
    if (provider.id !== providerId || provider.institutionManaged) {
      return provider;
    }
    const nextConnected = !provider.connected;
    return {
      ...provider,
      connected: nextConnected,
      description: nextConnected ? 'Linked for single sign-in' : 'Not connected',
    };
  });
}

export function filterSettingsCategories(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return SETTINGS_CATEGORIES;
  return SETTINGS_CATEGORIES.filter((cat) => cat.label.toLowerCase().includes(q));
}

export function buildPersonalDataExportJson(payload: {
  profile: StudentProfileForm;
  academic: AcademicRecord;
  account: AccountPreferencesState;
  learning: LearningPreferencesState;
  notifications: NotificationPreferenceState;
  privacy: PrivacySettingsState;
}): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      platform: 'EdvoSkill Student Portal',
      ...payload,
    },
    null,
    2
  );
}

export function getDefaultNotificationPreferences(): NotificationPreferenceState {
  return { ...INITIAL_NOTIFICATION_PREFERENCES };
}
