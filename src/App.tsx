import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Loader2,
  MapPin,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DistrictMeta,
  FiltersState,
  HubStats,
  Listing,
  ListingDetail,
  SyncStatus,
  ZoneSummary,
} from './types';
import { Navbar } from './components/Navbar';
import { HeroSearch } from './components/HeroSearch';
import { FilterPanel } from './components/FilterPanel';
import { ListingCard } from './components/ListingCard';
import { ListingDetailView } from './components/ListingDetailView';
import { CompareModal } from './components/CompareModal';

const INITIAL_FILTERS: FiltersState = {
  q: '',
  territory: 'all',
  district: 'all',
  concelho: 'all',
  transaction: 'buy',
  propertyType: 'all',
  typologies: [],
  minPrice: '',
  maxPrice: '',
  minArea: '',
  maxArea: '',
  dealRating: 'all',
  source: 'all',
  sellerType: 'all',
  features: [],
  sort: 'score_desc',
  onlyFavorites: false,
  page: 1,
};

const SORT_TABS = [
  { id: 'score_desc', label: 'Melhor negócio' },
  { id: 'price_asc', label: 'Mais baratos' },
  { id: 'sqm_asc', label: 'Menor €/m²' },
  { id: 'savings_desc', label: 'Maior poupança' },
  { id: 'newest', label: 'Mais recentes' },
  { id: 'area_desc', label: 'Maior área' },
];

const QUICK_ZONES = [
  { district: 'Porto', concelho: 'Vila do Conde', label: 'Vila do Conde' },
  { district: 'Porto', concelho: 'Porto', label: 'Porto' },
  { district: 'Lisboa', concelho: 'Lisboa', label: 'Lisboa' },
  { district: 'Lisboa', concelho: 'Cascais', label: 'Cascais' },
  { district: 'Braga', concelho: 'Braga', label: 'Braga' },
  { district: 'Faro', concelho: 'Albufeira', label: 'Albufeira' },
  { district: 'Madeira', concelho: 'Funchal', label: 'Funchal (Madeira)' },
  { district: 'Açores', concelho: 'Ponta Delgada', label: 'Ponta Delgada (Açores)' },
];

