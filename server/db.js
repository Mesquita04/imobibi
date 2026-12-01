import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_CONCELHOS_BY_DISTRICT, DISTRICTS, stripAccents } from './portugalGeo.js';
import { scoreListing } from './scoring.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'imobibi.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    source_label TEXT NOT NULL,
    external_id TEXT NOT NULL,
    source_url TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    transaction_type TEXT NOT NULL,
    property_type TEXT NOT NULL,
    price REAL NOT NULL,
    area_m2 REAL,
    price_per_m2 REAL,
    reference_price_m2 REAL,
    benchmark_level TEXT,
    benchmark_label TEXT,
    price_vs_region_pct REAL,
    estimated_market_price REAL,
    estimated_savings REAL,
    deal_score INTEGER NOT NULL DEFAULT 50,
    deal_rating TEXT NOT NULL DEFAULT 'fair',
    deal_label TEXT NOT NULL DEFAULT 'Preço Justo',
    score_breakdown TEXT,
    typology TEXT,
    bedrooms INTEGER,
    bathrooms INTEGER,
    floor TEXT,
    energy_rating TEXT,
    condition TEXT,
    territory TEXT NOT NULL DEFAULT 'Continente',
    district TEXT NOT NULL,
    concelho TEXT NOT NULL,
    freguesia TEXT,
    address_hint TEXT,
    search_text TEXT,
    lat REAL,
    lon REAL,
    images TEXT,
    features TEXT,
    is_private INTEGER DEFAULT 0,
    negotiable INTEGER DEFAULT 0,
    seller_name TEXT,
    fingerprint TEXT,
    published_at TEXT,
    scraped_at TEXT NOT NULL,
    UNIQUE(source, external_id)
  );

  CREATE INDEX IF NOT EXISTS idx_listings_deal_score ON listings(deal_score DESC);
  CREATE INDEX IF NOT EXISTS idx_listings_district ON listings(district);
  CREATE INDEX IF NOT EXISTS idx_listings_concelho ON listings(concelho);
  CREATE INDEX IF NOT EXISTS idx_listings_tx_type ON listings(transaction_type, property_type);
  CREATE INDEX IF NOT EXISTS idx_listings_price ON listings(price);

  CREATE TABLE IF NOT EXISTS favorites (
    listing_id INTEGER PRIMARY KEY,
    created_at TEXT NOT NULL
  );
