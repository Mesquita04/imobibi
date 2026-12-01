import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  MapPin,
  Scale,
} from 'lucide-react';
import type { Listing } from '../types';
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

interface ListingCardProps {
  listing: Listing;
  isComparing: boolean;
  onSelect: (id: number) => void;
  onToggleFavorite: (id: number) => void;
  onToggleCompare: (listing: Listing) => void;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  isComparing,
  onSelect,
  onToggleFavorite,
  onToggleCompare,
}) => {
  const [imgIdx, setImgIdx] = useState(0);
  const images = listing.images || [];
  const isRent = listing.transaction_type === 'rent';
  const theme = getDealTheme(listing.deal_rating);
  const pct = listing.price_vs_region_pct;

  const locationText = [listing.freguesia, listing.concelho, listing.district]
    .filter(Boolean)
    .filter((v, i, arr) => i === 0 || v.toLowerCase() !== arr[i - 1].toLowerCase())
    .join(', ');

  const prevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImgIdx((i) => (i === 0 ? images.length - 1 : i - 1));
  };

  const nextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImgIdx((i) => (i >= images.length - 1 ? 0 : i + 1));
  };

  return (
    <article
      onClick={() => onSelect(listing.id)}
      className="listing-row rounded-md overflow-hidden flex flex-col sm:flex-row cursor-pointer group"
    >
      {/* Left: Idealista-style interactive photo carousel */}
      <div className="relative sm:w-[310px] md:w-[340px] h-56 sm:h-auto sm:min-h-[228px] bg-[#EAECE7] shrink-0 overflow-hidden select-none">
        {images.length > 0 ? (
          <img
            src={images[imgIdx]}
            alt={listing.title}
            loading="lazy"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = '0.2';
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#8B9086]">
            <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
            <span className="text-xs">Sem fotografias</span>
          </div>
        )}

        {/* In-card carousel arrows (just like Idealista) */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImg}
              aria-label="Foto anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextImg}
              aria-label="Foto seguinte"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Bottom-left photo counter */}
        {images.length > 0 && (
          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-xs bg-black/65 text-white text-[11px] font-medium tabular-nums">
            {imgIdx + 1} / {images.length}
          </div>
        )}

        {/* Top-left Property Type tag */}
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-xs bg-white/92 text-[#141414] text-[11px] font-semibold">
          {formatPropertyType(listing.property_type)}
        </div>
      </div>

      {/* Right: Crisp structured Idealista-style listing information */}
      <div className="flex-1 p-4 flex flex-col justify-between gap-3 min-w-0">
        <div className="space-y-2">
          {/* Title & Location */}
          <div>
            <h3 className="font-display font-bold text-[16px] leading-snug text-[#145BC0] group-hover:underline line-clamp-1">
              {listing.title}
            </h3>
            <p className="text-xs text-[#5B6057] flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#7A8075]" />
              <span>{locationText}</span>
            </p>
          </div>

          {/* Price + €/m² + Imobibi Deal Score Inline */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="font-display font-extrabold text-[22px] text-[#141414] leading-none tabular-nums">
              {formatEuro(listing.price, isRent)}
            </span>

            {listing.price_per_m2 && (
              <span className="text-xs font-medium text-[#5B6057] tabular-nums">
                {formatSqmPrice(listing.price_per_m2, isRent)}
              </span>
            )}

            {/* Clean AutoScout24/Imobibi Score Pill */}
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[11px] font-semibold tabular-nums ${theme.pill}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
                {listing.deal_label} ({listing.deal_score}/100)
                {pct !== null && pct !== undefined && (
                  <span className="font-bold">
                    · {pct > 0 ? `+${pct}%` : `${pct}%`}
                  </span>
                )}
              </span>
              <div className="hidden xl:block">
                <PriceGauge
                  score={listing.deal_score}
                  rating={listing.deal_rating}
                  label={listing.deal_label}
                  compact
                />
              </div>
            </div>
          </div>

          {/* Clean Inline Specs Row (Idealista style) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-[#2A2D28] tabular-nums">
            {listing.typology && <span>{listing.typology}</span>}
            {listing.area_m2 && <span>{formatArea(listing.area_m2)}</span>}
            {listing.bathrooms && <span>{listing.bathrooms} WC</span>}
            {listing.floor && <span>{listing.floor}</span>}
            {listing.energy_rating && (
              <span className="text-xs px-1.5 py-0.2 bg-[#F2F4EF] border border-[#DCE0D8] rounded-xs">
                CE {listing.energy_rating}
              </span>
            )}
            {listing.features.slice(0, 3).map((feat) => (
              <span key={feat} className="text-xs font-normal text-[#5B6057]">
                · {feat}
              </span>
            ))}
          </div>

          {/* Real 2-line Description Snippet */}
          {listing.description && (
            <p className="text-[13px] text-[#5B6057] leading-relaxed line-clamp-2">
              {listing.description}
            </p>
          )}
        </div>

        {/* Bottom Idealista-style Action Footer */}
        <div className="pt-2.5 border-t border-[#ECEEE8] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2 py-0.5 rounded-xs border text-[11px] font-semibold shrink-0 ${getSourceBadgeClass(
                listing.source
              )}`}
            >
              {listing.source_label}
            </span>
            <span className="text-[#6B7067] truncate max-w-[160px]">
              {listing.is_private ? 'Particular' : listing.seller_name || 'Agência'}
            </span>
            <span className="text-[#999E95] hidden sm:inline">
              · {formatRelativeDate(listing.published_at)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={listing.source_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 font-semibold text-[#B62682] hover:underline"
            >
              Ver original
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(listing);
              }}
              className={`inline-flex items-center gap-1 font-medium cursor-pointer transition-colors ${
                isComparing ? 'text-[#141414] font-semibold' : 'text-[#5B6057] hover:text-[#141414]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isComparing ? 'A comparar' : 'Comparar'}</span>
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(listing.id);
              }}
              className={`inline-flex items-center gap-1 font-medium cursor-pointer transition-colors ${
                listing.is_favorite ? 'text-[#B62682] font-semibold' : 'text-[#5B6057] hover:text-[#B62682]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${listing.is_favorite ? 'fill-[#B62682]' : ''}`} />
              <span className="hidden md:inline">{listing.is_favorite ? 'Guardado' : 'Guardar'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
