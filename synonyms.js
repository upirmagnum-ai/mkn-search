/* ============================================================
   Český slovník synonym pro MKN-10
   
   Mapuje laické/alternativní termíny na oficiální medicínský
   slovník použitý v MKN-10-CZ. Rozšiřuje fuzzy search, aby
   našel správné kódy i když uživatel použije hovorový jazyk.
   
   Formát: laický_termín → [oficiální_termíny_nebo_části_názvu]
   Termíny jsou bez diakritiky (normalizované).
   ============================================================ */

export const SYNONYMS = {
  // Oběhová soustava
  'vysoky tlak':     ['hypertenze', 'hypertenzni'],
  'vysoky krevni tlak': ['hypertenze', 'hypertenzni'],
  'nizky tlak':      ['hypotenze'],
  'nizky krevni tlak': ['hypotenze'],
  'krevni tlak':     ['hypertenze', 'hypotenze', 'zvyseneho krevniho tlaku'],
  'hypertenze':      ['hypertenze'],
  'hypotenze':       ['hypotenze'],
  'infarkt':         ['infarkt myokardu'],
  'mrtvice':         ['cevni mozkova prihoda', 'mozkovy infarkt', 'krvaceni mozkove'],
  'cmp':             ['cevni mozkova prihoda', 'mozkovy infarkt'],
  'iktus':           ['cevni mozkova prihoda'],
  'arytmie':         ['fibrilace', 'flutter', 'tachykardie'],
  'fs':              ['fibrilace sini'],
  'srdecni selhani': ['srdecni slabost'],
  'ichs':            ['ischemicka choroba', 'aterosklerotick'],
  'ap':              ['angina pectoris'],
  'ztt':             ['hlubokou zilni trombozu', 'hluboka zilni'],
  'trombza':         ['trombza', 'tromboflebitida'],
  'varixy':          ['varixy', 'krecove zily'],
  'krecove zily':    ['varixy'],

  // Dýchací
  'rma':             ['zanet nosohltanu', 'nasofaryngitida'],
  'nachlazeni':      ['zanet nosohltanu', 'akutni infekce hornich dychacich'],
  'angina':          ['tonsilitida', 'zanet mandl'],
  'zapal plic':      ['pneumonie', 'zanet plic'],
  'chripka':         ['chripka'],
  'kasel':           ['kasel'],
  'dusnost':         ['dyspnoe', 'zkraceny dech'],
  'chopn':           ['chronicka obstrukcni plicni'],
  'copd':            ['chronicka obstrukcni plicni'],

  // Trávicí
  'paleni zahy':     ['refluxni', 'gastroezofagealni'],
  'reflux':          ['gastroezofagealni refluxni'],
  'gerd':            ['gastroezofagealni refluxni'],
  'zaludecni vred':  ['vred zaludku'],
  'zluckovy kamen':  ['kamen zlucniku', 'zlucove kameny'],
  'zlucniky':        ['zlucniku'],
  'hemeroidy':       ['hemoroidy'],
  'hemoroidy':       ['hemoroidy'],
  'zacpa':           ['zacpa', 'obstipace'],
  'prjem':           ['prjem', 'gastroenteritida'],
  'zvraceni':        ['zvraceni', 'nevolnost'],
  'ibs':             ['drazdivy tracnik', 'drazdive strevo'],

  // Endokrinní
  'cukrovka':        ['diabetes mellitus'],
  'diabetes':        ['diabetes mellitus'],
  'dm1':             ['diabetes mellitus 1. typu'],
  'dm2':             ['diabetes mellitus 2. typu'],
  'obezita':         ['obezita', 'nadvaha'],
  'stitna zlaza':    ['stitne zlazy', 'hypotyreoza', 'hypertyreoza', 'tyreotoxikoza'],
  'hypothyreoza':    ['hypotyreoza'],

  // Duševní
  'deprese':         ['depresivni faze', 'depresivni porucha', 'depresivni'],
  'depresivni':      ['depresivni faze', 'depresivni porucha'],
  'uzkost':          ['anxiozni', 'panicka porucha'],
  'panicka ataka':   ['panicka porucha', 'episodicka paroxysmalni'],
  'nespavost':       ['nespavost', 'insomnie'],
  'insomnie':        ['nespavost'],
  'adhd':            ['porucha aktivity a pozornosti'],
  'demence':         ['demence'],
  'alzheimer':       ['alzheimerova'],
  'ptsd':            ['posttraumaticka'],
  'bipolarita':      ['bipolarni'],
  'schizofrenie':    ['schizofrenie'],

  // Nervová
  'migrena':         ['migrena'],
  'bolest hlavy':    ['bolest hlavy', 'cefalea'],
  'cefalea':         ['bolest hlavy'],
  'zavrat':          ['zavrat', 'vertigo'],
  'vertigo':         ['zavrat'],
  'epilepsie':       ['epilepsie'],
  'zachvat':         ['epilepticky', 'epilepsie'],
  'parkinson':       ['parkinsonova'],
  'tia':             ['prechodny cerebralni', 'ischemicky zachvat'],
  'apnoe':           ['spankove apnoe', 'spanku'],
  'karpalni tunel':  ['karpalniho tunelu'],
  'neuropatie':      ['polyneuropatie', 'neuropatie'],

  // Oko
  'sedy zakal':      ['sterecka katarakta', 'katarakta'],
  'zeleny zakal':    ['glaukom'],
  'katarakta':       ['katarakta'],
  'glaukom':         ['glaukom'],
  'krtkozrakost':    ['myopie'],
  'dalekozrakost':   ['hypermetropie'],
  'suche oci':       ['slzneho ustroj', 'sicca', 'xeroftalm'],
  'suchost oci':     ['slzneho ustroj', 'sicca'],
  'sjogren':         ['sjogrenuv', 'sicca'],
  'cervene oci':     ['spojivek', 'konjunktiv'],
  'spojivky':        ['spojivek', 'konjunktiv'],
  'konjunktivitida': ['spojivek'],

  // Ucho
  'hluchota':        ['ztrata sluchu', 'nedoslychavost'],
  'ztrata sluchu':   ['ztrata sluchu', 'nedoslychavost'],
  'tinnitus':        ['tinnitus', 'selest'],
  'selest v usich':  ['tinnitus'],

  // Kůže
  'ekzem':           ['ekzem', 'atopicky'],
  'atopicky ekzem':  ['atopicky ekzem'],
  'lupenka':         ['psoriaza'],
  'psoriaza':        ['psoriaza'],
  'akne':            ['akne'],
  'uhry':            ['akne'],
  'koprivka':        ['koprivka'],

  // Pohybový
  'artroza':         ['koxartroza', 'gonartroza', 'artroza'],
  'artroza kycle':   ['koxartroza'],
  'artroza kolena':  ['gonartroza'],
  'bolest zad':      ['dorzalgie', 'bolest doln casti zad', 'lumbago'],
  'bolest krku':     ['cervikalgie', 'bolest krcni'],
  'ischias':         ['ischiadickou', 'ischiadick'],
  'lumbago':         ['lumbago'],
  'pateve plotenky': ['meziobratlov'],
  'osteoporoza':     ['osteoporoza'],
  'fibromyalgie':    ['fibromyalgie'],
  'meniskus':        ['vnitrni porucha kolena'],
  'rameno':          ['rotatorove manzety', 'ramenniho'],

  // Močová
  'ledvinovy kamen': ['kamen ledviny', 'nefrolitiza'],
  'ledviny':         ['chronicka nemoc ledvin', 'selhani ledvin'],
  'imc':             ['infekce mocoveho', 'mocoveho ustroj'],
  'cystitida':       ['cystitida', 'mocoveho mechyr'],
  'zanet mocaku':    ['cystitida', 'mocoveho mechyr'],
  'prostata':        ['prostaty', 'hyperplazie prostaty'],
  'bph':             ['hyperplazie prostaty'],

  // Gynekologie
  'menopauza':       ['menopauzalni', 'klimakter'],
  'klimakterium':    ['menopauzalni', 'klimakter'],
  'vaginoza':        ['vaginitida'],
  'mykoza':          ['kandidoza'],
  'kvasinky':        ['kandidoza'],

  // Úrazy
  'fraktura':        ['zlomenina'],
  'podvrtnuti':      ['podvrtnuti', 'distorze'],
  'vymknuti':        ['vymknuti'],
  'otres':           ['otres mozku', 'otras'],
  'popalenina':      ['popalenina'],
  'rna':             ['rana', 'poraneni'],

  // Příznaky
  'horecka':         ['horecka', 'febrilie'],
  'mdloba':          ['synkopa', 'kolaps'],
  'kolaps':          ['synkopa', 'kolaps'],
  'otok':            ['edem'],
  'edem':            ['edem'],
  'unava':           ['malatnost', 'unava'],
  'bolest bricha':   ['bolest bricha'],
  'bolest hrudi':    ['bolest hrudi', 'bolest na hrudi'],
  'bolest na hrudi': ['bolest hrudi', 'bolest na hrudi'],

  // Zkratky odborné
  'aim':             ['akutni infarkt myokardu'],
  'stemi':           ['infarkt myokardu'],
  'nstemi':          ['subendokardialni infarkt'],
  'ckd':             ['chronicka nemoc ledvin'],
  'aki':             ['akutni selhani ledvin'],
  'pe':              ['plicni embolie'],
  'dvt':             ['hlubokou zilni'],
};

