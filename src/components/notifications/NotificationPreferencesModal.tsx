import React, { useEffect, useState } from 'react';
import { NotificationPreferenceState } from '../../types/edvoskill';

interface NotificationPreferencesModalProps {
  open: boolean;
  preferences: NotificationPreferenceState;
  onSave: (nextPreferences: NotificationPreferenceState) => void;
  onClose: () => void;
}

const DELIVERY_CHANNEL_ITEMS: { key: keyof NotificationPreferenceState; label: string }[] = [
  { key: 'inApp', label: 'In-App' },
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Push' },
];

const CATEGORY_PREF_ITEMS: {
  key: keyof NotificationPreferenceState;
  title: string;
  description: string;
}[] = [
  {
    key: 'courseAnnouncements',
    title: 'Course announcements',
    description: 'Updates and materials posted by your instructors',
  },
  {
    key: 'assignmentReminders',
    title: 'Assignment reminders',
    description: 'Upcoming submission deadlines and feedback',
  },
  {
    key: 'assessmentUpdates',
    title: 'Assessment updates',
    description: 'Quiz availability and released scores',
  },
  {
    key: 'liveClassReminders',
    title: 'Live class reminders',
    description: 'Scheduled virtual sessions starting soon',
  },
  {
    key: 'certificates',
    title: 'Certificates',
    description: 'Eligibility updates and issued certificates',
  },
  {
    key: 'platformAnnouncements',
    title: 'Platform announcements',
    description: 'Scheduled maintenance and service notices',
  },
];

export const NotificationPreferencesModal: React.FC<NotificationPreferencesModalProps> = ({
  open,
  preferences,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<NotificationPreferenceState>(preferences);

  useEffect(() => {
    if (open) {
      setDraft(preferences);
    }
  }, [open, preferences]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleKey = (key: keyof NotificationPreferenceState) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prefs-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[22px] text-highlight" aria-hidden="true">
              tune
            </span>
            <h2 id="prefs-modal-title" className="font-headline text-headline-sm text-on-surface">
              Notification Preferences
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close notification preferences"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-6 max-h-[75vh] overflow-y-auto">
          {/* Delivery Channels */}
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-lg text-on-surface">Delivery Channels</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DELIVERY_CHANNEL_ITEMS.map((item) => {
                const enabled = draft[item.key];
                return (
                  <div
                    key={item.key}
                    className="rounded-md bg-surface-card border border-outline p-3.5 flex items-center justify-between gap-2"
                  >
                    <span className="font-label text-label-md text-on-surface">{item.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`${item.label} notifications`}
                      onClick={() => toggleKey(item.key)}
                      className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors duration-state-change shrink-0 cursor-pointer ${
                        enabled
                          ? 'bg-primary justify-end'
                          : 'bg-surface-elevated border border-outline justify-start'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full ${
                          enabled ? 'bg-on-primary' : 'bg-on-surface-muted'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Categories */}
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-lg text-on-surface">Categories</h3>
            <div className="rounded-lg bg-surface-card border border-outline divide-y divide-outline-subtle">
              {CATEGORY_PREF_ITEMS.map((item) => {
                const enabled = draft[item.key];
                return (
                  <div key={item.key} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-label text-label-md text-on-surface">{item.title}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={item.title}
                      onClick={() => toggleKey(item.key)}
                      className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors duration-state-change shrink-0 cursor-pointer ${
                        enabled
                          ? 'bg-primary justify-end'
                          : 'bg-surface-elevated border border-outline justify-start'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full ${
                          enabled ? 'bg-on-primary' : 'bg-on-surface-muted'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-surface-card border-t border-outline flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="px-5 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
};
