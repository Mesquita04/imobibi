import { normalizeLocation } from '../portugalGeo.js';
import {
  cleanText,
  detectCondition,
  extractFeatures,
  extractNextData,
  fetchHtml,
  makeFingerprint,
  parseTypology,
  typologyToBedrooms,
} from './utils.js';

const TAG_MAP = {
  BALCONY: 'Varanda',
  GARAGE: 'Garagem',
  ELEVATOR: 'Elevador',
  TERRACE: 'Terraço',
  POOL: 'Piscina',
  GARDEN: 'Jardim',
  AIR_CONDITIONING: 'Ar Condicionado',
  TOP_FLOOR: 'Último Piso',
  FURNISHED: 'Mobilado',
  SEPARATE_KITCHEN: 'Cozinha Separada',
  BASEMENT: 'Arrecadação',
  SEA_VIEW: 'Vista Mar',
};

const FLOOR_MAP = {
  GROUND_FLOOR: 'R/C',
  FIRST: '1º Andar',
  SECOND: '2º Andar',
  THIRD: '3º Andar',
  FOURTH: '4º Andar',
  FIFTH: '5º Andar',
  SIXTH: '6º Andar',
  SEVENTH: '7º Andar',
  EIGHTH: '8º Andar',
  NINTH: '9º Andar',
  TENTH: '10º Andar',
  ABOVE_TENTH: '10º+ Andar',
  GARRET: 'Sótão',
  CELLAR: 'Cave',
};

function mapPropertyType(estate) {
  const e = String(estate || '').toUpperCase();
  if (e === 'HOUSE') return 'house';
  if (e === 'TERRAIN') return 'land';
  if (e === 'COMMERCIAL_PROPERTY' || e === 'GARAGE') return 'commercial';
  return 'apartment';
}

export async function scrapeImovirtual({
  transaction = 'buy',
  propertyType = 'apartment',
  locationSlug = 'todo-o-pais',
  page = 1,
} = {}) {
  const txSlug = transaction === 'rent' ? 'arrendar' : 'comprar';
  const typeSlug = propertyType === 'house' ? 'moradia' : propertyType === 'land' ? 'terreno' : 'apartamento';
  const url = `https://www.imovirtual.com/pt/resultados/${txSlug}/${typeSlug}/${locationSlug}${page > 1 ? `?page=${page}` : ''}`;

  const html = await fetchHtml(url);
  const nextData = extractNextData(html);
  const items = nextData?.props?.pageProps?.data?.searchAds?.items || [];

  const results = [];
  for (const item of items) {
    if (!item || item.hidePrice) continue;
    const price = Number(item.totalPrice?.value) || Number(item.rentPrice?.value) || 0;
    if (!price || price < 100) continue;

    // Extract structured location hierarchy from reverseGeocoding
    const locs = item.location?.reverseGeocoding?.locations || [];
    const rawDistrict = locs.find((l) => l.locationLevel === 'district')?.name || '';
    const rawConcelho = locs.find((l) => l.locationLevel === 'council')?.name || '';
    const rawFreguesia =
      locs.find((l) => l.locationLevel === 'parish')?.name ||
      locs.find((l) => l.locationLevel === 'neighborhood')?.name ||
      '';

    const loc = normalizeLocation({
      district: rawDistrict,
      concelho: rawConcelho,
      freguesia: rawFreguesia,
    });

    const title = cleanText(item.title || 'Imóvel');
    const propType = mapPropertyType(item.estate);
    const txType = item.transaction === 'RENT' ? 'rent' : transaction;

    // Sanity check price vs transaction type
    if (txType === 'buy' && price < 12000 && propType !== 'land') continue;
    if (txType === 'rent' && price > 25000) continue;

    const area = Number(item.areaInSquareMeters) || Number(item.terrainAreaInSquareMeters) || null;
    const typology = propType === 'land' ? '' : parseTypology(item.roomsNumber, title);
    const extraTags = (item.tags || []).map((t) => TAG_MAP[t.value]).filter(Boolean);
    const description = cleanText(item.shortDescription || '');
    const features = extractFeatures(`${title} ${description}`, extraTags);
    const condition = detectCondition(`${title} ${description}`);
    const images = (item.images || [])
      .map((img) => img.large || img.medium || img.url)
      .filter(Boolean)
      .slice(0, 12);

    const slug = item.slug || '';
    const sourceUrl = slug
      ? `https://www.imovirtual.com/pt/anuncio/${slug}`
      : `https://www.imovirtual.com/pt/resultados/${txSlug}/${typeSlug}/${locationSlug}`;

    const sellerName =
      item.agency?.name ||
      item.advertOwner?.name ||
      (item.isPrivateOwner ? 'Particular' : 'Agência Imobiliária');

    const listing = {
      source: 'imovirtual',
      source_label: 'Imovirtual',
      external_id: String(item.id),
      source_url: sourceUrl,
      title,
      description:
        description ||
        `${propType === 'house' ? 'Moradia' : propType === 'land' ? 'Terreno' : 'Apartamento'} ${typology ? `${typology} ` : ''}em ${loc.freguesia ? `${loc.freguesia}, ` : ''}${loc.concelho} (${loc.district})${area ? ` com ${area} m²` : ''}. Anúncio agregado diretamente do Imovirtual.`,
      transaction_type: txType,
      property_type: propType,
      price,
      area_m2: area,
      typology,
      bedrooms: typologyToBedrooms(typology),
      bathrooms: null,
      floor: FLOOR_MAP[item.floorNumber] || '',
      energy_rating: '',
      condition,
      territory: loc.territory,
      district: loc.district,
      concelho: loc.concelho,
      freguesia: loc.freguesia,
      address_hint: cleanText(item.location?.address?.street?.name || ''),
      lat: null,
      lon: null,
      images,
      features,
      is_private: Boolean(item.isPrivateOwner),
      negotiable: false,
      seller_name: sellerName,
      published_at: item.dateCreated || item.createdAtFirst || new Date().toISOString(),
    };
    listing.fingerprint = makeFingerprint(listing);
    results.push(listing);
  }

  return results;
}

