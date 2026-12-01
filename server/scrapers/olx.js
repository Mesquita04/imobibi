import { normalizeLocation } from '../portugalGeo.js';
import {
  cleanText,
  detectCondition,
  extractFeatures,
  fetchHtml,
  makeFingerprint,
  parseNumber,
  parseTypology,
  typologyToBedrooms,
} from './utils.js';

function getParam(params, key) {
  return params?.find((p) => p.key === key)?.value || '';
}

export async function scrapeOlx({
  transaction = 'buy',
  locationSlug = '',
  querySlug = '',
  page = 1,
} = {}) {
  const catPath =
    transaction === 'rent'
      ? 'imoveis/apartamento-casa-a-venda/apartamentos-arrenda'
      : 'imoveis/apartamento-casa-a-venda/apartamentos-venda';

  const locPart = querySlug ? `q-${querySlug}/` : locationSlug ? `${locationSlug}/` : '';
  const url = `https://www.olx.pt/${catPath}/${locPart}${page > 1 ? `?page=${page}` : ''}`;

  const html = await fetchHtml(url);
  const pm = html.match(/window\.__PRERENDERED_STATE__\s*=\s*"([\s\S]*?)";/);
  if (!pm) return [];

  let state;
  try {
    state = JSON.parse(JSON.parse('"' + pm[1] + '"'));
  } catch {
    return [];
  }

  const ads = state?.listing?.listing?.ads || [];
  const results = [];

  for (const ad of ads) {
    if (!ad || !ad.url) continue;
    const price = Number(ad.price?.regularPrice?.value) || 0;
    if (!price || price < 100) continue;

    // Filter out misclassified rent/buy prices on OLX
    const title = cleanText(ad.title || 'Imóvel');
    const description = cleanText(ad.description || '');
    const lowerText = `${title} ${description}`.toLowerCase();

    let txType = transaction;
    if (txType === 'buy' && price < 15000) {
      // Likely a rental or room posted in buy category
      if (price >= 250 && price <= 6500 && /\b(arrend|alug|mensal|mês|renda)\b/.test(lowerText)) {
        txType = 'rent';
      } else {
        continue;
      }
    }
    if (txType === 'rent' && price > 20000) continue;

    const params = ad.params || [];
    const tipologiaRaw = getParam(params, 'tipologia');
    const areaUtil = parseNumber(getParam(params, 'area_util'));
    const areaBruta = parseNumber(getParam(params, 'area_bruta'));
    const area = areaUtil || areaBruta || null;
    const bathrooms = parseNumber(getParam(params, 'casas_de_banho'));
    const energy = getParam(params, 'certificado_energetico').toUpperCase();
    const condRaw = getParam(params, 'condicao');
    const mobilado = getParam(params, 'mobilado');

    let propType = 'apartment';
    if (/\b(moradia|vivenda|quinta|casa independente|casa de campo|chalet)\b/.test(lowerText)) {
      propType = 'house';
    } else if (/\b(terreno|lote para constru|lote urbano)\b/.test(lowerText) && !tipologiaRaw) {
      propType = 'land';
    }

    const loc = normalizeLocation({
      district: ad.location?.regionName || '',
      concelho: ad.location?.cityName || '',
      freguesia: ad.location?.districtName || '',
    });

    const typology = propType === 'land' ? '' : parseTypology(tipologiaRaw, title);
    const extraTags = [];
    if (mobilado && mobilado.toLowerCase() === 'sim') extraTags.push('Mobilado');
    const features = extractFeatures(`${title} ${description}`, extraTags);
    const condition = detectCondition(`${title} ${description}`, condRaw);

    const images = (ad.photos || [])
      .map((u) => String(u).replace(/;s=\d+x\d+/, ';s=1200x900'))
      .filter(Boolean)
      .slice(0, 12);

    const listing = {
      source: 'olx',
      source_label: 'OLX Imóveis',
      external_id: String(ad.id),
      source_url: ad.url,
      title,
      description: description || `${title} em ${loc.concelho}, ${loc.district}.`,
      transaction_type: txType,
      property_type: propType,
      price,
      area_m2: area,
      typology,
      bedrooms: typologyToBedrooms(typology),
      bathrooms: bathrooms ? Math.round(bathrooms) : null,
      floor: '',
      energy_rating: ['A+', 'A', 'B', 'B-', 'C', 'D', 'E', 'F'].includes(energy) ? energy : '',
      condition,
      territory: loc.territory,
      district: loc.district,
      concelho: loc.concelho,
      freguesia: loc.freguesia,
      address_hint: ad.location?.pathName || '',
      lat: ad.map?.lat || null,
      lon: ad.map?.lon || null,
      images,
      features,
      is_private: !ad.isBusiness,
      negotiable: Boolean(ad.price?.regularPrice?.negotiable),
      seller_name: ad.user?.name || (ad.isBusiness ? 'Profissional' : 'Particular'),
      published_at: ad.createdTime || ad.lastRefreshTime || new Date().toISOString(),
    };
    listing.fingerprint = makeFingerprint(listing);
    results.push(listing);
  }

  return results;
}

