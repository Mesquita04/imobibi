import React from 'react';
import { Heart, RefreshCw, Scale } from 'lucide-react';
import type { HubStats, SyncStatus } from '../types';

interface NavbarProps {
  stats: HubStats | null;
  sync: SyncStatus | null;
  transaction: string;
  onlyFavorites: boolean;
  compareCount: number;
  onSelectTransaction: (tx: string) => void;
  onToggleFavorites: () => void;
  onOpenCompare: () => void;
  onTriggerSync: () => void;
  onGoHome: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  stats,
  sync,
  transaction,
  onlyFavorites,
  compareCount,
  onSelectTransaction,
  onToggleFavorites,
  onOpenCompare,
  onTriggerSync,
  onGoHome,
}) => {
  const isSyncing = Boolean(sync?.running);
  const progressPct =
    sync && sync.totalTasks > 0
      ? Math.round((sync.completedTasks / sync.totalTasks) * 100)
      : 0;

  return (
    <header className="sticky top-0 z-40">
      {/* Iconic crisp Idealista-style lime top header */}
      <div className="bg-[#E1F56E] border-b border-[#C9DE55]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {/* Clean editorial wordmark */}
            <button
              onClick={onGoHome}
              className="flex items-baseline gap-1.5 text-left focus:outline-none cursor-pointer"
            >
              <span className="font-display font-extrabold text-[26px] tracking-[-0.04em] text-[#141414] leading-none">
                imobibi
              </span>
              <span className="text-[11px] font-semibold text-[#3C421C] hidden sm:inline">
                portugal
              </span>
            </button>

            {/* Primary Nav Links */}
            <nav className="hidden md:flex items-center gap-1 text-[14px]">
              {[
                { id: 'buy', label: 'Comprar' },
                { id: 'rent', label: 'Arrendar' },
                { id: 'all', label: 'Todos' },
              ].map((item) => {
                const active = !onlyFavorites && transaction === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectTransaction(item.id)}
                    className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#141414] text-white'
                        : 'text-[#1F2312] hover:bg-black/8'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2">
            {stats && (
              <span className="hidden lg:inline-flex items-center gap-2 text-xs font-medium text-[#2A3013] mr-2 tabular-nums">
                <strong>{stats.total.toLocaleString('pt-PT')}</strong> anúncios indexados
                <span className="opacity-40">·</span>
                <strong>{stats.good_deals || 0}</strong> bons negócios
              </span>
            )}

            {compareCount > 0 && (
              <button
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141414] text-white text-xs font-semibold hover:bg-[#2a2a2a] transition-colors cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5" />
                Comparar ({compareCount})
              </button>
            )}

            <button
              onClick={onToggleFavorites}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                onlyFavorites
                  ? 'bg-[#B62682] text-white border-[#B62682]'
                  : 'bg-white text-[#141414] border-[#C9DE55] hover:bg-[#F9FBF0]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-white' : ''}`} />
              <span className="hidden sm:inline">Favoritos</span>
              {stats && stats.favoritesCount > 0 && (
                <span className="font-bold">({stats.favoritesCount})</span>
              )}
            </button>

            <button
              onClick={onTriggerSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white text-[#141414] border border-[#C9DE55] hover:bg-[#F9FBF0] disabled:opacity-70 transition-colors cursor-pointer"
              title="Atualizar anúncios diretamente dos portais portugueses"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">
                {isSyncing ? `A atualizar ${progressPct}%` : 'Atualizar portais'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Thin live sync status bar */}
      {isSyncing && sync && (
        <div className="bg-[#141414] text-white text-xs px-4 py-1.5">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-4">
            <span className="truncate">
              A recolher anúncios reais em <strong>{sync.targetLabel}</strong> ({sync.completedTasks}/{sync.totalTasks} fontes · {sync.fetchedCount} encontrados)
            </span>
            <div className="w-32 sm:w-48 h-1.5 bg-white/20 rounded-xs overflow-hidden shrink-0">
              <div
                className="h-full bg-[#E1F56E] transition-all duration-300"
                style={{ width: `${Math.max(8, progressPct)}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
