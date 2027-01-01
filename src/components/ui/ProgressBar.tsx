import React from 'react';

interface ProgressBarProps {
  value: number;
  barClass?: string;
  heightClass?: string;
  label?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  barClass = 'bg-emerald-600 dark:bg-emerald-500',
  heightClass = 'h-1.5',
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-stone-200/80 dark:bg-zinc-800 ${heightClass}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={`${heightClass} rounded-full transition-all duration-300 ease-out ${barClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
