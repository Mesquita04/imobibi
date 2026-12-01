import { DISTRICTS, matchLocationFromQuery, slugifyPortugal, stripAccents } from '../portugalGeo.js';
import { scrapeImovirtual } from './imovirtual.js';
import { scrapeOlx } from './olx.js';
import { scrapeCustoJusto } from './custojusto.js';

export const syncState = {
  running: false,
  mode: null,
  targetLabel: null,
  completedTasks: 0,
  totalTasks: 0,
  fetchedCount: 0,
  savedCount: 0,
  lastSyncAt: null,
  sourceStats: {
    imovirtual: { fetched: 0, errors: 0 },
    olx: { fetched: 0, errors: 0 },
    custojusto: { fetched: 0, errors: 0 },
  },
  errors: [],
};

async function runWithConcurrency(tasks, limit = 6, onStep) {
  const results = [];
  let idx = 0;

  async function worker() {
    while (idx < tasks.length) {
      const current = idx++;
      const task = tasks[current];
      try {
        const items = await task.run();
        results.push({ task, items, error: null });
        if (onStep) onStep(task, items, null);
      } catch (err) {
        results.push({ task, items: [], error: err?.message || String(err) });
        if (onStep) onStep(task, [], err?.message || String(err));
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => worker()));
  return results;
}

function buildNationalTasks(startPage = 1) {
  const p1 = startPage;
  const p2 = startPage + 1;
  return [
    // Imovirtual — Multi-page National + Major Districts + Madeira + Açores
    { source: 'imovirtual', label: `Imovirtual Apartamentos Portugal p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'todo-o-pais', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Apartamentos Portugal p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'todo-o-pais', page: p2 }) },
    { source: 'imovirtual', label: `Imovirtual Moradias Portugal p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: 'todo-o-pais', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Moradias Portugal p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: 'todo-o-pais', page: p2 }) },
    { source: 'imovirtual', label: `Imovirtual Arrendar Portugal p${p1}`, run: () => scrapeImovirtual({ transaction: 'rent', propertyType: 'apartment', locationSlug: 'todo-o-pais', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Lisboa p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'lisboa', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Lisboa p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'lisboa', page: p2 }) },
    { source: 'imovirtual', label: `Imovirtual Porto p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'porto', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Porto p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'porto', page: p2 }) },
    { source: 'imovirtual', label: `Imovirtual Porto Moradias p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: 'porto', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Faro/Algarve p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'faro', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Braga p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'braga', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Setúbal p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'setubal', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Coimbra p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'coimbra', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Aveiro p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'aveiro', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Leiria p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'leiria', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Ilha da Madeira p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'ilha-da-madeira', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Madeira Moradias p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: 'ilha-da-madeira', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Açores p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: 'ilha-de-sao-miguel', page: p1 }) },
    { source: 'imovirtual', label: `Imovirtual Açores Moradias p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: 'ilha-de-sao-miguel', page: p1 }) },

    // OLX Imóveis
    { source: 'olx', label: `OLX Comprar Portugal p${p1}`, run: () => scrapeOlx({ transaction: 'buy', page: p1 }) },
    { source: 'olx', label: `OLX Comprar Portugal p${p2}`, run: () => scrapeOlx({ transaction: 'buy', page: p2 }) },
    { source: 'olx', label: `OLX Arrendar Portugal p${p1}`, run: () => scrapeOlx({ transaction: 'rent', page: p1 }) },
    { source: 'olx', label: `OLX Lisboa p${p1}`, run: () => scrapeOlx({ transaction: 'buy', locationSlug: 'lisboa', page: p1 }) },
    { source: 'olx', label: `OLX Porto p${p1}`, run: () => scrapeOlx({ transaction: 'buy', locationSlug: 'porto', page: p1 }) },
    { source: 'olx', label: `OLX Funchal p${p1}`, run: () => scrapeOlx({ transaction: 'buy', locationSlug: 'funchal', page: p1 }) },

    // CustoJusto
    { source: 'custojusto', label: `CustoJusto Apartamentos p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: 'portugal', page: p1 }) },
    { source: 'custojusto', label: `CustoJusto Apartamentos p${p2}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: 'portugal', page: p2 }) },
    { source: 'custojusto', label: `CustoJusto Moradias p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'house', locationSlug: 'portugal', page: p1 }) },
    { source: 'custojusto', label: `CustoJusto Terrenos p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'land', locationSlug: 'portugal', page: p1 }) },
    { source: 'custojusto', label: `CustoJusto Madeira p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: 'madeira', page: p1 }) },
    { source: 'custojusto', label: `CustoJusto Açores p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: 'acores', page: p1 }) },
  ];
}

function buildConcelhoTasks(districtName, concelhoName, transaction = 'all', startPage = 1) {
  const norm = stripAccents(districtName);
  const d = DISTRICTS.find((x) => stripAccents(x.name) === norm);
  if (!d) return [];

  const cleanConcelho = concelhoName.replace(/\s*\(Açores\)$/i, '');
  const cSlug = slugifyPortugal(cleanConcelho);
  const imoLoc = `${d.imovirtualSlug}/${cSlug}`;
  const p1 = startPage;
  const p2 = startPage + 1;
  const p3 = startPage + 2;

  const tasks = [];
  if (transaction === 'all' || transaction === 'buy') {
    tasks.push(
      { source: 'imovirtual', label: `Imovirtual Apartamentos (${cleanConcelho}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: imoLoc, page: p1 }) },
      { source: 'imovirtual', label: `Imovirtual Apartamentos (${cleanConcelho}) p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: imoLoc, page: p2 }) },
      { source: 'imovirtual', label: `Imovirtual Apartamentos (${cleanConcelho}) p${p3}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: imoLoc, page: p3 }) },
      { source: 'imovirtual', label: `Imovirtual Moradias (${cleanConcelho}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: imoLoc, page: p1 }) },
      { source: 'imovirtual', label: `Imovirtual Moradias (${cleanConcelho}) p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: imoLoc, page: p2 }) },
      { source: 'imovirtual', label: `Imovirtual Terrenos (${cleanConcelho}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'land', locationSlug: imoLoc, page: p1 }) },
      { source: 'olx', label: `OLX Comprar (${cleanConcelho}) p${p1}`, run: () => scrapeOlx({ transaction: 'buy', querySlug: cSlug, page: p1 }) },
      { source: 'olx', label: `OLX Comprar (${cleanConcelho}) p${p2}`, run: () => scrapeOlx({ transaction: 'buy', querySlug: cSlug, page: p2 }) },
      { source: 'custojusto', label: `CustoJusto Apartamentos (${cleanConcelho}) p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: d.cjSlug, concelhoSlug: cSlug, page: p1 }) },
      { source: 'custojusto', label: `CustoJusto Apartamentos (${cleanConcelho}) p${p2}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: d.cjSlug, concelhoSlug: cSlug, page: p2 }) },
      { source: 'custojusto', label: `CustoJusto Moradias (${cleanConcelho}) p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'house', locationSlug: d.cjSlug, concelhoSlug: cSlug, page: p1 }) },
      { source: 'custojusto', label: `CustoJusto Moradias (${cleanConcelho}) p${p2}`, run: () => scrapeCustoJusto({ propertyType: 'house', locationSlug: d.cjSlug, concelhoSlug: cSlug, page: p2 }) },
    );
  }
  if (transaction === 'all' || transaction === 'rent') {
    tasks.push(
      { source: 'imovirtual', label: `Imovirtual Arrendar (${cleanConcelho}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'rent', propertyType: 'apartment', locationSlug: imoLoc, page: p1 }) },
      { source: 'imovirtual', label: `Imovirtual Arrendar (${cleanConcelho}) p${p2}`, run: () => scrapeImovirtual({ transaction: 'rent', propertyType: 'apartment', locationSlug: imoLoc, page: p2 }) },
      { source: 'olx', label: `OLX Arrendar (${cleanConcelho}) p${p1}`, run: () => scrapeOlx({ transaction: 'rent', querySlug: cSlug, page: p1 }) },
    );
  }
  return tasks;
}

function buildDistrictTasks(districtName, transaction = 'all', startPage = 1) {
  const norm = stripAccents(districtName);
  const d = DISTRICTS.find((x) => stripAccents(x.name) === norm);
  if (!d) return buildNationalTasks(startPage).slice(0, 10);

  const p1 = startPage;
  const p2 = startPage + 1;
  const p3 = startPage + 2;

  const tasks = [];
  if (transaction === 'all' || transaction === 'buy') {
    tasks.push(
      { source: 'imovirtual', label: `Imovirtual Apartamentos (${d.name}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: d.imovirtualSlug, page: p1 }) },
      { source: 'imovirtual', label: `Imovirtual Apartamentos (${d.name}) p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: d.imovirtualSlug, page: p2 }) },
      { source: 'imovirtual', label: `Imovirtual Apartamentos (${d.name}) p${p3}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'apartment', locationSlug: d.imovirtualSlug, page: p3 }) },
      { source: 'imovirtual', label: `Imovirtual Moradias (${d.name}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: d.imovirtualSlug, page: p1 }) },
      { source: 'imovirtual', label: `Imovirtual Moradias (${d.name}) p${p2}`, run: () => scrapeImovirtual({ transaction: 'buy', propertyType: 'house', locationSlug: d.imovirtualSlug, page: p2 }) },
      ...(d.olxSlug
        ? [
            { source: 'olx', label: `OLX Comprar (${d.name}) p${p1}`, run: () => scrapeOlx({ transaction: 'buy', locationSlug: d.olxSlug, page: p1 }) },
            { source: 'olx', label: `OLX Comprar (${d.name}) p${p2}`, run: () => scrapeOlx({ transaction: 'buy', locationSlug: d.olxSlug, page: p2 }) },
          ]
        : []),
      { source: 'custojusto', label: `CustoJusto Apartamentos (${d.name}) p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: d.cjSlug, page: p1 }) },
      { source: 'custojusto', label: `CustoJusto Apartamentos (${d.name}) p${p2}`, run: () => scrapeCustoJusto({ propertyType: 'apartment', locationSlug: d.cjSlug, page: p2 }) },
      { source: 'custojusto', label: `CustoJusto Moradias (${d.name}) p${p1}`, run: () => scrapeCustoJusto({ propertyType: 'house', locationSlug: d.cjSlug, page: p1 }) },
    );
  }
  if (transaction === 'all' || transaction === 'rent') {
    tasks.push(
      { source: 'imovirtual', label: `Imovirtual Arrendar (${d.name}) p${p1}`, run: () => scrapeImovirtual({ transaction: 'rent', propertyType: 'apartment', locationSlug: d.imovirtualSlug, page: p1 }) },
      { source: 'imovirtual', label: `Imovirtual Arrendar (${d.name}) p${p2}`, run: () => scrapeImovirtual({ transaction: 'rent', propertyType: 'apartment', locationSlug: d.imovirtualSlug, page: p2 }) },
      ...(d.olxSlug ? [{ source: 'olx', label: `OLX Arrendar (${d.name}) p${p1}`, run: () => scrapeOlx({ transaction: 'rent', locationSlug: d.olxSlug, page: p1 }) }] : []),
    );
  }
  return tasks;
}

