# Imobibi

Hub agregador de imóveis em **Portugal Continental, Madeira e Açores** com cálculo dinâmico de preço médio por m² (`∑preço / ∑m²`) e pontuação automática de negócio (0–100) ao estilo AutoScout24.

## Funcionalidades

- **Agregação sob pedido em tempo real**: recolhe anúncios do **Imovirtual**, **OLX Imóveis** e **CustoJusto** por distrito, concelho (todos os 308 concelhos de Portugal) ou pesquisa livre.
- **Preço médio real por m² (zero pré-carregados)**: calcula `∑preço / ∑m²` diretamente sobre os anúncios carregados para cada freguesia, concelho ou distrito.
- **Score de negócio (0–100)**: avalia €/m² face à zona, eficiência de área por tipologia, certificado energético, estado, comodidades e anunciante, apresentando barra de 5 níveis e valor estimado de mercado.
- **Página nativa de anúncio**: galeria de fotos, características detalhadas, explicação de todos os fatores do score e botão direto para abrir o anúncio original no portal de origem.
- **Favoritos & Comparador**: guarda imóveis e compara até 3 lado a lado.

## Correr localmente

Requer **Node.js 24+** (usa `node:sqlite` nativo).

```bash
npm install
npm run build
npm start
```

Abre `http://localhost:3001`. Para desenvolvimento com hot-reload:

```bash
npm run dev
```

## Deploy (Render / Railway / Fly.io)

O servidor Node ([server/index.js](server/index.js)) serve tanto a API (`/api/*`) como o frontend compilado (`dist/`) num único serviço:

- **Render**: liga este repositório como *Web Service* (ou usa o Blueprint incluído em `render.yaml`).
  - **Build Command**: `npm install && npm run build`
  - **Start Command**: `npm start`
  - **Env Var**: `NODE_VERSION=24.16.0`
- **Railway / Fly.io**: deteta automaticamente o `Dockerfile` incluído (Node 24).
