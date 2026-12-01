import React from 'react';
import type { DealRating } from '../types';
import { getDealTheme } from '../utils/format';

interface PriceGaugeProps {
  score: number;
  rating: DealRating;
  label: string;
  compact?: boolean;
}

const SEGMENTS = [
  { key: 'excellent', label: 'Excelente', active: 'bg-[#15803D]', muted: 'bg-[#15803D]/20' },
  { key: 'good', label: 'Bom', active: 'bg-[#0F766E]', muted: 'bg-[#0F766E]/20' },
  { key: 'fair', label: 'Justo', active: 'bg-[#2563EB]', muted: 'bg-[#2563EB]/20' },
  { key: 'above', label: 'Acima', active: 'bg-[#D97706]', muted: 'bg-[#D97706]/20' },
  { key: 'high', label: 'Elevado', active: 'bg-[#DC2626]', muted: 'bg-[#DC2626]/20' },
];

export const PriceGauge: React.FC<PriceGaugeProps> = ({ score, rating, compact = false }) => {
  const theme = getDealTheme(rating);
  const markerLeftPct = Math.max(4, Math.min(96, 100 - score));

  if (compact) {
    return (
      <div className="flex items-center gap-1 w-24" title={`Score Imobibi: ${score}/100`}>
        {SEGMENTS.map((seg, i) => (
          <span
            key={seg.key}
            className={`h-1.5 flex-1 rounded-xs ${i === theme.barIndex ? seg.active : seg.muted}`}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative pt-3">
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
          style={{ left: `${markerLeftPct}%` }}
        >
          <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-[#141414]" />
        </div>
        <div className="flex gap-1 h-2.5 w-full">
          {SEGMENTS.map((seg, i) => (
            <div
              key={seg.key}
              className={`flex-1 rounded-xs ${
                i === theme.barIndex ? `${seg.active} ring-1 ring-offset-1 ring-[#141414]/25` : `${seg.active} opacity-25`
              }`}
            />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-5 text-[11px] text-[#666A63] text-center">
        {SEGMENTS.map((seg, i) => (
          <span key={seg.key} className={i === theme.barIndex ? 'text-[#141414] font-semibold' : ''}>
            {seg.label}
          </span>
        ))}
      </div>
    </div>
  );
};
