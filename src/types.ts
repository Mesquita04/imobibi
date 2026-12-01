export type DealRating = 'excellent' | 'good' | 'fair' | 'above' | 'high';

export interface ScoreFactor {
  key: string;
  label: string;
  points: number;
  detail: string;
}

export interface Listing {
  id: number;
  source: string;
  source_label: string;
  external_id: string;
  source_url: string;
  title: string;
  description: string;
  transaction_type: 'buy' | 'rent';
  property_type: 'apartment' | 'house' | 'land' | 'commercial';
  price: number;
  area_m2: number | null;
  price_per_m2: number | null;
  reference_price_m2: number | null;
  benchmark_level: string | null;
  benchmark_label: string | null;
  price_vs_region_pct: number | null;
  estimated_market_price: number | null;
  estimated_savings: number | null;
  deal_score: number;
  deal_rating: DealRating;
  deal_label: string;
  score_breakdown: ScoreFactor[];
  typology: string;
  bedrooms: number | null;
  bathrooms: number | null;
  floor: string;
  energy_rating: string;
  condition: string;
  territory: 'Continente' | 'Madeira' | 'Açores' | string;
  district: string;
  concelho: string;
  freguesia: string;
  address_hint: string;
  lat: number | null;
  lon: number | null;
  images: string[];
  features: string[];
  is_private: boolean;
  negotiable: boolean;
  seller_name: string;
  published_at: string;
  scraped_at: string;
  is_favorite: boolean;
}

export interface CrossListedRef {
  id: number;
  source: string;
  source_label: string;
  source_url: string;
  price: number;
  deal_score: number;
}

export interface ListingDetail extends Listing {
  similar: Listing[];
  cross_listed: CrossListedRef[];
}

export interface ZoneSummary {
  avgSqm: number | null;
  validCount: number;
  totalArea: number;
  totalPrice: number;
}

export interface DistrictMeta {
  name: string;
  territory: 'Continente' | 'Madeira' | 'Açores';
  buySqm: number | null;
  rentSqm: number | null;
  count: number;
  avgScore: number | null;
  concelhos: { name: string; count: number; buySqm: number | null; rentSqm: number | null }[];
}

export interface HubStats {
  total: number;
  good_deals: number;
  excellent_deals: number;
  continente: number;
  madeira: number;
  acores: number;
  avg_score: number | null;
  favoritesCount: number;
  bySource: { source: string; source_label: string; count: number }[];
}

export interface SyncStatus {
  running: boolean;
  mode: string | null;
  targetLabel: string | null;
  completedTasks: number;
  totalTasks: number;
  fetchedCount: number;
  savedCount: number;
  lastSyncAt: string | null;
  sourceStats: Record<string, { fetched: number; errors: number }>;
  errors: string[];
}

export interface FiltersState {
  q: string;
  territory: string;
  district: string;
  concelho: string;
  transaction: string;
  propertyType: string;
  typologies: string[];
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  dealRating: string;
  source: string;
  sellerType: string;
  features: string[];
  sort: string;
  onlyFavorites: boolean;
  page: number;
}