function buildQueryTasks(queryText, transaction = 'all', startPage = 1) {
  const matched = matchLocationFromQuery(queryText);
  if (matched?.district && matched?.concelho) {
    return {
      label: `${matched.concelho}, ${matched.district}`,
      tasks: buildConcelhoTasks(matched.district, matched.concelho, transaction, startPage),
    };
  }
  if (matched?.district) {
    return {
      label: matched.district,
      tasks: buildDistrictTasks(matched.district, transaction, startPage),
    };
  }
  const qSlug = slugifyPortugal(queryText);
  return {
    label: queryText,
    tasks: [
      { source: 'olx', label: `OLX "${queryText}" p${startPage}`, run: () => scrapeOlx({ transaction: transaction === 'rent' ? 'rent' : 'buy', querySlug: qSlug, page: startPage }) },
      { source: 'olx', label: `OLX "${queryText}" p${startPage + 1}`, run: () => scrapeOlx({ transaction: transaction === 'rent' ? 'rent' : 'buy', querySlug: qSlug, page: startPage + 1 }) },
    ],
  };
}

export async function runLiveSync({
  district = '',
  concelho = '',
  q = '',
  transaction = 'all',
  startPage = 1,
  upsertBatch,
  rescoreAll,
}) {
  if (syncState.running) {
    return { alreadyRunning: true, state: { ...syncState } };
  }

  let tasks = [];
  let targetLabel = 'Portugal (Continente e Ilhas)';
  let mode = 'national';

  if (district && concelho) {
    mode = 'concelho';
    targetLabel = `${concelho}, ${district}`;
    tasks = buildConcelhoTasks(district, concelho, transaction, startPage);
  } else if (q && q.trim().length >= 3) {
    mode = 'query';
    const built = buildQueryTasks(q.trim(), transaction, startPage);
    targetLabel = built.label;
    tasks = built.tasks;
  } else if (district) {
    mode = 'district';
    targetLabel = district;
    tasks = buildDistrictTasks(district, transaction, startPage);
  } else {
    tasks = buildNationalTasks(startPage);
  }

  syncState.running = true;
  syncState.mode = mode;
  syncState.targetLabel = targetLabel;
  syncState.completedTasks = 0;
  syncState.totalTasks = tasks.length;
  syncState.fetchedCount = 0;
  syncState.savedCount = 0;
  syncState.errors = [];
  syncState.sourceStats = {
    imovirtual: { fetched: 0, errors: 0 },
    olx: { fetched: 0, errors: 0 },
    custojusto: { fetched: 0, errors: 0 },
  };

  try {
    await runWithConcurrency(tasks, 6, (task, items, err) => {
      syncState.completedTasks += 1;
      if (err) {
        syncState.sourceStats[task.source].errors += 1;
        syncState.errors.push(`${task.label}: ${err}`);
      } else if (items.length > 0) {
        syncState.sourceStats[task.source].fetched += items.length;
        syncState.fetchedCount += items.length;
        const saved = upsertBatch(items);
        syncState.savedCount += saved;
      }
    });

    if (rescoreAll) rescoreAll();
    syncState.lastSyncAt = new Date().toISOString();
  } finally {
    syncState.running = false;
  }

  return { alreadyRunning: false, state: { ...syncState } };
}
