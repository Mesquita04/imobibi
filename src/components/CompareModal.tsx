import React from 'react';
import { ExternalLink, Scale, Trash2, X } from 'lucide-react';
import type { Listing } from '../types';
import {
  formatArea,
  formatEuro,
  formatPropertyType,
  formatSqmPrice,
  getDealTheme,
} from '../utils/format';

interface CompareModalProps {
  items: Listing[];
  onClose: () => void;
  onRemove: (id: number) => void;
  onSelect: (id: number) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  items,
  onClose,
  onRemove,
  onSelect,
}) => {
  if (items.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-md shadow-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-[#DFE2DB]">
        <div className="px-5 py-3.5 bg-[#E1F56E] border-b border-[#C9DE55] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#141414]" />
            <h2 className="font-display font-bold text-base text-[#141414]">
              Comparar imóveis ({items.length}/3)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-sm hover:bg-black/10 flex items-center justify-center text-[#141414] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-auto p-5">
          <div
            className={`grid gap-4 ${
              items.length === 1
                ? 'grid-cols-1 max-w-md mx-auto'
                : items.length === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {items.map((item) => {
              const isRent = item.transaction_type === 'rent';
              const theme = getDealTheme(item.deal_rating);
              return (
                <div
                  key={item.id}
                  className="rounded-sm border border-[#DFE2DB] bg-white overflow-hidden flex flex-col"
                >
                  <div className="relative h-36 bg-[#EAECE7]">
                    {item.images[0] && (
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      onClick={() => onRemove(item.id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-sm bg-white/90 hover:bg-white text-[#141414] flex items-center justify-center shadow cursor-pointer"
                      title="Remover"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-xs text-xs font-bold ${theme.solidBg}`}
                    >
                      {item.deal_score}/100 · {item.deal_label}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <button
                        onClick={() => {
                          onClose();
                          onSelect(item.id);
                        }}
                        className="font-display font-bold text-sm text-[#145BC0] hover:underline text-left line-clamp-2 cursor-pointer"
                      >
                        {item.title}
                      </button>

                      <dl className="divide-y divide-[#ECEEE8] text-xs tabular-nums">
                        <Row label="Preço" value={formatEuro(item.price, isRent)} bold />
                        <Row label="Preço/m²" value={formatSqmPrice(item.price_per_m2, isRent)} />
                        <Row label="Média zona" value={formatSqmPrice(item.reference_price_m2, isRent)} />
                        <Row
                          label="Diferença"
                          value={
                            item.price_vs_region_pct !== null
                              ? `${item.price_vs_region_pct > 0 ? '+' : ''}${item.price_vs_region_pct}%`
                              : '—'
                          }
                          accent={
                            item.price_vs_region_pct !== null && item.price_vs_region_pct < 0
                              ? 'text-[#116B3E]'
                              : undefined
                          }
                        />
                        <Row
                          label="Poupança est."
                          value={
                            item.estimated_savings && item.estimated_savings > 0
                              ? formatEuro(item.estimated_savings, isRent)
                              : '—'
                          }
                          accent="text-[#116B3E]"
                        />
                        <Row label="Localização" value={`${item.concelho}, ${item.district}`} />
                        <Row
                          label="Tipo"
                          value={`${formatPropertyType(item.property_type)} ${item.typology || ''}`}
                        />
                        <Row label="Área" value={formatArea(item.area_m2)} />
                        <Row label="Portal" value={item.source_label} />
                      </dl>
                    </div>

                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-sm bg-[#B62682] hover:bg-[#991E6C] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      Ver no {item.source_label}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value: string; bold?: boolean; accent?: string }> = ({
  label,
  value,
  bold,
  accent,
}) => (
  <div className="py-2 flex items-center justify-between gap-2">
    <dt className="text-[#5B6057]">{label}</dt>
    <dd
      className={`text-right ${
        bold ? 'font-display font-extrabold text-[#141414] text-sm' : 'font-semibold text-[#141414]'
      } ${accent || ''}`}
    >
      {value}
    </dd>
  </div>
);
