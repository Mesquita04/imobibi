import React from 'react';
import { MapPin, Search } from 'lucide-react';
import type { DistrictMeta, FiltersState, ZoneSummary } from '../types';

interface HeroSearchProps {
  filters: FiltersState;
  districts: DistrictMeta[];
  zoneSummary: ZoneSummary | null;
  isSyncing: boolean;
  onUpdateFilters: (patch: Partial<FiltersState>) => void;
  onSearchSubmit: () => void;
}

const TERRITORIES = [
  { id: 'all', label: 'Todo o Portugal' },
  { id: 'Continente', label: 'Continente' },
  { id: 'Madeira', label: 'Madeira' },
  { id: 'Açores', label: 'Açores' },
];

export const HeroSearch: React.FC<HeroSearchProps> = ({
  filters,
  districts,
  zoneSummary,
  isSyncing,
  onUpdateFilters,
  onSearchSubmit,
}) => {
  const filteredDistricts =
    filters.territory === 'all'
      ? districts
      : districts.filter((d) => d.territory === filters.territory);

  const selectedDistrictObj = districts.find((d) => d.name === filters.district);
  const concelhos = selectedDistrictObj?.concelhos || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <section className="bg-white border-b border-[#DFE2DB]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3.5 space-y-2.5">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-2">
          {/* Mobile transaction select */}
          <div className="md:hidden">
            <select
              value={filters.transaction}
              onChange={(e) => onUpdateFilters({ transaction: e.target.value, page: 1 })}
              className="w-full h-10 px-3 rounded-md border border-[#C8CCC3] bg-white text-sm font-medium text-[#141414]"
            >
              <option value="buy">Comprar</option>
              <option value="rent">Arrendar</option>
              <option value="all">Comprar e Arrendar</option>
            </select>
          </div>

          {/* District dropdown */}
          <div className="md:col-span-3 relative">
            <MapPin className="w-4 h-4 text-[#6B7067] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={filters.district}
              onChange={(e) =>
                onUpdateFilters({
                  district: e.target.value,
                  concelho: 'all',
                  page: 1,
                })
              }
              className="w-full h-10 pl-9 pr-7 rounded-md border border-[#C8CCC3] bg-white text-sm text-[#141414] focus:outline-none focus:border-[#141414] cursor-pointer"
            >
              <option value="all">Todos os distritos e ilhas</option>
              {filteredDistricts.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} {d.count > 0 ? `(${d.count})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Concelho dropdown — ALL 308 Portuguese concelhos available! */}
          <div className="md:col-span-3">
            <select
              value={filters.concelho}
              disabled={filters.district === 'all'}
              onChange={(e) => onUpdateFilters({ concelho: e.target.value, page: 1 })}
              className="w-full h-10 px-3 rounded-md border border-[#C8CCC3] bg-white text-sm text-[#141414] focus:outline-none focus:border-[#141414] disabled:bg-[#F5F6F3] disabled:text-[#8E938A] disabled:cursor-not-allowed cursor-pointer"
            >
              <option value="all">
                {filters.district === 'all'
                  ? 'Concelho (escolhe distrito)'
                  : `Todos os concelhos (${concelhos.length})`}
              </option>
              {concelhos.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} {c.count > 0 ? `(${c.count})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Free text search (cidade, freguesia, zona, palavra-chave) */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#6B7067] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => onUpdateFilters({ q: e.target.value, page: 1 })}
              placeholder="Cidade, concelho, freguesia ou zona (ex: Vila do Conde)..."
              className="w-full h-10 pl-9 pr-3 rounded-md border border-[#C8CCC3] bg-white text-sm text-[#141414] placeholder:text-[#868B82] focus:outline-none focus:border-[#141414]"
            />
          </div>

          {/* Idealista-style primary berry-magenta Search CTA */}
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isSyncing}
              className="w-full h-10 px-4 rounded-md bg-[#B62682] hover:bg-[#991E6C] disabled:opacity-65 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSyncing ? 'A buscar...' : 'Procurar'}
            </button>
          </div>
        </form>

        {/* Territory quick bar + Regional reference €/m² */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {TERRITORIES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  onUpdateFilters({
                    territory: t.id,
                    district: 'all',
                    concelho: 'all',
                    page: 1,
                  })
                }
                className={`px-2.5 py-1 rounded-sm font-medium border transition-colors cursor-pointer ${
                  filters.territory === t.id
                    ? 'bg-[#141414] text-white border-[#141414]'
                    : 'bg-[#F6F7F4] text-[#454A42] border-[#DFE2DB] hover:bg-[#ECEEE8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="text-[#5C6158] flex items-center gap-3">
            {zoneSummary && zoneSummary.avgSqm !== null && zoneSummary.validCount > 0 && (
              <span className="tabular-nums">
                Média real da zona (∑€/∑m²):{' '}
                <strong className="text-[#141414]">
                  {filters.transaction === 'rent'
                    ? `${zoneSummary.avgSqm.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} €/m²/mês`
                    : `${Math.round(zoneSummary.avgSqm).toLocaleString('pt-PT')} €/m²`}
                </strong>{' '}
                <span className="text-[#7A8075]">({zoneSummary.validCount} imóveis com m²)</span>
              </span>
            )}
            <span className="hidden sm:inline text-[#83887F]">
              Imovirtual · OLX Imóveis · CustoJusto
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
