import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clearAllListings,
  getHubStats,
  getListingById,
  getLocationsMeta,
  getTotalListingsCount,
  queryListings,
  rescoreAllListings,
  toggleFavorite,
  upsertListingsBatch,
} from './db.js';
import { runLiveSync, syncState } from './scrapers/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Health & Hub stats
app.get('/api/stats', (_req, res) => {
  res.json({
    stats: getHubStats(),
    sync: syncState,
  });
});

// Portugal locations hierarchy (Continente + Madeira + Açores + 308 Concelhos)
app.get('/api/locations', (_req, res) => {
  res.json(getLocationsMeta());
});

// Search & filter listings
app.get('/api/listings', (req, res) => {
  try {
    const result = queryListings(req.query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear cached listings so user can start fresh anytime
app.delete('/api/listings', (_req, res) => {
  try {
    clearAllListings();
    res.json({ cleared: true, stats: getHubStats() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Single listing native Imobibi detail page
app.get('/api/listings/:id', (req, res) => {
  try {
    const detail = getListingById(req.params.id);
    if (!detail) return res.status(404).json({ error: 'Imóvel não encontrado' });
    res.json(detail);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle favorite
app.post('/api/favorites/:id', (req, res) => {
  try {
    const is_favorite = toggleFavorite(req.params.id);
    res.json({ id: Number(req.params.id), is_favorite });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger live on-demand sync (concelho, district, free-text location, or national)
app.post('/api/sync', async (req, res) => {
  const {
    district = '',
    concelho = '',
    q = '',
    transaction = 'all',
    startPage = 1,
    wait = false,
  } = req.body || {};

  if (syncState.running) {
    return res.json({ started: false, message: 'Sincronização já em curso', sync: syncState });
  }

  const promise = runLiveSync({
    district,
    concelho,
    q,
    transaction,
    startPage: Math.max(1, Number(startPage) || 1),
    upsertBatch: upsertListingsBatch,
    rescoreAll: rescoreAllListings,
  });

  if (wait) {
    const result = await promise;
    return res.json({ started: true, completed: true, sync: result.state, stats: getHubStats() });
  }

  promise.catch((err) => console.error('[Imobibi Sync Error]', err));
  res.json({ started: true, completed: false, sync: syncState });
});

app.get('/api/sync/status', (_req, res) => {
  res.json({ sync: syncState, stats: getHubStats() });
});

// Serve built frontend in production
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏠 Imobibi pronta em http://localhost:${PORT}`);
  console.log(`📦 Imóveis atualmente carregados: ${getTotalListingsCount()} (carregamento 100% sob pedido)`);
});