export default function App() {
  const [filters, setFilters] = useState<FiltersState>(INITIAL_FILTERS);
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [zoneSummary, setZoneSummary] = useState<ZoneSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [districts, setDistricts] = useState<DistrictMeta[]>([]);
  const [stats, setStats] = useState<HubStats | null>(null);
  const [sync, setSync] = useState<SyncStatus | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ListingDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [compareItems, setCompareItems] = useState<Listing[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Track which locations we already auto-fetched and their deep page cursor
  const autoFetchedRef = useRef<Set<string>>(new Set());
  const deepPageRef = useRef<Record<string, number>>({});

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3800);
  }, []);

  const fetchMeta = useCallback(async () => {
    try {
      const [statsRes, locRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/locations'),
      ]);
      if (statsRes.ok) {
        const sData = await statsRes.json();
        setStats(sData.stats);
        setSync(sData.sync);
      }
      if (locRes.ok) {
        const lData = await locRes.json();
        setDistricts(lData.districts || []);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  const triggerSync = useCallback(
    async (opts?: {
      district?: string;
      concelho?: string;
      q?: string;
      transaction?: string;
      startPage?: number;
      silent?: boolean;
    }) => {
      const district = opts?.district ?? (filters.district !== 'all' ? filters.district : '');
      const concelho = opts?.concelho ?? (filters.concelho !== 'all' ? filters.concelho : '');
      const q = opts?.q ?? filters.q.trim();
      const transaction = opts?.transaction ?? filters.transaction;
      const startPage = opts?.startPage ?? 1;

      try {
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ district, concelho, q, transaction, startPage }),
        });
        if (res.ok) {
          const data = await res.json();
          setSync(data.sync);
          if (!opts?.silent && data.started) {
            const label = concelho
              ? `${concelho}, ${district}`
              : q || district || 'Portugal';
            showToast(`A procurar anúncios reais em ${label} nos portais...`);
          }
        }
      } catch {
        if (!opts?.silent) showToast('Erro ao contactar os portais.');
      }
    },
    [filters.district, filters.concelho, filters.q, filters.transaction, showToast]
  );

  const fetchListings = useCallback(
    async (f: FiltersState, allowAutoFetch = true) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (f.q.trim()) params.set('q', f.q.trim());
        if (f.territory !== 'all') params.set('territory', f.territory);
        if (f.district !== 'all') params.set('district', f.district);
        if (f.concelho !== 'all') params.set('concelho', f.concelho);
        if (f.transaction !== 'all') params.set('transaction', f.transaction);
        if (f.propertyType !== 'all') params.set('propertyType', f.propertyType);
        if (f.typologies.length) params.set('typologies', f.typologies.join(','));
        if (f.minPrice) params.set('minPrice', f.minPrice);
        if (f.maxPrice) params.set('maxPrice', f.maxPrice);
        if (f.minArea) params.set('minArea', f.minArea);
        if (f.maxArea) params.set('maxArea', f.maxArea);
        if (f.dealRating !== 'all') params.set('dealRating', f.dealRating);
        if (f.source !== 'all') params.set('source', f.source);
        if (f.sellerType !== 'all') params.set('sellerType', f.sellerType);
        if (f.features.length) params.set('feature', f.features.join(','));
        if (f.onlyFavorites) params.set('onlyFavorites', 'true');
        params.set('sort', f.sort);
        params.set('page', String(f.page));
        params.set('limit', '24');

        const res = await fetch(`/api/listings?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setListings(data.items || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
          setZoneSummary(data.zoneSummary || null);

          // Automatic deep live scrape ONLY when a specific concelho is selected!
          const hasConcelhoSelected = f.district !== 'all' && f.concelho !== 'all';
          const hasExtraNarrowing =
            f.minPrice || f.maxPrice || f.minArea || f.maxArea || f.onlyFavorites || f.dealRating !== 'all';

          if (allowAutoFetch && hasConcelhoSelected && !hasExtraNarrowing && data.total < 25) {
            const locKey = `${f.district}|${f.concelho}|${f.transaction}`;
            if (!autoFetchedRef.current.has(locKey)) {
              autoFetchedRef.current.add(locKey);
              deepPageRef.current[locKey] = 1;
              triggerSync({
                district: f.district,
                concelho: f.concelho,
                q: '',
                transaction: f.transaction,
                startPage: 1,
                silent: true,
              });
            }
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [triggerSync]
  );

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchListings(filters, true);
    }, 220);
    return () => clearTimeout(t);
  }, [filters, fetchListings]);

  // Poll sync progress and stream newly scraped ads into the list live!
  useEffect(() => {
    if (!sync?.running) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/sync/status');
        if (!res.ok) return;
        const data = await res.json();
        setSync(data.sync);
        setStats(data.stats);
        fetchListings(filters, false);
        if (!data.sync.running) {
          fetchMeta();
          showToast(
            `${data.sync.fetchedCount} anúncios reais recolhidos em ${data.sync.targetLabel}.`
          );
        }
      } catch {
        // ignore
      }
    }, 1800);
    return () => clearInterval(interval);
  }, [sync?.running, fetchListings, fetchMeta, filters, showToast]);

  // Load detail page
  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetch(`/api/listings/${selectedId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) {
          setSelectedDetail(data);
          setDetailLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const updateFilters = useCallback((patch: Partial<FiltersState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleLoadMoreFromPortals = useCallback(() => {
    const locKey = `${filters.district}|${filters.concelho}|${filters.q.trim().toLowerCase()}|${filters.transaction}`;
    const nextStart = (deepPageRef.current[locKey] || 1) + 3;
    deepPageRef.current[locKey] = nextStart;
    triggerSync({
      district: filters.district !== 'all' ? filters.district : '',
      concelho: filters.concelho !== 'all' ? filters.concelho : '',
      q: filters.q.trim(),
      transaction: filters.transaction,
      startPage: nextStart,
    });
  }, [filters, triggerSync]);

  const handleSearchSubmit = useCallback(() => {
    const locKey = `${filters.district}|${filters.concelho}|${filters.q.trim().toLowerCase()}|${filters.transaction}`;
    deepPageRef.current[locKey] = 1;
    autoFetchedRef.current.add(locKey);
    triggerSync({
      district: filters.district !== 'all' ? filters.district : '',
      concelho: filters.concelho !== 'all' ? filters.concelho : '',
      q: filters.q.trim(),
      transaction: filters.transaction,
      startPage: 1,
    });
  }, [filters, triggerSync]);

  const handleClearCache = useCallback(async () => {
    try {
      const res = await fetch('/api/listings', { method: 'DELETE' });
      if (res.ok) {
        autoFetchedRef.current.clear();
        deepPageRef.current = {};
        setListings([]);
        setTotal(0);
        setZoneSummary(null);
        setCompareItems([]);
        fetchMeta();
        showToast('Cache limpa. Escolhe uma zona para ir buscar anúncios frescos.');
      }
    } catch {
      // ignore
    }
  }, [fetchMeta, showToast]);

  const handleToggleFavorite = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/favorites/${id}`, { method: 'POST' });
        if (!res.ok) return;
        const { is_favorite } = await res.json();
        setListings((prev) =>
          prev.map((item) => (item.id === id ? { ...item, is_favorite } : item))
        );
        setSelectedDetail((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            is_favorite: prev.id === id ? is_favorite : prev.is_favorite,
            similar: prev.similar.map((s) =>
              s.id === id ? { ...s, is_favorite } : s
            ),
          };
        });
        fetchMeta();
      } catch {
        // ignore
      }
    },
    [fetchMeta]
  );

  const handleToggleCompare = useCallback(
    (listing: Listing) => {
      setCompareItems((prev) => {
        if (prev.some((x) => x.id === listing.id)) {
          return prev.filter((x) => x.id !== listing.id);
        }
        if (prev.length >= 3) {
          showToast('Podes comparar até 3 imóveis em simultâneo.');
          return prev;
        }
        return [...prev, listing];
      });
    },
    [showToast]
  );

  // Build dynamic Idealista-style page heading
  const locationLabel =
    filters.concelho !== 'all'
      ? `${filters.concelho}, ${filters.district}`
      : filters.district !== 'all'
      ? filters.district
      : filters.q.trim()
      ? `"${filters.q.trim()}"`
      : filters.territory !== 'all'
      ? filters.territory
      : 'Portugal';

  const txLabel =
    filters.transaction === 'rent'
      ? 'para arrendar'
      : filters.transaction === 'buy'
      ? 'à venda'
      : '';

  const activeFilterCount =
    (filters.propertyType !== 'all' ? 1 : 0) +
    filters.typologies.length +
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.minArea ? 1 : 0) +
    (filters.maxArea ? 1 : 0) +
    (filters.dealRating !== 'all' ? 1 : 0) +
    (filters.source !== 'all' ? 1 : 0) +
    (filters.sellerType !== 'all' ? 1 : 0) +
    filters.features.length;

  return (
    <div className="min-h-screen bg-[#F4F5F2] flex flex-col">
      <Navbar
        stats={stats}
        sync={sync}
        transaction={filters.transaction}
        onlyFavorites={filters.onlyFavorites}
        compareCount={compareItems.length}
        onSelectTransaction={(tx) => {
          setSelectedId(null);
          updateFilters({ transaction: tx, onlyFavorites: false, page: 1 });
        }}
        onToggleFavorites={() => {
          setSelectedId(null);
          updateFilters({ onlyFavorites: !filters.onlyFavorites, page: 1 });
        }}
        onOpenCompare={() => setCompareOpen(true)}
        onTriggerSync={() => handleSearchSubmit()}
        onGoHome={() => {
          setSelectedId(null);
          updateFilters({ onlyFavorites: false });
        }}
      />

      <main className="flex-1 pb-12">
        {selectedId ? (
          detailLoading || !selectedDetail ? (
            <div className="max-w-[1280px] mx-auto px-6 py-24 flex flex-col items-center justify-center gap-3 text-[#5B6057]">
              <Loader2 className="w-7 h-7 text-[#B62682] animate-spin" />
              <p className="text-sm font-medium">A carregar anúncio...</p>
            </div>
          ) : (
            <ListingDetailView
              listing={selectedDetail}
              compareIds={compareItems.map((x) => x.id)}
              onBack={() => setSelectedId(null)}
              onSelectListing={(id) => setSelectedId(id)}
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
            />
          )
        ) : (
          <>
            <HeroSearch
              filters={filters}
              districts={districts}
              zoneSummary={zoneSummary}
              isSyncing={Boolean(sync?.running)}
              onUpdateFilters={updateFilters}
              onSearchSubmit={handleSearchSubmit}
            />

            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-5">
              {/* Idealista-style Breadcrumb + Result Heading */}
              <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <div className="text-xs text-[#6B7067] flex items-center gap-1.5 mb-1">
                    <span>Imobibi</span>
                    <span>›</span>
                    <span>{filters.territory === 'all' ? 'Portugal' : filters.territory}</span>
                    {filters.district !== 'all' && (
                      <>
                        <span>›</span>
                        <span>{filters.district}</span>
                      </>
                    )}
                    {filters.concelho !== 'all' && (
                      <>
                        <span>›</span>
                        <span className="font-semibold text-[#141414]">{filters.concelho}</span>
                      </>
                    )}
                  </div>
                  <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#141414] tracking-tight tabular-nums">
                    {filters.onlyFavorites
                      ? `${total} imóveis guardados nos favoritos`
                      : `${total.toLocaleString('pt-PT')} casas e imóveis ${txLabel} em ${locationLabel}`}
                  </h1>
                </div>

                {/* Explicit deep-crawl & clear-cache buttons right in the header */}
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    onClick={handleLoadMoreFromPortals}
                    disabled={Boolean(sync?.running)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-white border border-[#C8CCC3] hover:border-[#141414] text-xs font-semibold text-[#141414] disabled:opacity-60 transition-colors cursor-pointer"
                    title="Ir buscar mais páginas de anúncios diretamente no Imovirtual, OLX e CustoJusto para esta zona"
                  >
                    <Download className="w-3.5 h-3.5 text-[#B62682]" />
                    {sync?.running ? 'A carregar dos portais...' : 'Carregar mais dos portais'}
                  </button>

                  {stats && stats.total > 0 && (
                    <button
                      onClick={handleClearCache}
                      disabled={Boolean(sync?.running)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-white border border-[#DFE2DB] hover:border-[#B91C1C] hover:text-[#B91C1C] text-xs font-medium text-[#5B6057] disabled:opacity-50 transition-colors cursor-pointer"
                      title="Limpar todos os anúncios carregados em cache"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Limpar cache
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Idealista Filter Sidebar */}
                <div className="hidden lg:block lg:col-span-3">
                  <FilterPanel
                    filters={filters}
                    onUpdate={updateFilters}
                    onReset={() =>
                      setFilters({ ...INITIAL_FILTERS, transaction: filters.transaction })
                    }
                  />
                </div>

                {/* Right Main Listings Column */}
                <div className="lg:col-span-9 space-y-3">
                  {/* Sort Tabs Bar (Idealista style) */}
                  <div className="panel rounded-md px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      <button
                        onClick={() => setMobileFiltersOpen(true)}
                        className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#141414] text-white text-xs font-semibold mr-2 shrink-0 cursor-pointer"
                      >
                        <Filter className="w-3.5 h-3.5" />
                        Filtros {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                      </button>

                      <span className="text-xs text-[#6B7067] mr-1 hidden sm:inline">Ordenar:</span>
                      {SORT_TABS.map((tab) => {
                        const active = filters.sort === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => updateFilters({ sort: tab.id, page: 1 })}
                            className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#E1F56E] text-[#141414]'
                                : 'text-[#4A4F46] hover:bg-[#F2F4EF]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Listing Feed (Horizontal Idealista Cards) */}
                  {loading && listings.length === 0 ? (
                    <div className="space-y-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div
                          key={i}
                          className="panel rounded-md h-56 animate-pulse bg-white"
                        />
                      ))}
                    </div>
                  ) : listings.length === 0 ? (
                    <div className="panel rounded-md p-8 sm:p-10 text-center space-y-4">
                      <h3 className="font-display font-bold text-lg text-[#141414]">
                        {sync?.running
                          ? `A procurar anúncios reais em ${locationLabel}...`
                          : filters.district !== 'all' && filters.concelho === 'all'
                          ? `Seleciona um concelho em ${filters.district}`
                          : stats && stats.total === 0
                          ? 'Escolhe um distrito e um concelho para começar'
                          : `Sem resultados carregados para ${locationLabel}`}
                      </h3>
                      <p className="text-sm text-[#5B6057] max-w-lg mx-auto">
                        {sync?.running
                          ? 'Os anúncios aparecem automaticamente à medida que chegam do Imovirtual, OLX e CustoJusto e o €/m² real da zona é calculado em tempo real.'
                          : filters.district !== 'all' && filters.concelho === 'all'
                          ? `Escolhe o concelho acima para ir buscar automaticamente os imóveis dessa zona e calcular a média real €/m² (∑€/∑m²).`
                          : 'A Imobibi só vai buscar anúncios quando selecionas um concelho (ou clicas em Procurar) e calcula a média real €/m² (∑€/∑m²) diretamente sobre os imóveis carregados.'}
                      </p>

                      {!sync?.running && (
                        <div className="pt-2 space-y-3">
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              onClick={handleSearchSubmit}
                              className="px-4 py-2 rounded-sm bg-[#B62682] hover:bg-[#991E6C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Buscar {locationLabel} nos portais
                            </button>
                            {stats && stats.total > 0 && (
                              <button
                                onClick={() => setFilters(INITIAL_FILTERS)}
                                className="px-4 py-2 rounded-sm bg-white border border-[#C8CCC3] hover:bg-[#F5F6F3] text-[#141414] text-xs font-semibold cursor-pointer"
                              >
                                Limpar filtros
                              </button>
                            )}
                          </div>

                          <div className="pt-3 border-t border-[#ECEEE8]">
                            <div className="text-[11px] font-bold uppercase tracking-wide text-[#7A8075] mb-2">
                              Pesquisas rápidas por concelho
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                              {QUICK_ZONES.map((z) => (
                                <button
                                  key={`${z.district}-${z.concelho}`}
                                  onClick={() => {
                                    updateFilters({
                                      territory: 'all',
                                      district: z.district,
                                      concelho: z.concelho,
                                      q: '',
                                      page: 1,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[#F6F7F4] hover:bg-[#E1F56E] border border-[#DFE2DB] text-xs font-medium text-[#141414] transition-colors cursor-pointer"
                                >
                                  <MapPin className="w-3 h-3 text-[#5B6057]" />
                                  {z.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {listings.map((item) => (
                          <ListingCard
                            key={item.id}
                            listing={item}
                            isComparing={compareItems.some((c) => c.id === item.id)}
                            onSelect={(id) => setSelectedId(id)}
                            onToggleFavorite={handleToggleFavorite}
                            onToggleCompare={handleToggleCompare}
                          />
                        ))}
                      </div>

                      {/* Pagination + Load More from Portals */}
                      <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                        <button
                          onClick={handleLoadMoreFromPortals}
                          disabled={Boolean(sync?.running)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-white border border-[#C8CCC3] hover:border-[#141414] text-xs font-semibold text-[#141414] disabled:opacity-60 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#B62682]" />
                          {sync?.running
                            ? 'A recolher mais páginas...'
                            : `Carregar mais anúncios de ${locationLabel} dos portais`}
                        </button>

                        {totalPages > 1 && (
                          <div className="flex items-center gap-1.5">
                            <button
                              disabled={filters.page <= 1}
                              onClick={() => {
                                updateFilters({ page: filters.page - 1 });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-3 py-2 rounded-sm bg-white border border-[#C8CCC3] text-xs font-semibold text-[#141414] disabled:opacity-40 hover:bg-[#F5F6F3] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" /> Anterior
                            </button>
                            <span className="px-3 py-2 text-xs font-semibold text-[#5B6057] tabular-nums">
                              Página {filters.page} de {totalPages}
                            </span>
                            <button
                              disabled={filters.page >= totalPages}
                              onClick={() => {
                                updateFilters({ page: filters.page + 1 });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-3 py-2 rounded-sm bg-white border border-[#C8CCC3] text-xs font-semibold text-[#141414] disabled:opacity-40 hover:bg-[#F5F6F3] inline-flex items-center gap-1 cursor-pointer"
                            >
                              Seguinte <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 lg:hidden flex justify-end">
          <div className="w-full max-w-sm bg-[#F4F5F2] h-full overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-base text-[#141414]">Filtros</span>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="w-8 h-8 rounded-sm bg-white border border-[#DFE2DB] flex items-center justify-center text-[#141414]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <FilterPanel
              filters={filters}
              onUpdate={updateFilters}
              onReset={() =>
                setFilters({ ...INITIAL_FILTERS, transaction: filters.transaction })
              }
            />
            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full py-2.5 rounded-sm bg-[#B62682] text-white text-sm font-semibold"
            >
              Ver {total} imóveis
            </button>
          </div>
        </div>
      )}

      {/* Compare Modal */}
      {compareOpen && (
        <CompareModal
          items={compareItems}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) =>
            setCompareItems((prev) => {
              const next = prev.filter((x) => x.id !== id);
              if (next.length === 0) setCompareOpen(false);
              return next;
            })
          }
          onSelect={(id) => setSelectedId(id)}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-sm bg-[#141414] text-white text-xs font-medium shadow-lg max-w-sm">
          {toast}
        </div>
      )}

      {/* Minimal Editorial Footer */}
      <footer className="border-t border-[#DFE2DB] bg-white py-5 px-4 text-xs text-[#5B6057]">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong className="font-display text-[#141414]">imobibi</strong> — Agregador de imóveis com análise de preço €/m² em Portugal Continental, Madeira e Açores.
          </div>
          <div>
            Fontes: Imovirtual · OLX Imóveis · CustoJusto
          </div>
        </div>
      </footer>
    </div>
  );
}
