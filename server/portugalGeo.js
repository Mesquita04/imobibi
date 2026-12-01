/**
 * Complete Portugal Geography: 20 Districts/Autonomous Regions + All 308 Concelhos,
 * Portal Slugs, and Location Normalizer.
 * Note: Zero hardcoded €/m² prices — all €/m² zone averages are computed live
 * from ∑price / ∑m² of the real fetched listings for each zone.
 */

export function stripAccents(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function slugifyPortugal(str = '') {
  return stripAccents(str)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export const DISTRICTS = [
  { name: 'Aveiro', territory: 'Continente', imovirtualSlug: 'aveiro', olxSlug: 'aveiro', cjSlug: 'aveiro' },
  { name: 'Beja', territory: 'Continente', imovirtualSlug: 'beja', olxSlug: 'beja', cjSlug: 'beja' },
  { name: 'Braga', territory: 'Continente', imovirtualSlug: 'braga', olxSlug: 'braga', cjSlug: 'braga' },
  { name: 'Bragança', territory: 'Continente', imovirtualSlug: 'braganca', olxSlug: 'braganca', cjSlug: 'braganca' },
  { name: 'Castelo Branco', territory: 'Continente', imovirtualSlug: 'castelo-branco', olxSlug: 'castelobranco', cjSlug: 'castelo-branco' },
  { name: 'Coimbra', territory: 'Continente', imovirtualSlug: 'coimbra', olxSlug: 'coimbra', cjSlug: 'coimbra' },
  { name: 'Évora', territory: 'Continente', imovirtualSlug: 'evora', olxSlug: 'evora', cjSlug: 'evora' },
  { name: 'Faro', territory: 'Continente', imovirtualSlug: 'faro', olxSlug: 'faro', cjSlug: 'faro' },
  { name: 'Guarda', territory: 'Continente', imovirtualSlug: 'guarda', olxSlug: 'guarda', cjSlug: 'guarda' },
  { name: 'Leiria', territory: 'Continente', imovirtualSlug: 'leiria', olxSlug: 'leiria', cjSlug: 'leiria' },
  { name: 'Lisboa', territory: 'Continente', imovirtualSlug: 'lisboa', olxSlug: 'lisboa', cjSlug: 'lisboa' },
  { name: 'Portalegre', territory: 'Continente', imovirtualSlug: 'portalegre', olxSlug: 'portalegre', cjSlug: 'portalegre' },
  { name: 'Porto', territory: 'Continente', imovirtualSlug: 'porto', olxSlug: 'porto', cjSlug: 'porto' },
  { name: 'Santarém', territory: 'Continente', imovirtualSlug: 'santarem', olxSlug: 'santarem', cjSlug: 'santarem' },
  { name: 'Setúbal', territory: 'Continente', imovirtualSlug: 'setubal', olxSlug: 'setubal', cjSlug: 'setubal' },
  { name: 'Viana do Castelo', territory: 'Continente', imovirtualSlug: 'viana-do-castelo', olxSlug: 'vianadocastelo', cjSlug: 'viana-do-castelo' },
  { name: 'Vila Real', territory: 'Continente', imovirtualSlug: 'vila-real', olxSlug: 'vilareal', cjSlug: 'vila-real' },
  { name: 'Viseu', territory: 'Continente', imovirtualSlug: 'viseu', olxSlug: 'viseu', cjSlug: 'viseu' },
  { name: 'Madeira', territory: 'Madeira', imovirtualSlug: 'ilha-da-madeira', olxSlug: 'funchal', cjSlug: 'madeira' },
  { name: 'Açores', territory: 'Açores', imovirtualSlug: 'ilha-de-sao-miguel', olxSlug: '', cjSlug: 'acores' },
];

export const ALL_CONCELHOS_BY_DISTRICT = {
  Aveiro: [
    'Águeda', 'Albergaria-a-Velha', 'Anadia', 'Arouca', 'Aveiro', 'Castelo de Paiva',
    'Espinho', 'Estarreja', 'Ílhavo', 'Mealhada', 'Murtosa', 'Oliveira de Azeméis',
    'Oliveira do Bairro', 'Ovar', 'Santa Maria da Feira', 'São João da Madeira',
    'Sever do Vouga', 'Vagos', 'Vale de Cambra',
  ],
  Beja: [
    'Aljustrel', 'Almodôvar', 'Alvito', 'Barrancos', 'Beja', 'Castro Verde', 'Cuba',
    'Ferreira do Alentejo', 'Mértola', 'Moura', 'Odemira', 'Ourique', 'Serpa', 'Vidigueira',
  ],
  Braga: [
    'Amares', 'Barcelos', 'Braga', 'Cabeceiras de Basto', 'Celorico de Basto', 'Esposende',
    'Fafe', 'Guimarães', 'Póvoa de Lanhoso', 'Terras de Bouro', 'Vieira do Minho',
    'Vila Nova de Famalicão', 'Vila Verde', 'Vizela',
  ],
  Bragança: [
    'Alfândega da Fé', 'Bragança', 'Carrazeda de Ansiães', 'Freixo de Espada à Cinta',
    'Macedo de Cavaleiros', 'Miranda do Douro', 'Mirandela', 'Mogadouro',
    'Torre de Moncorvo', 'Vila Flor', 'Vimioso', 'Vinhais',
  ],
  'Castelo Branco': [
    'Belmonte', 'Castelo Branco', 'Covilhã', 'Fundão', 'Idanha-a-Nova', 'Oleiros',
    'Penamacor', 'Proença-a-Nova', 'Sertã', 'Vila de Rei', 'Vila Velha de Ródão',
  ],
  Coimbra: [
    'Arganil', 'Cantanhede', 'Coimbra', 'Condeixa-a-Nova', 'Figueira da Foz', 'Góis',
    'Lousã', 'Mira', 'Miranda do Corvo', 'Montemor-o-Velho', 'Oliveira do Hospital',
    'Pampilhosa da Serra', 'Penacova', 'Penela', 'Soure', 'Tábua', 'Vila Nova de Poiares',
  ],
  Évora: [
    'Alandroal', 'Arraiolos', 'Borba', 'Estremoz', 'Évora', 'Montemor-o-Novo', 'Mora',
    'Mourão', 'Portel', 'Redondo', 'Reguengos de Monsaraz', 'Vendas Novas',
    'Viana do Alentejo', 'Vila Viçosa',
  ],
  Faro: [
    'Albufeira', 'Alcoutim', 'Aljezur', 'Castro Marim', 'Faro', 'Lagoa', 'Lagos', 'Loulé',
    'Monchique', 'Olhão', 'Portimão', 'São Brás de Alportel', 'Silves', 'Tavira',
    'Vila do Bispo', 'Vila Real de Santo António',
  ],
  Guarda: [
    'Aguiar da Beira', 'Almeida', 'Celorico da Beira', 'Figueira de Castelo Rodrigo',
    'Fornos de Algodres', 'Gouveia', 'Guarda', 'Manteigas', 'Mêda', 'Pinhel', 'Sabugal',
    'Seia', 'Trancoso', 'Vila Nova de Foz Côa',
  ],
  Leiria: [
    'Alcobaça', 'Alvaiázere', 'Ansião', 'Batalha', 'Bombarral', 'Caldas da Rainha',
    'Castanheira de Pera', 'Figueiró dos Vinhos', 'Leiria', 'Marinha Grande', 'Nazaré',
    'Óbidos', 'Pedrógão Grande', 'Peniche', 'Pombal', 'Porto de Mós',
  ],
  Lisboa: [
    'Alenquer', 'Amadora', 'Arruda dos Vinhos', 'Azambuja', 'Cadaval', 'Cascais', 'Lisboa',
    'Loures', 'Lourinhã', 'Mafra', 'Odivelas', 'Oeiras', 'Sintra', 'Sobral de Monte Agraço',
    'Torres Vedras', 'Vila Franca de Xira',
  ],
  Portalegre: [
    'Alter do Chão', 'Arronches', 'Avis', 'Campo Maior', 'Castelo de Vide', 'Crato',
    'Elvas', 'Fronteira', 'Gavião', 'Marvão', 'Monforte', 'Nisa', 'Ponte de Sor',
    'Portalegre', 'Sousel',
  ],
  Porto: [
    'Amarante', 'Baião', 'Felgueiras', 'Gondomar', 'Lousada', 'Maia', 'Marco de Canaveses',
    'Matosinhos', 'Paços de Ferreira', 'Paredes', 'Penafiel', 'Porto', 'Póvoa de Varzim',
    'Santo Tirso', 'Trofa', 'Valongo', 'Vila do Conde', 'Vila Nova de Gaia',
  ],
  Santarém: [
    'Abrantes', 'Alcanena', 'Almeirim', 'Alpiarça', 'Benavente', 'Cartaxo', 'Chamusca',
    'Constância', 'Coruche', 'Entroncamento', 'Ferreira do Zêzere', 'Golegã', 'Mação',
    'Ourém', 'Rio Maior', 'Salvaterra de Magos', 'Santarém', 'Sardoal', 'Tomar',
    'Torres Novas', 'Vila Nova da Barquinha',
  ],
  Setúbal: [
    'Alcácer do Sal', 'Alcochete', 'Almada', 'Barreiro', 'Grândola', 'Moita', 'Montijo',
    'Palmela', 'Santiago do Cacém', 'Seixal', 'Sesimbra', 'Setúbal', 'Sines',
  ],
  'Viana do Castelo': [
    'Arcos de Valdevez', 'Caminha', 'Melgaço', 'Monção', 'Paredes de Coura',
    'Ponte da Barca', 'Ponte de Lima', 'Valença', 'Viana do Castelo', 'Vila Nova de Cerveira',
  ],
  'Vila Real': [
    'Alijó', 'Boticas', 'Chaves', 'Mesão Frio', 'Mondim de Basto', 'Montalegre', 'Murça',
    'Peso da Régua', 'Ribeira de Pena', 'Sabrosa', 'Santa Marta de Penaguião', 'Valpaços',
    'Vila Pouca de Aguiar', 'Vila Real',
  ],
  Viseu: [
    'Armamar', 'Carregal do Sal', 'Castro Daire', 'Cinfães', 'Lamego', 'Mangualde',
    'Moimenta da Beira', 'Mortágua', 'Nelas', 'Oliveira de Frades', 'Penalva do Castelo',
    'Penedono', 'Resende', 'Santa Comba Dão', 'São João da Pesqueira', 'São Pedro do Sul',
    'Sátão', 'Sernancelhe', 'Tabuaço', 'Tarouca', 'Tondela', 'Vila Nova de Paiva', 'Viseu', 'Vouzela',
  ],
  Madeira: [
    'Calheta', 'Câmara de Lobos', 'Funchal', 'Machico', 'Ponta do Sol', 'Porto Moniz',
    'Porto Santo', 'Ribeira Brava', 'Santa Cruz', 'Santana', 'São Vicente',
  ],
  Açores: [
    'Angra do Heroísmo', 'Calheta (Açores)', 'Corvo', 'Horta', 'Lagoa (Açores)',
    'Lajes das Flores', 'Lajes do Pico', 'Madalena', 'Nordeste', 'Ponta Delgada',
    'Povoação', 'Praia da Vitória', 'Ribeira Grande', 'Santa Cruz da Graciosa',
    'Santa Cruz das Flores', 'São Roque do Pico', 'Velas', 'Vila do Porto',
    'Vila Franca do Campo',
  ],
};

const DISTRICT_BY_NORM = new Map();
for (const d of DISTRICTS) {
  DISTRICT_BY_NORM.set(stripAccents(d.name), d);
}

const CONCELHO_TO_DISTRICT = new Map();
for (const [dist, list] of Object.entries(ALL_CONCELHOS_BY_DISTRICT)) {
  for (const conc of list) {
    const cleanName = conc.replace(/\s*\(Açores\)$/i, '');
    const norm = stripAccents(cleanName);
    if (!CONCELHO_TO_DISTRICT.has(norm)) {
      CONCELHO_TO_DISTRICT.set(norm, { district: dist, concelho: cleanName });
    }
  }
}

const DISTRICT_ALIASES = {
  'ilha da madeira': 'Madeira',
  'regiao autonoma da madeira': 'Madeira',
  'madeira': 'Madeira',
  'ilha de porto santo': 'Madeira',
  'porto santo': 'Madeira',
  'funchal': 'Madeira',
  'ilha de sao miguel': 'Açores',
  'sao miguel': 'Açores',
  'ilha terceira': 'Açores',
  'terceira': 'Açores',
  'ilha do pico': 'Açores',
  'ilha do faial': 'Açores',
  'ilha de sao jorge': 'Açores',
  'ilha de santa maria': 'Açores',
  'ilha graciosa': 'Açores',
  'ilha das flores': 'Açores',
  'ilha do corvo': 'Açores',
  'regiao autonoma dos acores': 'Açores',
  'acores': 'Açores',
  'ponta delgada': 'Açores',
  'angra do heroismo': 'Açores',
  'algarve': 'Faro',
};

const LISBOA_PARISHES = new Set([
  'campo de ourique', 'arroios', 'avenidas novas', 'alvalade', 'benfica', 'lumiar',
  'parque das nacoes', 'marvila', 'belem', 'alcantara', 'estrela', 'misericordia',
  'santa maria maior', 'sao vicente', 'penha de franca', 'areeiro', 'olivais',
  'carnide', 'sao domingos de benfica', 'campolide', 'ajuda', 'santo antonio',
  'santa clara', 'beato',
]);

const PORTO_PARISHES = new Set([
  'cedofeita', 'paranhos', 'bonfim', 'campanha', 'ramalde', 'aldoar', 'foz do douro',
  'nevogilde', 'lordelo do ouro', 'massarelos', 'miragaia', 'sao nicolau', 'vitoria',
]);

export function matchLocationFromQuery(query = '') {
  const norm = stripAccents(query);
  if (!norm || norm.length < 3) return null;

  if (CONCELHO_TO_DISTRICT.has(norm)) {
    return CONCELHO_TO_DISTRICT.get(norm);
  }
  if (DISTRICT_BY_NORM.has(norm)) {
    const d = DISTRICT_BY_NORM.get(norm);
    return { district: d.name, concelho: '' };
  }
  if (DISTRICT_ALIASES[norm]) {
    return { district: DISTRICT_ALIASES[norm], concelho: '' };
  }
  for (const [cNorm, info] of CONCELHO_TO_DISTRICT.entries()) {
    if (cNorm.length >= 5 && norm.includes(cNorm)) {
      return info;
    }
  }
  return null;
}

export function normalizeLocation({ district = '', concelho = '', freguesia = '' }) {
  let rawDistrict = (district || '').trim();
  let rawConcelho = (concelho || '').trim();
  let rawFreguesia = (freguesia || '').trim();

  const normD = stripAccents(rawDistrict);
  const normC = stripAccents(rawConcelho);

  let matchedDistrict = DISTRICT_BY_NORM.get(normD);
  if (!matchedDistrict && DISTRICT_ALIASES[normD]) {
    matchedDistrict = DISTRICT_BY_NORM.get(stripAccents(DISTRICT_ALIASES[normD]));
  }
  if (!matchedDistrict && normD.includes('ilha')) {
    if (normD.includes('madeira') || normD.includes('porto santo')) {
      matchedDistrict = DISTRICT_BY_NORM.get('madeira');
    } else {
      matchedDistrict = DISTRICT_BY_NORM.get('acores');
    }
  }
  if (!matchedDistrict && CONCELHO_TO_DISTRICT.has(normC)) {
    matchedDistrict = DISTRICT_BY_NORM.get(stripAccents(CONCELHO_TO_DISTRICT.get(normC).district));
  }
  if (!matchedDistrict && DISTRICT_ALIASES[normC]) {
    matchedDistrict = DISTRICT_BY_NORM.get(stripAccents(DISTRICT_ALIASES[normC]));
  }

  if (CONCELHO_TO_DISTRICT.has(normC)) {
    rawConcelho = CONCELHO_TO_DISTRICT.get(normC).concelho;
  }

  if (matchedDistrict?.name === 'Lisboa' && LISBOA_PARISHES.has(normC)) {
    if (!rawFreguesia) rawFreguesia = rawConcelho;
    rawConcelho = 'Lisboa';
  } else if (matchedDistrict?.name === 'Porto' && PORTO_PARISHES.has(normC)) {
    if (!rawFreguesia) rawFreguesia = rawConcelho;
    rawConcelho = 'Porto';
  }

  const finalDistrict = matchedDistrict ? matchedDistrict.name : (rawDistrict || 'Portugal');
  const finalTerritory = matchedDistrict ? matchedDistrict.territory : 'Continente';
  const finalConcelho = rawConcelho || finalDistrict;

  return {
    territory: finalTerritory,
    district: finalDistrict,
    concelho: finalConcelho,
    freguesia: rawFreguesia || '',
  };
}