`);

function safeJson(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function parseRow(row) {
  if (!row) return null;
  return {
    ...row,
    images: safeJson(row.images, []),
    features: safeJson(row.features, []),
    score_breakdown: safeJson(row.score_breakdown, []),
    is_private: Boolean(row.is_private),
    negotiable: Boolean(row.negotiable),
  };
}

/**
 * Pure data-driven €/m² calculation:
 *   avgSqm = SUM(price) / SUM(area_m2)
 * computed across all valid loaded listings for every zone hierarchy
 * (Freguesia, Concelho, Distrito, Nacional) split by transaction & property type.
 */
function isValidForZoneAverage(row) {
  const price = Number(row.price);
  const area = Number(row.area_m2);
  if (!price || !area || area < 12) return false;
  const sqm = price / area;
  if (row.transaction_type === 'rent') {
    return sqm >= 1 && sqm <= 150;
  }
  if (row.property_type === 'land') {
    return sqm >= 2 && sqm <= 10000;
  }
  return sqm >= 80 && sqm <= 15000;
}

export function computeLiveZoneAverages() {
  const rows = db
    .prepare(
      `SELECT district, concelho, freguesia, transaction_type, property_type, price, area_m2
       FROM listings
       WHERE price > 0 AND area_m2 IS NOT NULL AND area_m2 >= 12`
    )
    .all();

  const acc = new Map();
  const addTo = (key, price, area) => {
    let entry = acc.get(key);
    if (!entry) {
      entry = { totalPrice: 0, totalArea: 0, count: 0 };
      acc.set(key, entry);
    }
    entry.totalPrice += price;
    entry.totalArea += area;
    entry.count += 1;
  };

  for (const r of rows) {
    if (!isValidForZoneAverage(r)) continue;
    const price = Number(r.price);
    const area = Number(r.area_m2);
    const d = stripAccents(r.district || '');
    const c = stripAccents(r.concelho || '');
    const f = stripAccents(r.freguesia || '');
    const tx = r.transaction_type || 'buy';
    const pt = r.property_type || 'apartment';
    const isRes = pt === 'apartment' || pt === 'house';

    if (f && f !== c) {
      addTo(`f|${d}|${c}|${f}|${tx}|${pt}`, price, area);
    }
    if (c) {
      addTo(`c|${d}|${c}|${tx}|${pt}`, price, area);
      if (isRes) addTo(`cr|${d}|${c}|${tx}`, price, area);
    }
    if (d) {
      addTo(`d|${d}|${tx}|${pt}`, price, area);
      if (isRes) addTo(`dr|${d}|${tx}`, price, area);
    }
    addTo(`n|${tx}|${pt}`, price, area);
  }

  const averages = new Map();
  for (const [key, v] of acc.entries()) {
    averages.set(key, {
      count: v.count,
      totalPrice: v.totalPrice,
      totalArea: v.totalArea,
      avgSqm: v.totalArea > 0 ? v.totalPrice / v.totalArea : 0,
    });
  }
  return averages;
}

const upsertStmt = db.prepare(`
  INSERT INTO listings (
    source, source_label, external_id, source_url, title, description,
    transaction_type, property_type, price, area_m2,
    price_per_m2, reference_price_m2, benchmark_level, benchmark_label,
    price_vs_region_pct, estimated_market_price, estimated_savings,
    deal_score, deal_rating, deal_label, score_breakdown,
    typology, bedrooms, bathrooms, floor, energy_rating, condition,
    territory, district, concelho, freguesia, address_hint, search_text,
    lat, lon, images, features, is_private, negotiable, seller_name,
    fingerprint, published_at, scraped_at
  ) VALUES (
    ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?, ?,
    ?, ?, ?
  )
  ON CONFLICT(source, external_id) DO UPDATE SET
    title = excluded.title,
    description = COALESCE(NULLIF(excluded.description, ''), listings.description),
    price = excluded.price,
    area_m2 = COALESCE(excluded.area_m2, listings.area_m2),
    price_per_m2 = excluded.price_per_m2,
    reference_price_m2 = excluded.reference_price_m2,
    benchmark_level = excluded.benchmark_level,
    benchmark_label = excluded.benchmark_label,
    price_vs_region_pct = excluded.price_vs_region_pct,
    estimated_market_price = excluded.estimated_market_price,
    estimated_savings = excluded.estimated_savings,
    deal_score = excluded.deal_score,
    deal_rating = excluded.deal_rating,
    deal_label = excluded.deal_label,
    score_breakdown = excluded.score_breakdown,
    images = CASE WHEN length(excluded.images) > 4 THEN excluded.images ELSE listings.images END,
    features = excluded.features,
    scraped_at = excluded.scraped_at
`);

export function upsertListingsBatch(items) {
  const zoneAverages = computeLiveZoneAverages();
  const now = new Date().toISOString();
  let count = 0;

  db.exec('BEGIN');
  try {
    for (const item of items) {
      const scored = scoreListing(item, zoneAverages);
      const searchText = stripAccents(
        [
          item.title,
          item.district,
          item.concelho,
          item.freguesia,
          item.address_hint,
          item.typology,
          item.territory,
          ...(item.features || []),
        ].join(' ')
      );

      upsertStmt.run(
        item.source,
        item.source_label,
        item.external_id,
        item.source_url,
        item.title,
        item.description || '',
        item.transaction_type,
        item.property_type,
        item.price,
        item.area_m2 || null,
        scored.price_per_m2,
        scored.reference_price_m2,
        scored.benchmark_level,
        scored.benchmark_label,
        scored.price_vs_region_pct,
        scored.estimated_market_price,
        scored.estimated_savings,
        scored.deal_score,
        scored.deal_rating,
        scored.deal_label,
        JSON.stringify(scored.score_breakdown),
        item.typology || '',
        item.bedrooms ?? null,
        item.bathrooms ?? null,
        item.floor || '',
        item.energy_rating || '',
        item.condition || '',
        item.territory || 'Continente',
        item.district || 'Portugal',
        item.concelho || '',
        item.freguesia || '',
        item.address_hint || '',
        searchText,
        item.lat ?? null,
        item.lon ?? null,
        JSON.stringify(item.images || []),
        JSON.stringify(item.features || []),
        item.is_private ? 1 : 0,
        item.negotiable ? 1 : 0,
        item.seller_name || '',
        item.fingerprint || '',
        item.published_at || now,
        now
      );
      count += 1;
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // Immediately re-score with the newly added listings included in ∑price / ∑m²!
  rescoreAllListings();
  return count;
}

const updateScoreStmt = db.prepare(`
  UPDATE listings SET
    price_per_m2 = ?,
    reference_price_m2 = ?,
    benchmark_level = ?,
    benchmark_label = ?,
    price_vs_region_pct = ?,
    estimated_market_price = ?,
    estimated_savings = ?,
    deal_score = ?,
    deal_rating = ?,
    deal_label = ?,
    score_breakdown = ?
  WHERE id = ?
