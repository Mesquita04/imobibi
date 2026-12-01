import { normalizeLocation } from '../portugalGeo.js';
import {
  cleanText,
  detectCondition,
  extractFeatures,
  extractNextData,
  fetchHtml,
  makeFingerprint,
  parseNumber,
  parseTypology,
  typologyToBedrooms,
} from './utils.js';

export async function scrapeCustoJusto({
  propertyType = 'apartment',
  locationSlug = 'portugal',
  concelhoSlug = '',
  page = 1,
} = {}) {
  const catSlug =
    propertyType === 'house'
      ? 'moradias'
      : propertyType === 'land'
      ? 'terrenos'
      : 'apartamentos';

  const locPath = concelhoSlug ? `${locationSlug}/${concelhoSlug}` : locationSlug;
  const url = `https://www.custojusto.pt/${locPath}/imobiliario/${catSlug}${page > 1 ? `?o=${page}` : ''}`;
  const html = await fetchHtml(url);
  const nextData = extractNextData(html);
  const items = nextData?.props?.pageProps?.listItems || [];

  const results = [];
  for (const item of items) {
    if (!item || !item.listID) continue;
    const price = Number(item.price) || 0;
    if (!price || price < 100) continue;

    const title = cleanText(item.title || 'Imóvel');
    const body = cleanText(item.body || '');
    const lowerText = `${title} ${body}`.toLowerCase();

    // CustoJusto mixes sell and rent in the same category; item.type or price tells them apart
    let txType = item.type === 'rent' ? 'rent' : 'buy';
    if (txType === 'buy' && price < 15000 && propertyType !== 'land') {
      if (price >= 250 && price <= 7500 && /\b(arrend|alug|renda|mês|mensal)\b/.test(lowerText)) {
        txType = 'rent';
      } else {
        continue;
      }
    }
    if (txType === 'rent' && price > 20000) continue;

    const loc = normalizeLocation({
      district: item.locationNames?.district || '',
      concelho: item.locationNames?.county || '',
      freguesia: item.locationNames?.parish || '',
    });

    const area = parseNumber(item.params?.size);
    const typology = propertyType === 'land' ? '' : parseTypology(item.params?.rooms || '', title);
    const features = extractFeatures(`${title} ${body}`);
    const condition = detectCondition(`${title} ${body}`);

    const images = [];
    if (item.imageFullURL) images.push(item.imageFullURL);

    const sourceUrl = item.url?.startsWith('http')
      ? item.url
      : `https://www.custojusto.pt${item.url || ''}`;

    const listing = {
      source: 'custojusto',
      source_label: 'CustoJusto',
      external_id: String(item.listID),
      source_url: sourceUrl,
      title,
      description: body || `${title} em ${loc.concelho}, ${loc.district}.`,
      transaction_type: txType,
      property_type: propertyType,
      price,
      area_m2: area,
      typology,
      bedrooms: typologyToBedrooms(typology),
      bathrooms: null,
      floor: '',
      energy_rating: '',
      condition,
      territory: loc.territory,
      district: loc.district,
      concelho: loc.concelho,
      freguesia: loc.freguesia,
      address_hint: [loc.freguesia, loc.concelho, loc.district].filter(Boolean).join(', '),
      lat: null,
      lon: null,
      images,
      features,
      is_private: !item.companyAd,
      negotiable: /\bnegoci[aá]vel\b/i.test(lowerText),
      seller_name: item.name || (item.companyAd ? 'Profissional' : 'Particular'),
      published_at: item.listTime || new Date().toISOString(),
    };
    listing.fingerprint = makeFingerprint(listing);
    results.push(listing);
  }

  return results;
}

