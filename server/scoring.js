import { stripAccents } from './portugalGeo.js';

/**
 * Imobibi Deal Scoring Engine — 100% Live Data-Driven.
 * Regional €/m² is NEVER hardcoded: it is always calculated dynamically as
 *   ∑price / ∑m²
 * across all valid fetched listings in the property's zone
 * (Freguesia → Concelho → Distrito → Nacional).
 */

const EXPECTED_AREA_BY_TYPOLOGY = {
  T0: 38,
  T1: 58,
  T2: 86,
  T3: 118,
  T4: 155,
  'T5+': 210,
};

const ENERGY_POINTS = {
  'A+': 6,
  'A': 5,
  'B': 3,
  'B-': 2,
  'C': 0,
  'D': -1,
  'E': -2,
  'F': -3,
};

const PREMIUM_FEATURES = new Set([
  'garagem',
  'estacionamento',
  'elevador',
  'varanda',
  'terraço',
  'piscina',
  'vista mar',
  'jardim',
  'ar condicionado',
  'arrecadação',
  'cozinha equipada',
  'renovado',
  'novo',
]);

export function classifyDealRating(score) {
  if (score >= 80) return { rating: 'excellent', label: 'Excelente Negócio' };
  if (score >= 65) return { rating: 'good', label: 'Bom Negócio' };
  if (score >= 48) return { rating: 'fair', label: 'Preço Justo' };
  if (score >= 32) return { rating: 'above', label: 'Acima do Mercado' };
  return { rating: 'high', label: 'Preço Elevado' };
}

/**
 * Resolve the live zone €/m² (∑price / ∑m²) from the computed zone map.
 * Hierarchy: Freguesia (≥5) -> Concelho same type (≥2) -> Concelho residential (≥2)
 *         -> Distrito same type (≥2) -> Distrito residential (≥2) -> Nacional same type (≥2).
 */
export function resolveLiveZoneAverage(listing, zoneAverages) {
  if (!zoneAverages) {
    return { referenceSqm: null, benchmarkLevel: 'sem dados', benchmarkLabel: listing.concelho || listing.district || 'zona' };
  }

  const d = stripAccents(listing.district || '');
  const c = stripAccents(listing.concelho || '');
  const f = stripAccents(listing.freguesia || '');
  const tx = listing.transaction_type || 'buy';
  const pt = listing.property_type || 'apartment';
  const isResidential = pt === 'apartment' || pt === 'house';

  const candidates = [];

  if (f && f !== c) {
    candidates.push({
      key: `f|${d}|${c}|${f}|${tx}|${pt}`,
      minCount: 5,
      label: listing.freguesia,
      levelPrefix: `Freguesia ${listing.freguesia}`,
    });
  }
  if (c) {
    candidates.push({
      key: `c|${d}|${c}|${tx}|${pt}`,
      minCount: 2,
      label: listing.concelho,
      levelPrefix: `Concelho ${listing.concelho}`,
    });
    if (isResidential) {
      candidates.push({
        key: `cr|${d}|${c}|${tx}`,
        minCount: 2,
        label: listing.concelho,
        levelPrefix: `Concelho ${listing.concelho} (residencial)`,
      });
    }
  }
  if (d) {
    candidates.push({
      key: `d|${d}|${tx}|${pt}`,
      minCount: 2,
      label: listing.district,
      levelPrefix: `Distrito ${listing.district}`,
    });
    if (isResidential) {
      candidates.push({
        key: `dr|${d}|${tx}`,
        minCount: 2,
        label: listing.district,
        levelPrefix: `Distrito ${listing.district} (residencial)`,
      });
    }
  }
  candidates.push({
    key: `n|${tx}|${pt}`,
    minCount: 2,
    label: 'Portugal',
    levelPrefix: 'Amostra carregada',
  });

  for (const cand of candidates) {
    const stat = zoneAverages.get(cand.key);
    if (stat && stat.count >= cand.minCount && stat.avgSqm > 0) {
      return {
        referenceSqm: Math.round(stat.avgSqm * 10) / 10,
        benchmarkLabel: cand.label,
        benchmarkLevel: `${cand.levelPrefix} (${stat.count} imóveis · ∑€/∑m²)`,
      };
    }
  }

  return {
    referenceSqm: null,
    benchmarkLevel: 'sem amostra suficiente na zona',
    benchmarkLabel: listing.concelho || listing.district || 'zona',
  };
}