`);

export function rescoreAllListings() {
  const zoneAverages = computeLiveZoneAverages();
  const rows = db.prepare('SELECT * FROM listings').all();
  db.exec('BEGIN');
  try {
    for (const row of rows) {
      const parsed = parseRow(row);
      const s = scoreListing(parsed, zoneAverages);
      updateScoreStmt.run(
        s.price_per_m2,
        s.reference_price_m2,
        s.benchmark_level,
        s.benchmark_label,
        s.price_vs_region_pct,
        s.estimated_market_price,
        s.estimated_savings,
        s.deal_score,
        s.deal_rating,
        s.deal_label,
        JSON.stringify(s.score_breakdown),
        row.id
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function clearAllListings() {
  db.exec('DELETE FROM listings; DELETE FROM favorites;');
}

export function queryListings(params = {}) {
  const where = [];
  const binds = [];

  if (params.q) {
    const tokens = stripAccents(params.q).split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      where.push('search_text LIKE ?');
      binds.push(`%${token}%`);
    }
  }
  if (params.territory && params.territory !== 'all') {
    where.push('territory = ?');
    binds.push(params.territory);
  }
  if (params.district && params.district !== 'all') {
    where.push('district = ?');
    binds.push(params.district);
  }
  if (params.concelho && params.concelho !== 'all') {
    const cleanConc = String(params.concelho).replace(/\s*\(Açores\)$/i, '').trim();
    where.push('LOWER(concelho) = LOWER(?)');
    binds.push(cleanConc);
  }
  if (params.transaction && params.transaction !== 'all') {
    where.push('transaction_type = ?');
    binds.push(params.transaction);
  }
  if (params.propertyType && params.propertyType !== 'all') {
    where.push('property_type = ?');
    binds.push(params.propertyType);
  }
  if (params.typologies) {
    const list = String(params.typologies).split(',').filter(Boolean);
    if (list.length > 0) {
      where.push(`typology IN (${list.map(() => '?').join(',')})`);
      binds.push(...list);
    }
  }
  if (params.minPrice) {
    where.push('price >= ?');
    binds.push(Number(params.minPrice));
  }
  if (params.maxPrice) {
    where.push('price <= ?');
    binds.push(Number(params.maxPrice));
  }
  if (params.minArea) {
    where.push('area_m2 >= ?');
    binds.push(Number(params.minArea));
  }
  if (params.maxArea) {
    where.push('area_m2 <= ?');
    binds.push(Number(params.maxArea));
  }
  if (params.minScore) {
    where.push('deal_score >= ?');
    binds.push(Number(params.minScore));
  }
  if (params.dealRating && params.dealRating !== 'all') {
    const ratings = String(params.dealRating).split(',').filter(Boolean);
    if (ratings.length > 0) {
      where.push(`deal_rating IN (${ratings.map(() => '?').join(',')})`);
      binds.push(...ratings);
    }
  }
  if (params.source && params.source !== 'all') {
    where.push('source = ?');
    binds.push(params.source);
  }
  if (params.sellerType === 'private') {
    where.push('is_private = 1');
  } else if (params.sellerType === 'agency') {
    where.push('is_private = 0');
  }
  if (params.feature) {
    const feats = String(params.feature).split(',').filter(Boolean);
    for (const f of feats) {
      where.push('features LIKE ?');
      binds.push(`%${f}%`);
    }
  }
  if (params.onlyFavorites === 'true') {
    where.push('id IN (SELECT listing_id FROM favorites)');
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const sortMap = {
    score_desc: 'deal_score DESC, price_vs_region_pct ASC, price ASC',
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    sqm_asc: 'CASE WHEN price_per_m2 IS NULL THEN 1 ELSE 0 END, price_per_m2 ASC',
    area_desc: 'CASE WHEN area_m2 IS NULL THEN 1 ELSE 0 END, area_m2 DESC',
    newest: 'published_at DESC, id DESC',
    savings_desc: 'CASE WHEN estimated_savings IS NULL THEN 1 ELSE 0 END, estimated_savings DESC',
  };
  const orderSql = sortMap[params.sort] || sortMap.score_desc;

  const limit = Math.min(60, Math.max(1, Number(params.limit) || 24));
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * limit;

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM listings ${whereSql}`).get(...binds);

  // Also calculate live ∑price / ∑m² for the exact current filtered result set!
  const avgRow = db
    .prepare(
      `SELECT
        SUM(price) as sum_price,
        SUM(area_m2) as sum_area,
        COUNT(*) as valid_count
       FROM listings
       ${whereSql ? `${whereSql} AND` : 'WHERE'}
         price > 0 AND area_m2 IS NOT NULL AND area_m2 >= 12
         AND (
           (transaction_type = 'rent' AND (price / area_m2) BETWEEN 1 AND 150) OR
           (transaction_type = 'buy' AND property_type = 'land' AND (price / area_m2) BETWEEN 2 AND 10000) OR
           (transaction_type = 'buy' AND property_type != 'land' AND (price / area_m2) BETWEEN 80 AND 15000)
         )`
    )
    .get(...binds);

  const liveAvgSqm =
    avgRow && avgRow.sum_area > 0 && avgRow.valid_count > 0
      ? Math.round((avgRow.sum_price / avgRow.sum_area) * 10) / 10
      : null;

  const rows = db
    .prepare(
      `SELECT l.*, CASE WHEN f.listing_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
       FROM listings l
       LEFT JOIN favorites f ON f.listing_id = l.id
       ${whereSql}
       ORDER BY ${orderSql}
       LIMIT ? OFFSET ?`
    )
    .all(...binds, limit, offset);

  return {
    total: totalRow.total,
    page,
    limit,
    totalPages: Math.ceil(totalRow.total / limit),
    zoneSummary: {
      avgSqm: liveAvgSqm,
      validCount: avgRow?.valid_count || 0,
      totalArea: avgRow?.sum_area ? Math.round(avgRow.sum_area) : 0,
      totalPrice: avgRow?.sum_price ? Math.round(avgRow.sum_price) : 0,
    },
    items: rows.map((r) => ({ ...parseRow(r), is_favorite: Boolean(r.is_favorite) })),
  };
}

