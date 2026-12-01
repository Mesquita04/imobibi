import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { FiltersState } from '../types';

interface FilterPanelProps {
  filters: FiltersState;
  onUpdate: (patch: Partial<FiltersState>) => void;
  onReset: () => void;
}

const TYPOLOGIES = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5+'];

const DEAL_OPTIONS = [
  { id: 'all', label: 'Todos os negócios', dot: 'bg-[#9CA396]' },
  { id: 'excellent', label: 'Excelente negócio (80+)', dot: 'bg-[#15803D]' },
  { id: 'excellent,good', label: 'Bons e excelentes (65+)', dot: 'bg-[#0F766E]' },
  { id: 'excellent,good,fair', label: 'Até preço justo (48+)', dot: 'bg-[#2563EB]' },
];

const FEATURES_LIST = [
  'Garagem',
  'Elevador',
  'Varanda',
  'Terraço',
  'Piscina',
  'Vista Mar',
  'Jardim',
  'Renovado',
  'Ar Condicionado',
];

export const FilterPanel: React.FC<FilterPanelProps> = ({ filters, onUpdate, onReset }) => {
  const toggleTypology = (t: string) => {
    const exists = filters.typologies.includes(t);
    const next = exists
      ? filters.typologies.filter((x) => x !== t)
      : [...filters.typologies, t];
    onUpdate({ typologies: next, page: 1 });
  };

  const toggleFeature = (f: string) => {
    const exists = filters.features.includes(f);
    const next = exists
      ? filters.features.filter((x) => x !== f)
      : [...filters.features, f];
    onUpdate({ features: next, page: 1 });
  };

  return (
    <aside className="panel rounded-md divide-y divide-[#ECEEE8] text-sm">
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between">
        <span className="font-display font-bold text-[#141414]">Filtros</span>
        <button
          onClick={onReset}
          className="text-xs font-medium text-[#B62682] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Limpar
        </button>
      </div>

      {/* Deal Score Rating */}
      <div className="p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#5B6057]">
          Avaliação de Preço
        </div>
        <div className="space-y-1.5">
          {DEAL_OPTIONS.map((opt) => (
            <label
              key={opt.id}
              className="flex items-center gap-2.5 text-[13px] text-[#2A2D28] cursor-pointer hover:text-[#141414]"
            >
              <input
                type="radio"
                name="dealRating"
                checked={filters.dealRating === opt.id}
                onChange={() => onUpdate({ dealRating: opt.id, page: 1 })}
                className="accent-[#B62682] cursor-pointer"
              />
              <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dot}`} />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Property Type */}
      <div className="p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#5B6057]">
          Tipo de Imóvel
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'apartment', label: 'Apartamento' },
            { id: 'house', label: 'Moradia' },
            { id: 'land', label: 'Terreno' },
          ].map((pt) => (
            <button
              key={pt.id}
              onClick={() => onUpdate({ propertyType: pt.id, page: 1 })}
              className={`px-2.5 py-1.5 rounded-sm text-xs font-medium border transition-colors cursor-pointer ${
                filters.propertyType === pt.id
                  ? 'bg-[#141414] text-white border-[#141414]'
                  : 'bg-white text-[#343832] border-[#D5D9D0] hover:bg-[#F5F6F3]'
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#5B6057]">
          Preço (€)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Mínimo"
            value={filters.minPrice}
            onChange={(e) => onUpdate({ minPrice: e.target.value, page: 1 })}
            className="w-full h-9 px-2.5 rounded-sm border border-[#C8CCC3] text-xs text-[#141414] focus:outline-none focus:border-[#141414] tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Máximo"
            value={filters.maxPrice}
            onChange={(e) => onUpdate({ maxPrice: e.target.value, page: 1 })}
            className="w-full h-9 px-2.5 rounded-sm border border-[#C8CCC3] text-xs text-[#141414] focus:outline-none focus:border-[#141414] tabular-nums"
          />
        </div>
      </div>

      {/* Area Range */}
      <div className="p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#5B6057]">
          Área (m²)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Mín m²"
            value={filters.minArea}
            onChange={(e) => onUpdate({ minArea: e.target.value, page: 1 })}
            className="w-full h-9 px-2.5 rounded-sm border border-[#C8CCC3] text-xs text-[#141414] focus:outline-none focus:border-[#141414] tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Máx m²"
            value={filters.maxArea}
            onChange={(e) => onUpdate({ maxArea: e.target.value, page: 1 })}
            className="w-full h-9 px-2.5 rounded-sm border border-[#C8CCC3] text-xs text-[#141414] focus:outline-none focus:border-[#141414] tabular-nums"
          />
        </div>
      </div>

      {/* Typologies */}
      <div className="p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#5B6057]">
          Tipologia
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {TYPOLOGIES.map((t) => {
            const active = filters.typologies.includes(t);
            return (
              <button
                key={t}
                onClick={() => toggleTypology(t)}
                className={`py-1.5 rounded-sm text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B62682] text-white border-[#B62682]'
                    : 'bg-white text-[#343832] border-[#D5D9D0] hover:bg-[#F5F6F3]'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* Features checkboxes */}
      <div className="p-4 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wide text-[#5B6057] mb-2">
          Características
        </div>
        <div className="space-y-1.5">
          {FEATURES_LIST.map((f) => {
            const active = filters.features.includes(f);
            return (
              <label
                key={f}
                className="flex items-center gap-2 text-[13px] text-[#2A2D28] cursor-pointer hover:text-[#141414]"
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleFeature(f)}
                  className="accent-[#B62682] rounded-xs cursor-pointer"
                />
                <span>{f}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Portal & Seller */}
      <div className="p-4 space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wide text-[#5B6057] block">
            Portal de origem
          </label>
          <select
            value={filters.source}
            onChange={(e) => onUpdate({ source: e.target.value, page: 1 })}
            className="w-full h-9 px-2.5 rounded-sm border border-[#C8CCC3] bg-white text-xs text-[#141414] cursor-pointer"
          >
            <option value="all">Todos os portais</option>
            <option value="imovirtual">Imovirtual</option>
            <option value="olx">OLX Imóveis</option>
            <option value="custojusto">CustoJusto</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wide text-[#5B6057] block">
            Anunciante
          </label>
          <select
            value={filters.sellerType}
            onChange={(e) => onUpdate({ sellerType: e.target.value, page: 1 })}
            className="w-full h-9 px-2.5 rounded-sm border border-[#C8CCC3] bg-white text-xs text-[#141414] cursor-pointer"
          >
            <option value="all">Particulares e Agências</option>
            <option value="private">Apenas Particulares</option>
            <option value="agency">Apenas Agências</option>
          </select>
        </div>
      </div>
    </aside>
  );
};
