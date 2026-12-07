import React from 'react';
import { CourseDurationBucket, CourseLevel, CoursePriceType } from '../../types/edvoskill';

interface CourseFilterSidebarProps {
  mobileOpen: boolean;
  selectedLevel: 'All' | CourseLevel;
  selectedTypes: CoursePriceType[];
  selectedDurations: CourseDurationBucket[];
  selectedLanguage: 'All' | 'English' | 'Spanish';
  onChangeLevel: (level: 'All' | CourseLevel) => void;
  onToggleType: (type: CoursePriceType) => void;
  onToggleDuration: (dur: CourseDurationBucket) => void;
  onChangeLanguage: (lang: 'All' | 'English' | 'Spanish') => void;
  onClearAll: () => void;
}

const LEVELS: ('All' | CourseLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Professional'];
const COURSE_TYPES: CoursePriceType[] = ['Free', 'Paid'];
const DURATIONS: { value: CourseDurationBucket; label: string }[] = [
  { value: '2-5', label: '2–5 Hours' },
  { value: '5-10', label: '5–10 Hours' },
  { value: '10+', label: 'Over 10 Hours' },
];

export const CourseFilterSidebar: React.FC<CourseFilterSidebarProps> = ({
  mobileOpen,
  selectedLevel,
  selectedTypes,
  selectedDurations,
  selectedLanguage,
  onChangeLevel,
  onToggleType,
  onToggleDuration,
  onChangeLanguage,
  onClearAll,
}) => {
  return (
    <aside
      aria-label="Course filters"
      className={`${
        mobileOpen ? 'flex' : 'hidden lg:flex'
      } lg:col-span-3 flex-col gap-5 rounded-lg bg-surface-card border border-outline p-5`}
    >
      <div className="flex items-center justify-between pb-3 border-b border-outline-subtle">
        <span className="font-label text-label-lg text-on-surface">Filters</span>
        <button
          type="button"
          onClick={onClearAll}
          className="font-label text-label-md text-secondary hover:text-highlight underline cursor-pointer whitespace-nowrap"
        >
          Clear All
        </button>
      </div>

      {/* Skill Level */}
      <div className="flex flex-col gap-2">
        <span className="font-label text-label-md text-on-surface-muted">Skill Level</span>
        {LEVELS.map((level) => (
          <label key={level} className="inline-flex items-center gap-2.5 text-body-sm text-on-surface cursor-pointer">
            <input
              type="radio"
              name="levelFilter"
              value={level}
              checked={selectedLevel === level}
              onChange={() => onChangeLevel(level)}
              className="text-primary bg-surface-elevated border-outline focus:ring-primary accent-primary"
            />
            <span>{level === 'All' ? 'All Levels' : level}</span>
          </label>
        ))}
      </div>

      {/* Course Type */}
      <div className="flex flex-col gap-2 pt-3 border-t border-outline-subtle">
        <span className="font-label text-label-md text-on-surface-muted">Course Type</span>
        {COURSE_TYPES.map((type) => (
          <label key={type} className="inline-flex items-center gap-2.5 text-body-sm text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={selectedTypes.includes(type)}
              onChange={() => onToggleType(type)}
              className="rounded-sm text-primary bg-surface-elevated border-outline focus:ring-primary accent-primary"
            />
            <span>{type}</span>
          </label>
        ))}
      </div>

      {/* Duration */}
      <div className="flex flex-col gap-2 pt-3 border-t border-outline-subtle">
        <span className="font-label text-label-md text-on-surface-muted">Duration</span>
        {DURATIONS.map((dur) => (
          <label key={dur.value} className="inline-flex items-center gap-2.5 text-body-sm text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={selectedDurations.includes(dur.value)}
              onChange={() => onToggleDuration(dur.value)}
              className="rounded-sm text-primary bg-surface-elevated border-outline focus:ring-primary accent-primary"
            />
            <span>{dur.label}</span>
          </label>
        ))}
      </div>

      {/* Language */}
      <div className="flex flex-col gap-2 pt-3 border-t border-outline-subtle">
        <label htmlFor="lang-filter" className="font-label text-label-md text-on-surface-muted">
          Language
        </label>
        <select
          id="lang-filter"
          value={selectedLanguage}
          onChange={(e) => onChangeLanguage(e.target.value as 'All' | 'English' | 'Spanish')}
          className="rounded-md bg-surface-elevated border border-outline text-on-surface text-body-sm py-2 px-3 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
        >
          <option value="All">All Languages</option>
          <option value="English">English</option>
          <option value="Spanish">Spanish</option>
        </select>
      </div>
    </aside>
  );
};
