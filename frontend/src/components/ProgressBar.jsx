import React from 'react';

export default function ProgressBar({ percent = 0, label, showPercent = true, size = 'md' }) {
  const safePercent = Math.min(100, Math.max(0, Number(percent) || 0));
  const barHeight = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2';
  const fillColor =
    safePercent === 100
      ? 'bg-emerald-500'
      : safePercent >= 50
      ? 'bg-indigo-600'
      : 'bg-sky-500';

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs font-medium mb-1.5">
          <span className="text-slate-600">{label || 'Tiến độ học tập'}</span>
          {showPercent && (
            <span className={safePercent === 100 ? 'text-emerald-600 font-bold' : 'text-indigo-700 font-bold'}>
              {safePercent}%
            </span>
          )}
        </div>
      )}
      <div className={`w-full bg-slate-200 rounded-full overflow-hidden ${barHeight}`}>
        <div
          className={`${fillColor} ${barHeight} rounded-full transition-all duration-300`}
          style={{ width: `${safePercent}%` }}
        />
      </div>
    </div>
  );
}
