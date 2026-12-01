import type { DealRating } from '../types';

export function formatEuro(value: number | null | undefined, isRent = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Sob consulta';
  const formatted = new Intl.NumberFormat('pt-PT', {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
  return isRent ? `${formatted} €/mês` : `${formatted} €`;
}

export function formatSqmPrice(value: number | null | undefined, isRent = false): string {
  if (!value || !Number.isFinite(value)) return '—';
  const formatted = new Intl.NumberFormat('pt-PT', {
    maximumFractionDigits: isRent ? 1 : 0,
  }).format(value);
  return isRent ? `${formatted} €/m²/mês` : `${formatted} €/m²`;
}

export function formatArea(value: number | null | undefined): string {
  if (!value || !Number.isFinite(value)) return '—';
  return `${Math.round(value).toLocaleString('pt-PT')} m²`;
}

export function formatPropertyType(type: string): string {
  switch (type) {
    case 'apartment':
      return 'Apartamento';
    case 'house':
      return 'Moradia';
    case 'land':
      return 'Terreno';
    case 'commercial':
      return 'Comercial';
    default:
      return 'Imóvel';
  }
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return 'Recente';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recente';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return mins <= 1 ? 'agora' : `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return days === 1 ? 'ontem' : `há ${days} dias`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'há 1 mês' : `há ${months} meses`;
}

export function getDealTheme(rating: DealRating) {
  switch (rating) {
    case 'excellent':
      return {
        pill: 'bg-[#E6F6EC] text-[#116B3E] border-[#B6E4C9]',
        dot: 'bg-[#15803D]',
        solidBg: 'bg-[#15803D] text-white',
        accentText: 'text-[#116B3E]',
        barIndex: 0,
        softSurface: 'bg-[#F3FBF6] border-[#CBEBD7]',
      };
    case 'good':
      return {
        pill: 'bg-[#EAF7F4] text-[#11665B] border-[#B7E3DC]',
        dot: 'bg-[#0F766E]',
        solidBg: 'bg-[#0F766E] text-white',
        accentText: 'text-[#11665B]',
        barIndex: 1,
        softSurface: 'bg-[#F2FAF8] border-[#C6E8E2]',
      };
    case 'fair':
      return {
        pill: 'bg-[#EFF5FC] text-[#1D4ED8] border-[#C6DCF7]',
        dot: 'bg-[#2563EB]',
        solidBg: 'bg-[#2563EB] text-white',
        accentText: 'text-[#1D4ED8]',
        barIndex: 2,
        softSurface: 'bg-[#F5F9FF] border-[#D0E2FA]',
      };
    case 'above':
      return {
        pill: 'bg-[#FEF6E7] text-[#A16207] border-[#F6DCA8]',
        dot: 'bg-[#D97706]',
        solidBg: 'bg-[#D97706] text-white',
        accentText: 'text-[#A16207]',
        barIndex: 3,
        softSurface: 'bg-[#FFFBF2] border-[#F6E2B8]',
      };
    case 'high':
    default:
      return {
        pill: 'bg-[#FDF0F0] text-[#B91C1C] border-[#F5C5C5]',
        dot: 'bg-[#DC2626]',
        solidBg: 'bg-[#DC2626] text-white',
        accentText: 'text-[#B91C1C]',
        barIndex: 4,
        softSurface: 'bg-[#FFF6F6] border-[#F5CECE]',
      };
  }
}

export function getSourceBadgeClass(source: string): string {
  switch (source) {
    case 'imovirtual':
      return 'bg-[#F1F2F9] text-[#353C7A] border-[#D8DBF0]';
    case 'olx':
      return 'bg-[#EDF6F7] text-[#0E5A63] border-[#C3E1E5]';
    case 'custojusto':
      return 'bg-[#FDF3EB] text-[#9A420C] border-[#F3D5BD]';
    default:
      return 'bg-[#F3F4F2] text-[#40453E] border-[#DCE0D8]';
  }
}
