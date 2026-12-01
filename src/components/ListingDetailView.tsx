import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  MapPin,
  Scale,
} from 'lucide-react';
import type { Listing, ListingDetail } from '../types';
import {
  formatArea,
  formatEuro,
  formatPropertyType,
  formatRelativeDate,
  formatSqmPrice,
  getDealTheme,
  getSourceBadgeClass,
} from '../utils/format';
import { PriceGauge } from './PriceGauge';
import { ListingCard } from './ListingCard';

interface ListingDetailViewProps {
  listing: ListingDetail;
  compareIds: number[];
  onBack: () => void;
  onSelectListing: (id: number) => void;
  onToggleFavorite: (id: number) => void;
  onToggleCompare: (listing: Listing) => void;
}

export const ListingDetailView: React.FC<ListingDetailViewProps> = ({
  listing,
  compareIds,
  onBack,
  onSelectListing,
  onToggleFavorite,
  onToggleCompare,
}) => {
  const [photoIndex, setPhotoIndex] = useState(0);
  const images = listing.images || [];
  const isRent = listing.transaction_type === 'rent';
  const theme = getDealTheme(listing.deal_rating);
  const isComparing = compareIds.includes(listing.id);

  const prevPhoto = () =>
    setPhotoIndex((i) => (i === 0 ? Math.max(0, images.length - 1) : i - 1));
  const nextPhoto = () =>
    setPhotoIndex((i) => (i >= images.length - 1 ? 0 : i + 1));

  const locationLine = [listing.freguesia, listing.concelho, listing.district]
    .filter(Boolean)
    .filter((v, i, arr) => i === 0 || v.toLowerCase() !== arr[i - 1].toLowerCase())
    .join(', ');

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Top breadcrumb bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-semibold text-[#145BC0] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar à lista de imóveis
        </button>

        <div className="text-[#5B6057] flex items-center gap-1.5 flex-wrap">
          <span>Portugal</span>
          <span>›</span>
          <span>{listing.territory}</span>
          <span>›</span>
          <span>{listing.district}</span>
          {listing.concelho && listing.concelho !== listing.district && (
            <>
              <span>›</span>
              <span className="font-semibold text-[#141414]">{listing.concelho}</span>
            </>
          )}
        </div>
      </div>

      {/* Main 2-column Idealista detail grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Crisp Photo Viewer */}
          <div className="panel rounded-md overflow-hidden">
            <div className="relative aspect-[16/10] bg-[#EAECE7]">
              {images.length > 0 ? (
                <img
                  src={images[photoIndex]}
                  alt={`${listing.title} - foto ${photoIndex + 1}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#8B9086]">
                  <ImageIcon className="w-10 h-10 mb-2 opacity-50" />
                  <span className="text-sm">Sem fotografias disponíveis</span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    onClick={prevPhoto}
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={nextPhoto}
                    aria-label="Próxima foto"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xs bg-black/70 text-white text-xs font-medium tabular-nums">
                    {photoIndex + 1} / {images.length}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnail strip */}
            {images.length > 1 && (
              <div className="p-2.5 bg-[#F9FAF8] border-t border-[#E5E8E2] flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setPhotoIndex(i)}
                    className={`w-20 h-14 rounded-xs overflow-hidden shrink-0 border-2 cursor-pointer ${
                      i === photoIndex
                        ? 'border-[#B62682]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title, Price & Idealista-style structured specs */}
          <div className="panel rounded-md p-6 space-y-5">
            <div className="space-y-2 border-b border-[#ECEEE8] pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-xs bg-[#F2F4EF] border border-[#DCE0D8] font-semibold text-[#2A2D28]">
                  {formatPropertyType(listing.property_type)} · {isRent ? 'Arrendar' : 'Comprar'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-xs border font-semibold ${getSourceBadgeClass(
                    listing.source
                  )}`}
                >
                  Origem: {listing.source_label}
                </span>
                <span className="text-[#6B7067]">
                  Publicado {formatRelativeDate(listing.published_at)}
                </span>
              </div>

              <h1 className="font-display text-2xl font-extrabold text-[#141414] leading-snug">
                {listing.title}
              </h1>

              <p className="text-sm text-[#5B6057] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#7A8075] shrink-0" />
                <span>{locationLine}</span>
                {listing.address_hint && (
                  <span className="text-xs text-[#868B82]">({listing.address_hint})</span>
                )}
              </p>

              <div className="pt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-display text-3xl font-extrabold text-[#141414] tabular-nums">
                  {formatEuro(listing.price, isRent)}
                </span>
                {listing.price_per_m2 && (
                  <span className="text-sm text-[#5B6057] tabular-nums">
                    {formatSqmPrice(listing.price_per_m2, isRent)}
                  </span>
                )}
                {listing.typology && (
                  <span className="text-sm font-semibold text-[#2A2D28]">· {listing.typology}</span>
                )}
                {listing.area_m2 && (
                  <span className="text-sm font-semibold text-[#2A2D28]">· {formatArea(listing.area_m2)}</span>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h2 className="font-display font-bold text-base text-[#141414]">
                Descrição do imóvel
              </h2>
              <p className="text-sm text-[#343832] leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            </div>

            {/* Basic Specs List (Idealista bullet style) */}
            <div className="pt-4 border-t border-[#ECEEE8] grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="font-display font-bold text-sm text-[#141414]">
                  Características básicas
                </h3>
                <ul className="space-y-1.5 text-sm text-[#343832] list-disc pl-5">
                  <li>Tipo: <strong>{formatPropertyType(listing.property_type)}</strong></li>
                  <li>Área: <strong>{formatArea(listing.area_m2)}</strong></li>
                  <li>Tipologia: <strong>{listing.typology || 'Não indicado'}</strong></li>
                  <li>Casas de banho: <strong>{listing.bathrooms || 'Não indicado'}</strong></li>
                  <li>Piso / Andar: <strong>{listing.floor || 'Não indicado'}</strong></li>
                  <li>Estado: <strong>{listing.condition || 'Não indicado'}</strong></li>
                  <li>Certificado energético: <strong>{listing.energy_rating || 'Não indicado'}</strong></li>
                  <li>
                    Anunciante: <strong>{listing.is_private ? 'Particular' : listing.seller_name || 'Agência'}</strong>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-display font-bold text-sm text-[#141414]">
                  Comodidades e extras
                </h3>
                {listing.features.length > 0 ? (
                  <ul className="space-y-1.5 text-sm text-[#343832] list-disc pl-5">
                    {listing.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#6B7067]">
                    Consulta o anúncio original para lista completa de comodidades.
                  </p>
                )}
              </div>
            </div>

            {/* Cross-listed portal detection */}
            {listing.cross_listed && listing.cross_listed.length > 0 && (
              <div className="p-4 rounded-sm bg-[#F5F7FA] border border-[#D4DFEE] space-y-2">
                <div className="text-xs font-bold text-[#1E3A5F]">
                  Anúncio semelhante detetado noutro portal:
                </div>
                <div className="flex flex-wrap gap-2">
                  {listing.cross_listed.map((cl) => (
                    <a
                      key={cl.id}
                      href={cl.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-white border border-[#C6D5EA] text-xs font-semibold text-[#145BC0] hover:underline"
                    >
                      {cl.source_label} — {formatEuro(cl.price, isRent)}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT STICKY COLUMN (4 cols): Imobibi Price Analysis + Original Ad CTA */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className="panel rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ECEEE8] pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#5B6057]">
                  Avaliação Imobibi
                </div>
                <div className={`font-display font-extrabold text-lg ${theme.accentText}`}>
                  {listing.deal_label}
                </div>
              </div>
              <div
                className={`px-3 py-1.5 rounded-sm font-display font-extrabold text-lg tabular-nums ${theme.solidBg}`}
              >
                {listing.deal_score}/100
              </div>
            </div>

            {/* 5-segment AutoScout24-style price bar */}
            <div className={`p-3.5 rounded-sm border space-y-3 ${theme.softSurface}`}>
              <PriceGauge
                score={listing.deal_score}
                rating={listing.deal_rating}
                label={listing.deal_label}
              />

              <div className="pt-2 border-t border-black/8 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#5B6057]">Preço/m² do imóvel:</span>
                  <strong className="text-[#141414]">
                    {formatSqmPrice(listing.price_per_m2, isRent)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6057]">Média em {listing.benchmark_label}:</span>
                  <strong className="text-[#141414]">
                    {formatSqmPrice(listing.reference_price_m2, isRent)}
                  </strong>
                </div>
                {listing.estimated_market_price && (
                  <div className="flex justify-between">
                    <span className="text-[#5B6057]">Valor estimado de mercado:</span>
                    <strong className="text-[#141414]">
                      {formatEuro(listing.estimated_market_price, isRent)}
                    </strong>
                  </div>
                )}
                {listing.estimated_savings !== null && listing.estimated_savings > 0 && (
                  <div className="flex justify-between pt-1 text-[#116B3E] font-semibold">
                    <span>Poupança estimada:</span>
                    <strong>~{formatEuro(listing.estimated_savings, isRent)}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* Primary CTA: Navigate to original listing */}
            <div className="space-y-2">
              <a
                href={listing.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-md bg-[#B62682] hover:bg-[#991E6C] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Ver anúncio original ({listing.source_label})
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onToggleFavorite(listing.id)}
                  className={`py-2 px-3 rounded-md text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    listing.is_favorite
                      ? 'bg-[#FDF0F7] border-[#E4A6CE] text-[#B62682]'
                      : 'bg-white border-[#C8CCC3] text-[#141414] hover:bg-[#F5F6F3]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      listing.is_favorite ? 'fill-[#B62682] text-[#B62682]' : ''
                    }`}
                  />
                  {listing.is_favorite ? 'Guardado' : 'Guardar'}
                </button>

                <button
                  onClick={() => onToggleCompare(listing)}
                  className={`py-2 px-3 rounded-md text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    isComparing
                      ? 'bg-[#141414] border-[#141414] text-white'
                      : 'bg-white border-[#C8CCC3] text-[#141414] hover:bg-[#F5F6F3]'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  {isComparing ? 'No comparador' : 'Comparar'}
                </button>
              </div>
            </div>

            {/* Transparent Score Factors Table */}
            <div className="pt-3 border-t border-[#ECEEE8] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#141414]">Fatores do score</span>
                <span className="text-[#6B7067]">Base: 56 pts</span>
              </div>
              <div className="divide-y divide-[#ECEEE8] border border-[#ECEEE8] rounded-sm">
                {listing.score_breakdown.map((factor, idx) => (
                  <div
                    key={`${factor.key}-${idx}`}
                    className="p-2.5 flex items-start justify-between gap-2 text-xs bg-white"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#141414]">{factor.label}</div>
                      <div className="text-[11px] text-[#5B6057] mt-0.5">{factor.detail}</div>
                    </div>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-xs font-mono font-bold text-[11px] ${
                        factor.points > 0
                          ? 'bg-[#E6F6EC] text-[#116B3E]'
                          : factor.points < 0
                          ? 'bg-[#FDF0F0] text-[#B91C1C]'
                          : 'bg-[#F2F4EF] text-[#5B6057]'
                      }`}
                    >
                      {factor.points > 0 ? `+${factor.points}` : factor.points}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#6B7067]">
                Base de cálculo: <strong>{listing.benchmark_level || 'região'}</strong>.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Similar properties in same district */}
      {listing.similar && listing.similar.length > 0 && (
        <section className="pt-4 space-y-3">
          <h2 className="font-display font-bold text-lg text-[#141414]">
            Outros imóveis em {listing.concelho || listing.district}
          </h2>
          <div className="space-y-3">
            {listing.similar.map((sim) => (
              <ListingCard
                key={sim.id}
                listing={sim}
                isComparing={compareIds.includes(sim.id)}
                onSelect={onSelectListing}
                onToggleFavorite={onToggleFavorite}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
