import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
}

interface VerticalBarChartProps {
  title: string;
  subtitle: string;
  data: BarDatum[];
  accentColor?: string;
}

export const VerticalBarChart: React.FC<VerticalBarChartProps> = ({
  title,
  subtitle,
  data,
  accentColor = '#3B82F6',
}) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const width = 420;
  const height = 176;
  const padLeft = 28;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const barStep = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.max(10, Math.min(34, barStep * 0.62));

  return (
    <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
      </div>

      {data.length === 0 ? (
        <div className="h-[176px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          No retrieved articles in the active window.
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={title}
        >
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + plotH * (1 - ratio);
            const val = Math.round(maxVal * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {data.map((item, idx) => {
            const barH = (item.value / maxVal) * plotH;
            const x = padLeft + idx * barStep + (barStep - barW) / 2;
            const y = padTop + plotH - barH;
            return (
              <g key={item.label}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx={3}
                  fill={accentColor}
                  fillOpacity={0.88}
                >
                  <title>{`${item.label}: ${item.value} articles`}</title>
                </rect>
                <text
                  x={x + barW / 2}
                  y={Math.max(padTop + 9, y - 4)}
                  textAnchor="middle"
                  className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono tabular-nums"
                >
                  {item.value}
                </text>
                <text
                  x={x + barW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </section>
  );
};

interface HorizontalBarChartProps {
  title: string;
  subtitle: string;
  data: BarDatum[];
  accentColor?: string;
}

export const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({
  title,
  subtitle,
  data,
  accentColor = '#0EA5E9',
}) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
      </div>

      {data.length === 0 ? (
        <div className="h-40 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          No retrieved articles to chart.
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.map((item) => {
            const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-slate-700 dark:text-slate-200 font-medium">{item.label}</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {item.value}
                  </span>
                </div>
                <svg viewBox="0 0 200 6" className="w-full h-1.5 block" aria-hidden="true">
                  <rect x="0" y="0" width="200" height="6" rx="3" className="fill-slate-100 dark:fill-slate-800" />
                  <rect
                    x="0"
                    y="0"
                    width={Math.round((pct / 100) * 200)}
                    height="6"
                    rx="3"
                    fill={accentColor}
                  />
                </svg>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