// Build reverse index: medical term chunks → laický term list (for highlight)
export const REVERSE_SYNONYMS = {};
for (const [laic, medicals] of Object.entries(SYNONYMS)) {
  medicals.forEach(med => {
    if (!REVERSE_SYNONYMS[med]) REVERSE_SYNONYMS[med] = [];
    REVERSE_SYNONYMS[med].push(laic);
  });
}

/**
 * Rozšíří dotaz o oficiální synonyma.
 * 'vysoky tlak' → ['vysoky tlak', 'hypertenze', 'hypertenzni']
 * 
 * Delší shody mají prioritu: pokud matchne dvojslovná fráze,
 * samostatná slova z ní se už nezkoušejí (aby 'vysoky krevni tlak'
 * nenahodilo také expanzi pro samotné 'krevni tlak' → hypotenze).
 */
export function expandQuery(normalizedQuery) {
  const expansions = new Set([normalizedQuery]);
  const tokens = normalizedQuery.split(' ');
  const matchedSpans = [];  // [startIdx, endIdx] pro tokeny které už byly součástí delší shody
  
  // 1) Celá fráze (nejsilnější shoda)
  if (SYNONYMS[normalizedQuery]) {
    SYNONYMS[normalizedQuery].forEach(s => expansions.add(s));
    return [...expansions];  // celá shoda, nic dalšího nepotřeba
  }
  
  // 2) Trojslovné fráze
  for (let i = 0; i < tokens.length - 2; i++) {
    const triple = tokens.slice(i, i + 3).join(' ');
    if (SYNONYMS[triple]) {
      SYNONYMS[triple].forEach(s => expansions.add(s));
      matchedSpans.push([i, i + 2]);
    }
  }
  
  // 3) Dvojslovné fráze (jen pokud nejsou uvnitř trojslovné)
  for (let i = 0; i < tokens.length - 1; i++) {
    if (matchedSpans.some(([s, e]) => i >= s && i + 1 <= e)) continue;
    const pair = tokens[i] + ' ' + tokens[i + 1];
    if (SYNONYMS[pair]) {
      SYNONYMS[pair].forEach(s => expansions.add(s));
      matchedSpans.push([i, i + 1]);
    }
  }
  
  // 4) Jednotlivé tokeny (jen pokud nejsou v žádné vícetoken-shodě)
  tokens.forEach((tok, i) => {
    if (matchedSpans.some(([s, e]) => i >= s && i <= e)) return;
    if (SYNONYMS[tok]) {
      SYNONYMS[tok].forEach(s => expansions.add(s));
    }
  });
  
  return [...expansions];
}
