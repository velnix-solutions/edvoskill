import React, { useMemo, useState } from 'react';
import {
  ACTIVITY_SERIES_BY_GRANULARITY,
  buildActivitySvgGeometry,
} from '../../data/learningProgressData';
import { ProgressGranularity } from '../../types/edvoskill';

interface LearningActivityChartProps {
  granularity: ProgressGranularity;
  onChangeGranularity: (next: ProgressGranularity) => void;
  noActivity?: boolean;
}

const GRANULARITY_TABS: { id: ProgressGranularity; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export const LearningActivityChart: React.FC<LearningActivityChartProps> = ({
  granularity,
  onChangeGranularity,
  noActivity = false,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const series = ACTIVITY_SERIES_BY_GRANULARITY[granularity];
  const displayPoints = useMemo(
    () =>
      noActivity
        ? series.points.map((pt) => ({ ...pt, hours: 0 }))
        : series.points,
    [noActivity, series.points]
  );

  const geometry = useMemo(
    () =>
      buildActivitySvgGeometry(displayPoints, series.yMax, {
        leftX: 60,
        rightX: 690,
        topY: 30,
        bottomY: 180,
      }),
    [displayPoints, series.yMax]
  );

  const activePoint =
    hoveredIndex !== null && geometry.coords[hoveredIndex]
      ? geometry.coords[hoveredIndex]
      : geometry.coords[geometry.coords.length - 1];

  const yPositions = [30, 80, 130, 180];

  return (
    <section
      aria-labelledby="activity-heading"
      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="activity-heading" className="font-headline text-headline-md text-on-surface">
            Your Learning Activity
          </h2>
          <p id="activity-subtitle" className="font-body text-body-sm text-on-surface-muted mt-0.5">
            {noActivity
              ? 'No active study sessions recorded during this interval.'
              : series.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activePoint && (
            <span className="font-label text-label-md text-secondary tabular-nums px-2.5 py-1 rounded-md bg-surface-elevated border border-outline-subtle whitespace-nowrap">
              {activePoint.label}: {activePoint.hours.toFixed(1)} hrs
            </span>
          )}
          <div className="flex items-center gap-1.5" role="group" aria-label="Activity granularity">
            {GRANULARITY_TABS.map((tab) => {
              const active = granularity === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-granularity={tab.id}
                  aria-pressed={active}
                  onClick={() => {
                    setHoveredIndex(null);
                    onChangeGranularity(tab.id);
                  }}
                  className={`px-3 py-1.5 rounded-md font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Responsive SVG Area Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          id="activity-chart"
          viewBox="0 0 720 220"
          role="img"
          aria-label={`Learning activity chart (${granularity}) showing study hours over time`}
          className="w-full h-56 min-w-[480px]"
        >
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7047FF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#7047FF" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines & Y-Axis Ticks */}
          {yPositions.map((y, idx) => (
            <React.Fragment key={y}>
              <line
                x1="44"
                y1={y}
                x2="700"
                y2={y}
                stroke="#293653"
                strokeDasharray={idx === yPositions.length - 1 ? undefined : '4 4'}
              />
              <text
                x="8"
                y={y + 4}
                fill="#A6B1CA"
                fontSize="11"
                fontFamily="Instrument Sans, sans-serif"
              >
                {series.yTicks[idx] ?? 0}h
              </text>
            </React.Fragment>
          ))}

          {/* Area & Line */}
          {geometry.areaPath && (
            <path id="chart-area" d={geometry.areaPath} fill="url(#areaGrad)" />
          )}
          {geometry.linePath && (
            <path
              id="chart-line"
              d={geometry.linePath}
              fill="none"
              stroke={noActivity ? '#293653' : '#7047FF'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points & X-Axis Labels */}
          {geometry.coords.map((pt, idx) => {
            const isHighlighted =
              hoveredIndex === idx || (hoveredIndex === null && idx === geometry.coords.length - 1);
            return (
              <g key={pt.label}>
                {isHighlighted && (
                  <line
                    x1={pt.x}
                    y1={30}
                    x2={pt.x}
                    y2={180}
                    stroke="#19C6D2"
                    strokeOpacity="0.28"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHighlighted ? 6 : 5}
                  fill={isHighlighted ? '#A78BFA' : '#19C6D2'}
                  stroke="#080D1B"
                  strokeWidth="2"
                />
                {/* Larger accessible hit area */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="16"
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${pt.label}: ${pt.hours.toFixed(1)} hours`}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => setHoveredIndex(idx)}
                  onBlur={() => setHoveredIndex(null)}
                  className="cursor-pointer outline-none"
                />
                <text
                  x={pt.x}
                  y="204"
                  textAnchor="middle"
                  fill={isHighlighted ? '#F1F4FF' : '#A6B1CA'}
                  fontSize="11"
                  fontWeight={isHighlighted ? '600' : '400'}
                  fontFamily="Instrument Sans, sans-serif"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
};