export function getListingById(id) {
  const row = db
    .prepare(
      `SELECT l.*, CASE WHEN f.listing_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
       FROM listings l
       LEFT JOIN favorites f ON f.listing_id = l.id
       WHERE l.id = ?`
    )
    .get(Number(id));
  if (!row) return null;

  const listing = { ...parseRow(row), is_favorite: Boolean(row.is_favorite) };

  const similarRows = db
    .prepare(
      `SELECT l.*, CASE WHEN f.listing_id IS NOT NULL THEN 1 ELSE 0 END as is_favorite
       FROM listings l
       LEFT JOIN favorites f ON f.listing_id = l.id
       WHERE l.id != ? AND l.transaction_type = ? AND l.district = ?
       ORDER BY (CASE WHEN l.concelho = ? THEN 0 ELSE 1 END), l.deal_score DESC
       LIMIT 4`
    )
    .all(listing.id, listing.transaction_type, listing.district, listing.concelho);

  const crossListed = listing.fingerprint
    ? db
        .prepare(
          `SELECT id, source, source_label, source_url, price, deal_score
           FROM listings
           WHERE fingerprint = ? AND id != ? AND source != ?
           LIMIT 3`
        )
        .all(listing.fingerprint, listing.id, listing.source)
    : [];

  return {
    ...listing,
    similar: similarRows.map((r) => ({ ...parseRow(r), is_favorite: Boolean(r.is_favorite) })),
    cross_listed: crossListed,
  };
}