export function scoreListing(listing, zoneAverages = null) {
  const breakdown = [];
  const price = Number(listing.price) || 0;
  const area = Number(listing.area_m2) || 0;
  const isRent = listing.transaction_type === 'rent';

  const { referenceSqm, benchmarkLevel, benchmarkLabel } = resolveLiveZoneAverage(
    listing,
    zoneAverages
  );

  let score = 56;
  let pricePerSqm = price > 0 && area > 0 ? Math.round((price / area) * 100) / 100 : null;
  let priceVsRegionPct = null;
  let estimatedMarketPrice = null;
  let estimatedSavings = null;

  // 1. Primary factor: €/m² vs Live Zone ∑€/∑m² (±38 pts)
  if (price > 0 && area >= 12 && referenceSqm && referenceSqm > 0) {
    const ratio = pricePerSqm / referenceSqm;
    priceVsRegionPct = Math.round((ratio - 1) * 1000) / 10;
    estimatedMarketPrice = Math.round(referenceSqm * area);
    estimatedSavings = Math.round(estimatedMarketPrice - price);

    let priceDeltaPts = 0;
    if (priceVsRegionPct < 0) {
      priceDeltaPts = Math.min(36, Math.round(Math.abs(priceVsRegionPct) * 1.12));
    } else {
      priceDeltaPts = -Math.min(38, Math.round(priceVsRegionPct * 0.92));
    }

    if (ratio < 0.25) {
      priceDeltaPts = Math.min(priceDeltaPts, 14);
      breakdown.push({
        key: 'outlier_guard',
        label: 'Preço atipicamente baixo (verificar estado/condições)',
        points: -10,
        detail: `${Math.round(pricePerSqm)} €/m² face à média real de ${Math.round(referenceSqm)} €/m²`,
      });
      score -= 10;
    }

    score += priceDeltaPts;
    breakdown.push({
      key: 'price_sqm',
      label: `Preço/m² face à média real de ${benchmarkLabel}`,
      points: priceDeltaPts,
      detail: `${pricePerSqm.toLocaleString('pt-PT', { maximumFractionDigits: isRent ? 1 : 0 })} €/m² vs ${referenceSqm.toLocaleString('pt-PT', { maximumFractionDigits: isRent ? 1 : 0 })} €/m² (${priceVsRegionPct > 0 ? '+' : ''}${priceVsRegionPct}%)`,
    });
  } else if (price > 0 && referenceSqm && referenceSqm > 0) {
    const expectedArea = EXPECTED_AREA_BY_TYPOLOGY[listing.typology];
    if (expectedArea) {
      estimatedMarketPrice = Math.round(referenceSqm * expectedArea);
      estimatedSavings = Math.round(estimatedMarketPrice - price);
      const pct = Math.round((price / estimatedMarketPrice - 1) * 1000) / 10;
      priceVsRegionPct = pct;
      const pts = Math.max(-22, Math.min(20, Math.round(-pct * 0.65)));
      score += pts;
      breakdown.push({
        key: 'price_est',
        label: `Preço estimado por tipologia (${listing.typology}) em ${benchmarkLabel}`,
        points: pts,
        detail: `Sem área indicada — comparado com ${expectedArea} m² × ${Math.round(referenceSqm)} €/m²`,
      });
    } else {
      score -= 6;
      breakdown.push({
        key: 'missing_area',
        label: 'Área não especificada no anúncio',
        points: -6,
        detail: 'Sem m² para comparar diretamente com a média da zona',
      });
    }
  } else if (price > 0) {
    breakdown.push({
      key: 'pending_zone_avg',
      label: 'A aguardar mais imóveis na zona',
      points: 0,
      detail: 'Carrega mais anúncios desta zona para calcular o €/m² médio real',
    });
  } else {
    score = 35;
    breakdown.push({
      key: 'missing_price',
      label: 'Preço sob consulta',
      points: -21,
      detail: 'Sem valor público anunciado',
    });
  }

  // 2. Space efficiency for typology (±5 pts)
  const expectedArea = EXPECTED_AREA_BY_TYPOLOGY[listing.typology];
  if (area > 0 && expectedArea && listing.property_type !== 'land') {
    const areaRatio = area / expectedArea;
    let spacePts = 0;
    if (areaRatio >= 1.25) spacePts = 5;
    else if (areaRatio >= 1.1) spacePts = 3;
    else if (areaRatio <= 0.72) spacePts = -4;
    else if (areaRatio <= 0.85) spacePts = -2;

    if (spacePts !== 0) {
      score += spacePts;
      breakdown.push({
        key: 'space_efficiency',
        label: `Área para tipologia ${listing.typology}`,
        points: spacePts,
        detail: `${area} m² (referência típica ${expectedArea} m²)`,
      });
    }
  }

  // 3. Energy certificate
  const energy = (listing.energy_rating || '').toUpperCase().trim();
  if (energy && ENERGY_POINTS[energy] !== undefined && ENERGY_POINTS[energy] !== 0) {
    const ePts = ENERGY_POINTS[energy];
    score += ePts;
    breakdown.push({
      key: 'energy',
      label: `Certificado Energético ${energy}`,
      points: ePts,
      detail: ePts > 0 ? 'Boa eficiência energética' : 'Eficiência energética reduzida',
    });
  }

  // 4. Condition & Features
  const condNorm = (listing.condition || '').toLowerCase();
  if (condNorm.includes('novo') || condNorm.includes('nova') || condNorm.includes('renovado') || condNorm.includes('remodelado')) {
    score += 4;
    breakdown.push({
      key: 'condition',
      label: `Estado: ${listing.condition}`,
      points: 4,
      detail: 'Sem necessidade imediata de obras',
    });
  } else if (condNorm.includes('para recuperar') || condNorm.includes('ruína') || condNorm.includes('obras')) {
    score -= 5;
    breakdown.push({
      key: 'condition',
      label: `Estado: ${listing.condition}`,
      points: -5,
      detail: 'Requer investimento em remodelação',
    });
  }

  const features = Array.isArray(listing.features) ? listing.features : [];
  const matchedPremium = features.filter((f) => PREMIUM_FEATURES.has(String(f).toLowerCase()));
  if (matchedPremium.length > 0) {
    const featPts = Math.min(6, Math.ceil(matchedPremium.length * 1.5));
    score += featPts;
    breakdown.push({
      key: 'features',
      label: 'Comodidades valorizadas',
      points: featPts,
      detail: matchedPremium.slice(0, 4).join(', '),
    });
  }

  // 5. Private seller / Negotiable
  if (listing.is_private) {
    score += 2;
    breakdown.push({
      key: 'private_seller',
      label: 'Anúncio de Particular',
      points: 2,
      detail: 'Negócio direto sem comissão de mediação',
    });
  }
  if (listing.negotiable) {
    score += 2;
    breakdown.push({
      key: 'negotiable',
      label: 'Preço Negociável',
      points: 2,
      detail: 'Margem adicional para negociação',
    });
  }

  // 6. Listing completeness
  const imgCount = Array.isArray(listing.images) ? listing.images.length : 0;
  if (imgCount >= 4 && (listing.description || '').length >= 60) {
    score += 2;
    breakdown.push({
      key: 'completeness',
      label: 'Anúncio completo com fotos',
      points: 2,
      detail: `${imgCount} fotografias e descrição detalhada`,
    });
  } else if (imgCount === 0) {
    score -= 3;
    breakdown.push({
      key: 'no_photos',
      label: 'Sem fotografias',
      points: -3,
      detail: 'Difícil avaliar o estado real do imóvel',
    });
  }

  const dealScore = Math.max(5, Math.min(99, Math.round(score)));
  const { rating, label } = classifyDealRating(dealScore);

  return {
    price_per_m2: pricePerSqm,
    reference_price_m2: referenceSqm,
    benchmark_level: benchmarkLevel,
    benchmark_label: benchmarkLabel,
    price_vs_region_pct: priceVsRegionPct,
    estimated_market_price: estimatedMarketPrice,
    estimated_savings: estimatedSavings,
    deal_score: dealScore,
    deal_rating: rating,
    deal_label: label,
    score_breakdown: breakdown,
  };
}
