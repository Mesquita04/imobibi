export const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.5',
};

export async function fetchHtml(url, timeoutMs = 14000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export function extractNextData(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

export function cleanText(str = '') {
  return String(str)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseTypology(raw = '', title = '') {
  const combined = `${raw} ${title}`.toUpperCase();
  const m = combined.match(/\bT(\d)\b/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 5) return 'T5+';
    return `T${n}`;
  }
  const wordMap = {
    ONE: 'T0',
    TWO: 'T1',
    THREE: 'T2',
    FOUR: 'T3',
    FIVE: 'T4',
    SIX: 'T5+',
    SEVEN: 'T5+',
    EIGHT: 'T5+',
    NINE: 'T5+',
    TEN: 'T5+',
  };
  const upper = String(raw || '').toUpperCase().trim();
  if (wordMap[upper]) return wordMap[upper];
  if (combined.includes('ESTÚDIO') || combined.includes('ESTUDIO') || combined.includes('STUDIO')) return 'T0';
  return '';
}

export function typologyToBedrooms(typology) {
  if (!typology) return null;
  if (typology === 'T5+') return 5;
  const m = typology.match(/^T(\d)$/);
  return m ? Number(m[1]) : null;
}

const FEATURE_PATTERNS = [
  ['Garagem', /\b(garagem|box|estacionamento|parqueamento|lugar de garagem)\b/i],
  ['Varanda', /\b(varanda|varandas|balc[aã]o)\b/i],
  ['Terraço', /\b(terra[çc]o|rooftop)\b/i],
  ['Elevador', /\b(elevador|elevadores)\b/i],
  ['Piscina', /\b(piscina)\b/i],
  ['Vista Mar', /\b(vista\s*(de\s*)?mar|frente\s*mar|vista\s*oceano)\b/i],
  ['Jardim', /\b(jardim|quintal|logradouro)\b/i],
  ['Ar Condicionado', /\b(ar\s*condicionado|a\/c|climatiza[çc][aã]o)\b/i],
  ['Arrecadação', /\b(arrecada[çc][aã]o|arrumos)\b/i],
  ['Cozinha Equipada', /\b(cozinha\s*(totalmente\s*|semi[\s-]*)?equipada)\b/i],
  ['Mobilado', /\b(mobilado|mobilada)\b/i],
  ['Renovado', /\b(renovado|remodelado|remodelada|renovada)\b/i],
  ['Novo', /\b(novo|a estrear|em constru[çc][aã]o)\b/i],
  ['Último Piso', /\b([uú]ltimo\s*(piso|andar)|penthouse)\b/i],
];

export function extractFeatures(text = '', extraTags = []) {
  const found = new Set();
  for (const tag of extraTags) {
    if (tag) found.add(tag);
  }
  const haystack = String(text || '');
  for (const [label, regex] of FEATURE_PATTERNS) {
    if (regex.test(haystack)) found.add(label);
  }
  return [...found];
}

export function detectCondition(text = '', explicit = '') {
  if (explicit) return explicit;
  const t = String(text || '').toLowerCase();
  if (/\b(a estrear|construção nova|empreendimento novo)\b/.test(t)) return 'Novo';
  if (/\b(renovado|remodelado|totalmente remodelad|recém-renovad)\b/.test(t)) return 'Renovado';
  if (/\b(para recuperar|para obras|ruína|necessita obras|para remodelar)\b/.test(t)) return 'Para recuperar';
  return '';
}

export function parseNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (!val) return null;
  const cleaned = String(val).replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function makeFingerprint({ district, concelho, transaction_type, property_type, price, area_m2, typology }) {
  const pBucket = price ? Math.round(price / 5000) * 5000 : 0;
  const aBucket = area_m2 ? Math.round(area_m2 / 5) * 5 : 0;
  return `${(district || '').toLowerCase()}|${(concelho || '').toLowerCase()}|${transaction_type}|${property_type}|${typology || ''}|${pBucket}|${aBucket}`;
}