export function getLocationsMeta() {
  const zoneAverages = computeLiveZoneAverages();

  const countsByDistrict = db
    .prepare(`SELECT district, COUNT(*) as count, ROUND(AVG(deal_score)) as avg_score FROM listings GROUP BY district`)
    .all();
  const countMap = new Map(countsByDistrict.map((r) => [r.district, r]));

  const concelhosRows = db
    .prepare(
      `SELECT district, concelho, COUNT(*) as count
       FROM listings
       WHERE concelho != ''
       GROUP BY district, concelho`
    )
    .all();

  const concelhoCountMap = new Map();
  for (const r of concelhosRows) {
    const key = `${stripAccents(r.district)}|${stripAccents(r.concelho)}`;
    concelhoCountMap.set(key, (concelhoCountMap.get(key) || 0) + r.count);
  }

  return {
    districts: DISTRICTS.map((d) => {
      const dNorm = stripAccents(d.name);
      const dBuy = zoneAverages.get(`dr|${dNorm}|buy`);
      const dRent = zoneAverages.get(`dr|${dNorm}|rent`);

      const officialList = ALL_CONCELHOS_BY_DISTRICT[d.name] || [];
      const concelhos = officialList
        .map((cName) => {
          const clean = cName.replace(/\s*\(Açores\)$/i, '');
          const cNorm = stripAccents(clean);
          const count = concelhoCountMap.get(`${dNorm}|${cNorm}`) || 0;
          const cBuy = zoneAverages.get(`cr|${dNorm}|${cNorm}|buy`);
          const cRent = zoneAverages.get(`cr|${dNorm}|${cNorm}|rent`);
          return {
            name: cName,
            count,
            buySqm: cBuy && cBuy.count >= 2 ? Math.round(cBuy.avgSqm) : null,
            rentSqm: cRent && cRent.count >= 2 ? Math.round(cRent.avgSqm * 10) / 10 : null,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-PT'));

      return {
        name: d.name,
        territory: d.territory,
        buySqm: dBuy && dBuy.count >= 2 ? Math.round(dBuy.avgSqm) : null,
        rentSqm: dRent && dRent.count >= 2 ? Math.round(dRent.avgSqm * 10) / 10 : null,
        count: countMap.get(d.name)?.count || 0,
        avgScore: countMap.get(d.name)?.avg_score || null,
        concelhos,
      };
    }),
  };
}

export function getHubStats() {
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN deal_rating IN ('excellent', 'good') THEN 1 ELSE 0 END) as good_deals,
        SUM(CASE WHEN deal_rating = 'excellent' THEN 1 ELSE 0 END) as excellent_deals,
        SUM(CASE WHEN territory = 'Continente' THEN 1 ELSE 0 END) as continente,
        SUM(CASE WHEN territory = 'Madeira' THEN 1 ELSE 0 END) as madeira,
        SUM(CASE WHEN territory = 'Açores' THEN 1 ELSE 0 END) as acores,
        ROUND(AVG(deal_score)) as avg_score
       FROM listings`
    )
    .get();

  const bySource = db
    .prepare(`SELECT source, source_label, COUNT(*) as count FROM listings GROUP BY source, source_label ORDER BY count DESC`)
    .all();

  const favCount = db.prepare(`SELECT COUNT(*) as count FROM favorites`).get().count;

  return { ...totals, bySource, favoritesCount: favCount };
}

export function toggleFavorite(listingId) {
  const id = Number(listingId);
  const exists = db.prepare('SELECT 1 FROM favorites WHERE listing_id = ?').get(id);
  if (exists) {
    db.prepare('DELETE FROM favorites WHERE listing_id = ?').run(id);
    return false;
  } else {
    db.prepare('INSERT INTO favorites (listing_id, created_at) VALUES (?, ?)').run(id, new Date().toISOString());
    return true;
  }
}

export function getTotalListingsCount() {
  return db.prepare('SELECT COUNT(*) as c FROM listings').get().c;
}
