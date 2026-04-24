/* ============================================================
   MKN-10 Search · Production app
   Features: full dataset load, fuzzy + semantic search, history,
             favorites, chapter browser, export, BYOK AI, PWA
   ============================================================ */

import { SYNONYMS, expandQuery } from './synonyms.js';

// ============================================================
// CONFIG & STORAGE
// ============================================================
const CONFIG = {
  DATA_META_URL:     './data/mkn10-meta.json',
  DATA_CORE_URL:     './data/mkn10-core.json',
  DATA_EXTERNAL_URL: './data/mkn10-external.json',
  HISTORY_MAX:       30,
  API_URL:           'https://api.anthropic.com/v1/messages',
  STORAGE: {
    theme:       'mkn-theme',
    apiKey:      'mkn-api-key',
    model:       'mkn-ai-model',
    history:     'mkn-history',
    favorites:   'mkn-favorites',
    lastMode:    'mkn-last-mode',
  },
};

const storage = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      if (v === null) return fallback;
      try { return JSON.parse(v); } catch { return v; }
    } catch { return fallback; }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    } catch (e) { console.warn('Storage write failed:', e); }
  },
  del(key) { try { localStorage.removeItem(key); } catch {} },
};

// ============================================================
// STATE
// ============================================================
const state = {
  meta: null,
  codes: [],           // all loaded codes (core + external if loaded)
  externalLoaded: false,
  chapterByCode: {},
  codeIndex: {},       // code -> item (for fast lookup)

  mode: storage.get(CONFIG.STORAGE.lastMode) || 'smart',
  query: '',
  currentResults: [],
  currentView: 'empty', // empty | results | loading | noresults | error | browse | history | favs

  // Browse state
  browsePath: [],      // [chapter] or [chapter, group] or [chapter, group, code3]

  // AI
  apiKey: storage.get(CONFIG.STORAGE.apiKey, ''),
  model: storage.get(CONFIG.STORAGE.model, 'claude-haiku-4-5-20251001'),

  history: storage.get(CONFIG.STORAGE.history, []),
  favorites: storage.get(CONFIG.STORAGE.favorites, []),
};

// ============================================================
// DOM
// ============================================================
const $  = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const el = {
  input:        $('#searchInput'),
  searchBtn:    $('#searchBtn'),
  clearBtn:     $('#clearBtn'),
  modeBtns:     $$('.mode-btn'),
  hintSmart:    $('.hint-smart'),
  hintFast:     $('.hint-fast'),
  chips:        $$('.chip'),
  aiStatus:     $('#aiStatus'),
  aiDot:        $('#aiDot'),
  aiStatusText: $('#aiStatusText'),
  configAiBtn:  $('#configAiBtn'),

  stateEmpty:   $('#stateEmpty'),
  stateLoad:    $('#stateLoading'),
  stateRes:     $('#stateResults'),
  stateNone:    $('#stateNoResults'),
  stateError:   $('#stateError'),
  stateBrowse:  $('#stateBrowse'),
  stateHistory: $('#stateHistory'),
  stateFavs:    $('#stateFavs'),

  resultsList:  $('#resultsList'),
  resultsMeta:  $('#resultsMeta'),
  resultsTitle: $('#resultsTitle'),
  aiReason:     $('#aiReasoning'),
  aiReasonTxt:  $('#aiReasoningText'),
  exportResBtn: $('#exportResultsBtn'),
  loadingTxt:   $('#loadingText'),
  errorTitle:   $('#errorTitle'),
  errorText:    $('#errorText'),
  errorRetry:   $('#errorRetryBtn'),

  chaptersGrid: $('#chaptersGrid'),
  codeCountFeature: $('#codeCountFeature'),
  dataStatus:   $('#dataStatus'),

  browseBack:   $('#browseBack'),
  browseCrumb:  $('#browseBreadcrumb'),
  browseContent:$('#browseContent'),

  historyList:  $('#historyList'),
  historyMeta:  $('#historyMeta'),
  historyBadge: $('#historyBadge'),
  clearHistBtn: $('#clearHistoryBtn'),

  favsList:     $('#favsList'),
  favsMeta:     $('#favsMeta'),
  favsBadge:    $('#favsBadge'),
  exportFavsBtn:$('#exportFavsBtn'),

  themeToggle:  $('#themeToggle'),
  browseBtn:    $('#browseBtn'),
  historyBtn:   $('#historyBtn'),
  favsBtn:      $('#favsBtn'),
  settingsBtn:  $('#settingsBtn'),
  brandLink:    $('#brandLink'),
  aboutLink:    $('#aboutLink'),

  modal:        $('#detailModal'),
  modalBody:    $('#modalBody'),
  settingsModal:$('#settingsModal'),
  aboutModal:   $('#aboutModal'),

  apiKeyInput:  $('#apiKeyInput'),
  apiKeyToggle: $('#apiKeyToggle'),
  saveSettings: $('#saveSettingsBtn'),
  testApiBtn:   $('#testApiBtn'),
  clearKeyBtn:  $('#clearKeyBtn'),
  settingsStatus: $('#settingsStatus'),

  toast:        $('#toast'),
};

// ============================================================
// UTILS
// ============================================================
function normalize(s) {
  return s.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = String(s ?? '');
  return d.innerHTML;
}

function pluralCz(n, one, few, many) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

function formatRelativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'právě teď';
  if (min < 60) return `před ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `před ${hr} h`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `před ${days} ${pluralCz(days, 'dnem', 'dny', 'dny')}`;
  return new Date(iso).toLocaleDateString('cs-CZ');
}

function showToast(msg, kind = '', duration = 2500) {
  el.toast.textContent = msg;
  el.toast.className = 'toast' + (kind ? ' ' + kind : '');
  el.toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.toast.hidden = true; }, duration);
}

function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  // Fallback
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
  return Promise.resolve();
}

function downloadFile(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
}

// ============================================================
// DATA LOADING
// ============================================================
async function loadData() {
  try {
    el.dataStatus.textContent = 'Načítám číselník…';
    const [meta, core] = await Promise.all([
      fetch(CONFIG.DATA_META_URL).then(r => r.json()),
      fetch(CONFIG.DATA_CORE_URL).then(r => r.json()),
    ]);
    state.meta = meta;
    state.chapterByCode = Object.fromEntries(meta.chapters.map(ch => [ch.code, ch]));
    state.codes = core.codes;
    state.codes.forEach(c => { state.codeIndex[c.c] = c; });

    el.codeCountFeature.textContent = new Intl.NumberFormat('cs-CZ').format(meta.counts.core) + '+';
    el.dataStatus.innerHTML = `Databáze načtena · <strong>${meta.counts.core.toLocaleString('cs-CZ')}</strong> kódů · verze ${meta.version}`;

    renderChaptersGrid();
    return true;
  } catch (err) {
    console.error('Data load failed:', err);
    el.dataStatus.innerHTML = '<span style="color:var(--danger)">Chyba načítání databáze</span>';
    showToast('Nepodařilo se načíst databázi MKN-10', 'error', 4000);
    return false;
  }
}

async function loadExternalData() {
  if (state.externalLoaded) return;
  try {
    const ext = await fetch(CONFIG.DATA_EXTERNAL_URL).then(r => r.json());
    ext.codes.forEach(c => {
      state.codes.push(c);
      state.codeIndex[c.c] = c;
    });
    state.externalLoaded = true;
  } catch (err) {
    console.warn('External causes load failed:', err);
  }
}

// ============================================================
// FUZZY SEARCH
// ============================================================
function fuzzySearch(query, limit = 40) {
  const q = normalize(query);
  if (!q) return [];
  const tokens = q.split(' ').filter(t => t.length >= 2);
  const isCodeQuery = /^[a-z][0-9]/i.test(query.trim());
  const qCompact = q.replace(/\s/g, '');

  // Expand query with synonyms (laické → oficiální termíny)
  const expansions = expandQuery(q);
  const allTokens = new Set(tokens);
  expansions.forEach(exp => {
    exp.split(' ').forEach(t => {
      if (t.length >= 2) allTokens.add(t);
    });
  });
  const expansionPhrases = expansions.filter(e => e !== q);  // alternative phrases to try

  const scored = state.codes.map(item => {
    const codeN = normalize(item.c);
    const codeCompact = codeN.replace(/\./g, '');
    const nameN = normalize(item.n);
    const hay = codeN + ' ' + nameN;
    const nameWords = nameN.split(' ');

    let score = 0;

    // CODE matching (highest weight)
    if (codeN === q || codeCompact === qCompact) score += 100;
    if (isCodeQuery && (codeN.startsWith(qCompact) || codeCompact.startsWith(qCompact))) score += 50;

    // Original phrase matching
    if (nameN.includes(q)) score += 15;
    if (nameN.startsWith(q)) score += 20;

    // Synonym expansion phrase matching
    expansionPhrases.forEach(phrase => {
      if (nameN.includes(phrase)) score += 18;        // near as strong as original
      if (nameN.startsWith(phrase)) score += 22;
    });

    // Token-level matching (including synonym tokens)
    allTokens.forEach(t => {
      if (codeCompact.includes(t) && t.length >= 2) score += 6;
      if (nameWords.includes(t)) score += 12;
      else if (nameN.includes(t)) score += 6;
      // partial stem (4+ chars) — důležité pro češtinu (deprese → depresivni)
      if (t.length >= 4) {
        // Check for stem match: take first N chars and see if any word starts with it
        const stem = t.slice(0, Math.min(t.length, 5));
        if (stem.length >= 4) {
          for (const word of nameWords) {
            if (word.startsWith(stem) && word !== t) { score += 8; break; }
          }
        }
      }
    });

    // Bonus: prefer common/default codes
    if (score > 0) {
      // .9 NS versions and bare 3-char codes (primary categories)
      if (/\.9$/.test(item.c) || /^[A-Z][0-9]{2}$/.test(item.c)) score += 2;
      // Shorter names typically = more general/common concept
      if (nameWords.length <= 4) score += 0.5;
      // Penalize 5-char codes slightly (too specific by default)
      if (item.c.length >= 6) score -= 0.3;
    }

    return { item, score };
  }).filter(x => x.score > 0);

  scored.sort((a, b) => b.score - a.score);
  const max = scored[0]?.score || 1;
  return scored.slice(0, limit).map(({ item, score }) => ({
    ...item,
    _score: Math.min(1, score / Math.max(max, 10)),
  }));
}

// ============================================================
// SEMANTIC SEARCH (Claude API, BYOK)
// ============================================================
async function semanticSearch(query) {
  if (!state.apiKey) {
    throw new Error('MISSING_KEY');
  }

  // Get fuzzy candidates (top 80)
  const fuzzyCandidates = fuzzySearch(query, 80);
  const pool = fuzzyCandidates.length >= 15 ? fuzzyCandidates : fuzzySearch(query, 150);

  const compactList = pool.slice(0, 100).map(c => `${c.c}|${c.n}`).join('\n');

  const systemPrompt = `Jsi lékařský AI asistent. Pomáháš najít správné MKN-10 (ICD-10) kódy podle popisu diagnózy, příznaků nebo klinického stavu v češtině.

Máš seznam kandidátních kódů ve formátu: KOD|NÁZEV.

Úkol:
1. Pochop, co uživatel popisuje (laický jazyk, odborné termíny, popis příznaků).
2. Vyber z kandidátů 3-8 kódů, které nejlépe odpovídají.
3. Vrať VÝHRADNĚ validní JSON (žádný markdown, žádný text před/za):

{
  "reasoning": "Stručné (1-2 věty) česky, co jsi rozpoznal a proč jsi vybral tyto kódy.",
  "results": [
    {"code": "I21.0", "confidence": 0.95},
    {"code": "I20.0", "confidence": 0.7}
  ]
}

Pravidla:
- confidence 0-1, seřaď sestupně
- vybírej POUZE kódy ze seznamu kandidátů
- u nejasných dotazů vrať 2-3 nejpravděpodobnější s nižší confidence`;

  const userPrompt = `Dotaz: "${query}"

Kandidáti:
${compactList}`;

  const response = await fetch(CONFIG.API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': state.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: state.model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const msg = errData.error?.message || `HTTP ${response.status}`;
    if (response.status === 401) throw new Error('INVALID_KEY: ' + msg);
    if (response.status === 429) throw new Error('RATE_LIMIT: ' + msg);
    throw new Error('API_ERROR: ' + msg);
  }

  const data = await response.json();
  const text = data.content?.[0]?.text || '';

  // Parse JSON robustly
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/, '').trim();
  let parsed;
  try { parsed = JSON.parse(cleaned); }
  catch {
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('PARSE_ERROR');
    parsed = JSON.parse(m[0]);
  }

  return {
    results: parsed.results || [],
    reasoning: parsed.reasoning || null,
    usage: data.usage || null,
  };
}

// ============================================================
// SEARCH ROUTER
// ============================================================
async function doSearch(opts = {}) {
  const q = el.input.value.trim();
  if (!q) { showView('empty'); return; }
  state.query = q;

  if (state.mode === 'fast' || !state.apiKey) {
    const res = fuzzySearch(q, 40);
    renderResults(q, res, null, !state.apiKey && state.mode === 'smart' ? 'AI není nastavena · přepnuto na rychlé hledání' : '');
    if (!opts.skipHistory) addToHistory(q, 'fast');
  } else {
    showView('loading');
    el.loadingTxt.textContent = 'AI analyzuje dotaz…';
    try {
      const { results: aiRaw, reasoning } = await semanticSearch(q);
      const enriched = aiRaw
        .map(r => {
          const found = state.codeIndex[r.code];
          return found ? { ...found, _score: r.confidence || 0.8 } : null;
        })
        .filter(Boolean);

      if (enriched.length === 0) {
        const fb = fuzzySearch(q, 40);
        renderResults(q, fb, null, 'AI nenašla shodu v databázi · zobrazuji fulltext výsledky');
      } else {
        renderResults(q, enriched, reasoning);
      }
      if (!opts.skipHistory) addToHistory(q, 'smart');
    } catch (err) {
      console.error('Semantic search failed:', err);
      const code = String(err.message || '').split(':')[0];
      const fbResults = fuzzySearch(q, 40);

      const messages = {
        INVALID_KEY: 'API klíč není platný. Zkontrolujte ho v nastavení.',
        RATE_LIMIT:  'Překročen limit dotazů. Zkuste za chvíli.',
        MISSING_KEY: 'Nejprve nastavte API klíč (ikona ⚙︎ vpravo nahoře).',
        API_ERROR:   'AI služba je momentálně nedostupná.',
        PARSE_ERROR: 'AI vrátila neplatnou odpověď.',
      };
      const msg = messages[code] || 'AI služba je momentálně nedostupná.';

      if (fbResults.length > 0) {
        renderResults(q, fbResults, null, `${msg} · Zobrazuji fulltext výsledky.`);
        if (!opts.skipHistory) addToHistory(q, 'fast');
      } else {
        el.errorTitle.textContent = 'AI hledání selhalo';
        el.errorText.textContent = msg;
        showView('error');
      }
    }
  }
}

// ============================================================
// RENDERING
// ============================================================
function showView(name) {
  const views = ['empty','loading','results','noresults','error','browse','history','favs'];
  views.forEach(v => {
    const els = {
      empty: el.stateEmpty, loading: el.stateLoad, results: el.stateRes,
      noresults: el.stateNone, error: el.stateError, browse: el.stateBrowse,
      history: el.stateHistory, favs: el.stateFavs,
    };
    els[v].hidden = v !== name;
  });
  state.currentView = name;
  // Export button is only relevant in results view
  if (name !== 'results') el.exportResBtn.hidden = true;
  // Highlight nav icons
  [el.browseBtn, el.historyBtn, el.favsBtn].forEach(b => b.classList.remove('active'));
  if (name === 'browse')  el.browseBtn.classList.add('active');
  if (name === 'history') el.historyBtn.classList.add('active');
  if (name === 'favs')    el.favsBtn.classList.add('active');
}

function renderResults(query, results, reasoning, note = '') {
  if (!results || results.length === 0) {
    showView('noresults');
    return;
  }
  showView('results');
  state.currentResults = results;

  el.resultsTitle.textContent = query ? `Výsledky pro „${query}"` : 'Výsledky';
  const countText = `${results.length} ${pluralCz(results.length, 'kód','kódy','kódů')}`;
  el.resultsMeta.textContent = note ? `${countText} · ${note}` : countText;

  if (reasoning) {
    el.aiReason.hidden = false;
    el.aiReasonTxt.textContent = reasoning;
  } else {
    el.aiReason.hidden = true;
  }

  el.exportResBtn.hidden = false;
  el.resultsList.innerHTML = results.map(r => renderResultItem(r, query)).join('');
  attachResultHandlers(el.resultsList);

  if (window.innerWidth < 768) {
    document.querySelector('.content-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderResultItem(item, query = '') {
  const ch = state.chapterByCode[item.ch];
  const scorePct = Math.round((item._score || 0.8) * 100);
  const isFav = state.favorites.includes(item.c);
  return `
    <li>
      <div class="result-item" data-code="${escapeHtml(item.c)}" tabindex="0" role="button">
        <span class="result-code">${escapeHtml(item.c)}</span>
        <span class="result-body">
          <p class="result-name">${highlight(item.n, query)}</p>
          <span class="result-chapter">${ch ? escapeHtml(ch.name) : ''}</span>
        </span>
        <span class="result-score">
          <span class="score-bar"><span class="score-fill" style="width:${scorePct}%"></span></span>
          <span class="score-label">${scorePct}%</span>
        </span>
        <button type="button" class="fav-toggle ${isFav ? 'active' : ''}" data-fav="${escapeHtml(item.c)}" aria-label="${isFav ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}">
          <svg viewBox="0 0 24 24"><path d="m12 17.3-6.2 3.7 1.6-7.1L2 9.2l7.2-.6L12 2l2.8 6.6 7.2.6-5.4 4.7 1.6 7.1z"/></svg>
        </button>
      </div>
    </li>`;
}

function attachResultHandlers(container) {
  container.querySelectorAll('.result-item').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('.fav-toggle')) return;
      openDetail(el.dataset.code);
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDetail(el.dataset.code);
      }
    });
  });
  container.querySelectorAll('.fav-toggle').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      toggleFavorite(btn.dataset.fav, btn);
    });
  });
}

function highlight(text, query) {
  const safeText = escapeHtml(text);
  if (!query) return safeText;
  const tokens = normalize(query).split(' ').filter(t => t.length >= 3);
  if (tokens.length === 0) return safeText;
  let result = safeText;
  const uniq = [...new Set(tokens)];
  uniq.forEach(tok => {
    const esc = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = esc
      .replace(/a/gi, '[aáàâä]')
      .replace(/e/gi, '[eéěèê]')
      .replace(/i/gi, '[iíìî]')
      .replace(/o/gi, '[oóòôö]')
      .replace(/u/gi, '[uúůùû]')
      .replace(/y/gi, '[yý]')
      .replace(/c/gi, '[cč]')
      .replace(/s/gi, '[sš]')
      .replace(/z/gi, '[zž]')
      .replace(/r/gi, '[rř]')
      .replace(/n/gi, '[nň]')
      .replace(/t/gi, '[tť]')
      .replace(/d/gi, '[dď]');
    try {
      const re = new RegExp(`(${pattern})`, 'gi');
      result = result.replace(re, '<mark>$1</mark>');
    } catch {}
  });
  return result;
}

// ============================================================
// CHAPTER BROWSER
// ============================================================
function renderChaptersGrid() {
  const counts = {};
  state.codes.forEach(c => { counts[c.ch] = (counts[c.ch] || 0) + 1; });

  const html = state.meta.chapters.map(ch => {
    const cnt = counts[ch.code] || 0;
    return `
      <button type="button" class="chapter-item" data-chapter="${ch.code}">
        <span class="chapter-code">${escapeHtml(ch.range)}</span>
        <span class="chapter-label">${escapeHtml(ch.name)}</span>
        <span class="chapter-count">${cnt > 0 ? cnt : '⋯'}</span>
      </button>`;
  }).join('');
  el.chaptersGrid.innerHTML = html;

  el.chaptersGrid.querySelectorAll('.chapter-item').forEach(btn => {
    btn.addEventListener('click', () => browseChapter(btn.dataset.chapter));
  });
}

async function browseChapter(chapterCode) {
  const ch = state.chapterByCode[chapterCode];
  if (!ch) return;

  // Load external data if needed
  if (chapterCode === 'XX' && !state.externalLoaded) {
    showView('loading');
    el.loadingTxt.textContent = 'Načítám externí příčiny…';
    await loadExternalData();
  }

  state.browsePath = [chapterCode];
  renderBrowse();
}

function renderBrowse() {
  showView('browse');
  const [chCode, code3] = state.browsePath;

  // Breadcrumb
  const crumbs = [
    `<button type="button" data-back="root">Kapitoly</button>`,
  ];
  if (chCode) {
    const ch = state.chapterByCode[chCode];
    if (code3) {
      crumbs.push('<span class="sep">/</span>');
      crumbs.push(`<button type="button" data-back="chapter">${escapeHtml(ch.code)} · ${escapeHtml(ch.range)}</button>`);
      crumbs.push('<span class="sep">/</span>');
      crumbs.push(`<span class="current">${escapeHtml(code3)}</span>`);
    } else {
      crumbs.push('<span class="sep">/</span>');
      crumbs.push(`<span class="current">${escapeHtml(ch.code)} · ${escapeHtml(ch.range)}</span>`);
    }
  }
  el.browseCrumb.innerHTML = crumbs.join(' ');
  el.browseCrumb.querySelectorAll('[data-back]').forEach(b => {
    b.addEventListener('click', () => {
      if (b.dataset.back === 'root') { state.browsePath = []; showView('empty'); }
      else if (b.dataset.back === 'chapter') { state.browsePath = [chCode]; renderBrowse(); }
    });
  });

  el.browseBack.hidden = state.browsePath.length === 0;
  el.browseBack.onclick = () => {
    if (state.browsePath.length > 1) { state.browsePath.pop(); renderBrowse(); }
    else { state.browsePath = []; showView('empty'); }
  };

  // Render codes in chapter
  const chapterCodes = state.codes.filter(c => c.ch === chCode);

  if (code3) {
    // Show all sub-codes starting with code3
    const subCodes = chapterCodes.filter(c => c.c.startsWith(code3)).sort((a, b) => a.c.localeCompare(b.c));
    el.browseContent.innerHTML = `
      <ul class="results-list">
        ${subCodes.map(c => renderResultItem(c)).join('')}
      </ul>`;
    attachResultHandlers(el.browseContent);
  } else {
    // Group by 3-letter code
    const groups = new Map();
    chapterCodes.forEach(c => {
      const key = c.c.substring(0, 3);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(c);
    });

    const groupList = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const ch = state.chapterByCode[chCode];
    el.browseContent.innerHTML = `
      <h2 class="section-title" style="margin-bottom:1.5rem">${escapeHtml(ch.name)}</h2>
      <ul class="browse-list" style="background:var(--bg-card);border:1px solid var(--rule-soft);border-radius:var(--radius-md)">
        ${groupList.map(([code3, items]) => {
          // Find the "header" item (the 3-char code itself) or use first
          const header = items.find(i => i.c === code3) || items[0];
          const sub = items.length > 1 ? `<span class="chapter-count">${items.length - 1} dal\u0161\u00edch</span>` : '';
          return `
            <li>
              <button type="button" class="browse-item" data-drill="${escapeHtml(code3)}">
                <span class="result-code">${escapeHtml(code3)}</span>
                <span class="result-body">
                  <p class="result-name">${escapeHtml(header.n)}</p>
                </span>
                ${sub}
                <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            </li>`;
        }).join('')}
      </ul>`;

    el.browseContent.querySelectorAll('[data-drill]').forEach(b => {
      b.addEventListener('click', () => {
        state.browsePath = [chCode, b.dataset.drill];
        renderBrowse();
      });
    });
  }
}

// ============================================================
// HISTORY
// ============================================================
function addToHistory(query, mode) {
  if (!query) return;
  state.history = state.history.filter(h => h.q !== query);
  state.history.unshift({ q: query, m: mode, t: new Date().toISOString() });
  if (state.history.length > CONFIG.HISTORY_MAX) state.history = state.history.slice(0, CONFIG.HISTORY_MAX);
  storage.set(CONFIG.STORAGE.history, state.history);
  updateBadges();
}

function renderHistory() {
  showView('history');
  el.historyMeta.textContent = state.history.length === 0 ? 'Prázdná' : `${state.history.length} ${pluralCz(state.history.length, 'dotaz','dotazy','dotazů')}`;

  if (state.history.length === 0) {
    el.historyList.innerHTML = '<div class="empty-list"><p>Zatím žádná historie. Hledejte v poli výše a dotazy se sem uloží automaticky.</p></div>';
    return;
  }

  el.historyList.innerHTML = state.history.map((h, i) => `
    <li>
      <div class="history-item" data-idx="${i}" tabindex="0" role="button">
        <span class="history-query">${escapeHtml(h.q)}</span>
        <span class="history-mode">${h.m === 'smart' ? '✦ AI' : '⚡ fast'}</span>
        <span class="history-time">${formatRelativeTime(h.t)}</span>
        <button type="button" class="history-delete" data-del="${i}" aria-label="Smazat záznam">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </li>`).join('');

  el.historyList.querySelectorAll('.history-item').forEach(itm => {
    itm.addEventListener('click', e => {
      if (e.target.closest('[data-del]')) return;
      const h = state.history[parseInt(itm.dataset.idx)];
      if (!h) return;
      el.input.value = h.q;
      el.clearBtn.hidden = false;
      setMode(h.m);
      doSearch({ skipHistory: true });
    });
  });
  el.historyList.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const i = parseInt(btn.dataset.del);
      state.history.splice(i, 1);
      storage.set(CONFIG.STORAGE.history, state.history);
      renderHistory();
      updateBadges();
    });
  });
}

// ============================================================
// FAVORITES
// ============================================================
function toggleFavorite(code, btnEl) {
  const idx = state.favorites.indexOf(code);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    btnEl?.classList.remove('active');
    showToast('Odebráno z oblíbených');
  } else {
    state.favorites.unshift(code);
    btnEl?.classList.add('active');
    showToast('Přidáno do oblíbených', 'ok');
  }
  storage.set(CONFIG.STORAGE.favorites, state.favorites);
  updateBadges();
}

function renderFavs() {
  showView('favs');
  el.favsMeta.textContent = state.favorites.length === 0 ? 'Prázdné' : `${state.favorites.length} ${pluralCz(state.favorites.length, 'kód','kódy','kódů')}`;

  if (state.favorites.length === 0) {
    el.favsList.innerHTML = '<div class="empty-list"><p>Zatím žádné oblíbené. U každého výsledku klikněte na ★, ať se sem uloží.</p></div>';
    el.exportFavsBtn.hidden = true;
    return;
  }
  el.exportFavsBtn.hidden = false;

  const items = state.favorites.map(c => state.codeIndex[c]).filter(Boolean);
  el.favsList.innerHTML = items.map(r => renderResultItem({ ...r, _score: 1 })).join('');
  attachResultHandlers(el.favsList);
}

function updateBadges() {
  const h = state.history.length;
  const f = state.favorites.length;
  el.historyBadge.hidden = h === 0;
  el.historyBadge.textContent = h > 99 ? '99+' : h;
  el.favsBadge.hidden = f === 0;
  el.favsBadge.textContent = f > 99 ? '99+' : f;
}

// ============================================================
// DETAIL MODAL
// ============================================================
function openDetail(code) {
  const item = state.codeIndex[code];
  if (!item) return;
  const ch = state.chapterByCode[item.ch];
  const uzisUrl = `https://mkn10.uzis.cz/prohlizec/${encodeURIComponent(item.c)}`;
  const isFav = state.favorites.includes(item.c);

  el.modalBody.innerHTML = `
    <span class="modal-code">${escapeHtml(item.c)}</span>
    <h3 class="modal-title" id="modalTitle">${escapeHtml(item.n)}</h3>
    ${ch ? `
      <div class="modal-section">
        <h4>Kapitola</h4>
        <p><strong>${escapeHtml(ch.code)} · ${escapeHtml(ch.range)}</strong><br />${escapeHtml(ch.name)}</p>
      </div>` : ''}
    <div class="modal-section">
      <h4>Rychlé akce</h4>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn-primary" id="modalCopyCode">Kopírovat kód</button>
      <button type="button" class="btn-ghost" id="modalCopyCodeName">Kopírovat kód + název</button>
      <button type="button" class="btn-ghost" id="modalToggleFav">
        ${isFav ? '★ Odebrat z oblíbených' : '☆ Přidat do oblíbených'}
      </button>
    </div>
    <a class="modal-link" href="${uzisUrl}" target="_blank" rel="noopener">
      Otevřít v ÚZIS prohlížeči
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="14" height="14"><path d="M7 17 17 7M7 7h10v10"/></svg>
    </a>
  `;
  el.modal.hidden = false;
  document.body.style.overflow = 'hidden';

  $('#modalCopyCode')?.addEventListener('click', () => {
    copyToClipboard(item.c).then(() => showToast(`Zkopírováno: ${item.c}`, 'ok'));
  });
  $('#modalCopyCodeName')?.addEventListener('click', () => {
    copyToClipboard(`${item.c} — ${item.n}`).then(() => showToast('Zkopírováno', 'ok'));
  });
  $('#modalToggleFav')?.addEventListener('click', () => {
    toggleFavorite(item.c);
    // Re-render result item if visible
    document.querySelectorAll(`.fav-toggle[data-fav="${CSS.escape(item.c)}"]`).forEach(b => {
      const isNowFav = state.favorites.includes(item.c);
      b.classList.toggle('active', isNowFav);
    });
    closeModal(el.modal);
  });
}

function closeModal(modal) {
  modal.hidden = true;
  if ([el.modal, el.settingsModal, el.aboutModal].every(m => m.hidden)) {
    document.body.style.overflow = '';
  }
}
[el.modal, el.settingsModal, el.aboutModal].forEach(m => {
  m.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', () => closeModal(m)));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!el.modal.hidden) closeModal(el.modal);
    else if (!el.settingsModal.hidden) closeModal(el.settingsModal);
    else if (!el.aboutModal.hidden) closeModal(el.aboutModal);
  }
});

// ============================================================
// SETTINGS / BYOK
// ============================================================
function openSettings() {
  el.apiKeyInput.value = state.apiKey || '';
  el.apiKeyInput.type = 'password';
  document.querySelectorAll('input[name="model"]').forEach(r => {
    r.checked = r.value === state.model;
  });
  el.settingsStatus.hidden = true;
  el.settingsModal.hidden = false;
  document.body.style.overflow = 'hidden';
}

el.apiKeyToggle.addEventListener('click', () => {
  el.apiKeyInput.type = el.apiKeyInput.type === 'password' ? 'text' : 'password';
});

el.saveSettings.addEventListener('click', () => {
  const key = el.apiKeyInput.value.trim();
  const model = document.querySelector('input[name="model"]:checked')?.value || state.model;
  state.apiKey = key;
  state.model = model;
  if (key) storage.set(CONFIG.STORAGE.apiKey, key);
  else storage.del(CONFIG.STORAGE.apiKey);
  storage.set(CONFIG.STORAGE.model, model);
  updateAiStatus();
  el.settingsStatus.textContent = '✓ Nastavení uloženo';
  el.settingsStatus.className = 'settings-status ok';
  el.settingsStatus.hidden = false;
  setTimeout(() => closeModal(el.settingsModal), 1000);
});

el.clearKeyBtn.addEventListener('click', () => {
  if (!confirm('Opravdu odstranit uložený API klíč?')) return;
  state.apiKey = '';
  storage.del(CONFIG.STORAGE.apiKey);
  el.apiKeyInput.value = '';
  updateAiStatus();
  el.settingsStatus.textContent = '✓ Klíč odstraněn';
  el.settingsStatus.className = 'settings-status ok';
  el.settingsStatus.hidden = false;
});

el.testApiBtn.addEventListener('click', async () => {
  const key = el.apiKeyInput.value.trim();
  if (!key) {
    el.settingsStatus.textContent = 'Nejprve zadejte API klíč';
    el.settingsStatus.className = 'settings-status err';
    el.settingsStatus.hidden = false;
    return;
  }
  el.testApiBtn.disabled = true;
  el.settingsStatus.textContent = 'Testuji spojení…';
  el.settingsStatus.className = 'settings-status';
  el.settingsStatus.hidden = false;

  try {
    const model = document.querySelector('input[name="model"]:checked')?.value || state.model;
    const resp = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'OK' }],
      }),
    });
    if (resp.ok) {
      el.settingsStatus.textContent = '✓ Spojení funguje! Klíč je platný.';
      el.settingsStatus.className = 'settings-status ok';
    } else {
      const err = await resp.json().catch(() => ({}));
      el.settingsStatus.textContent = `✗ ${resp.status === 401 ? 'Klíč není platný' : (err.error?.message || 'Chyba')}`;
      el.settingsStatus.className = 'settings-status err';
    }
  } catch (err) {
    el.settingsStatus.textContent = '✗ ' + (err.message || 'Chyba sítě');
    el.settingsStatus.className = 'settings-status err';
  } finally {
    el.testApiBtn.disabled = false;
  }
});

function updateAiStatus() {
  if (state.apiKey) {
    el.aiStatus.className = 'ai-status ready';
    el.aiStatusText.textContent = 'AI připravena';
    el.configAiBtn.textContent = 'změnit';
  } else {
    el.aiStatus.className = 'ai-status';
    el.aiStatusText.textContent = 'AI nenakonfigurována';
    el.configAiBtn.textContent = 'nastavit';
  }
}

// ============================================================
// EXPORT
// ============================================================
function exportItems(items, filename) {
  const lines = ['kod;nazev;kapitola'];
  items.forEach(c => {
    const ch = state.chapterByCode[c.ch];
    lines.push(`${c.c};"${c.n.replace(/"/g, '""')}";${ch ? ch.code : ''}`);
  });
  downloadFile(filename, lines.join('\n'), 'text/csv');
  showToast(`Staženo: ${filename}`, 'ok');
}

el.exportResBtn.addEventListener('click', () => {
  if (state.currentResults.length === 0) return;
  exportItems(state.currentResults, `mkn10-vyhledani-${Date.now()}.csv`);
});

el.exportFavsBtn.addEventListener('click', () => {
  const items = state.favorites.map(c => state.codeIndex[c]).filter(Boolean);
  if (items.length === 0) return;
  exportItems(items, `mkn10-oblibene-${Date.now()}.csv`);
});

// ============================================================
// MODE SWITCHING
// ============================================================
el.modeBtns.forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
function setMode(mode) {
  state.mode = mode;
  storage.set(CONFIG.STORAGE.lastMode, mode);
  el.modeBtns.forEach(b => {
    const active = b.dataset.mode === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  el.hintSmart.hidden = mode !== 'smart';
  el.hintFast.hidden  = mode !== 'fast';
  el.input.placeholder = mode === 'smart'
    ? 'např. bolest na hrudi vyzařující do levé ruky…'
    : 'např. I21, infarkt, diabetes…';
}

// ============================================================
// INPUT HANDLERS
// ============================================================
let debounceTimer;
el.input.addEventListener('input', () => {
  const v = el.input.value;
  el.clearBtn.hidden = v.length === 0;
  if (state.mode === 'fast') {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => doSearch(), 150);
  } else if (v.trim() === '' && state.query !== '') {
    state.query = '';
    showView('empty');
  }
});
el.input.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); doSearch(); }
  if (e.key === 'Escape') { el.input.value = ''; el.clearBtn.hidden = true; showView('empty'); state.query=''; }
});
el.clearBtn.addEventListener('click', () => {
  el.input.value = '';
  el.clearBtn.hidden = true;
  el.input.focus();
  showView('empty');
  state.query = '';
});
el.searchBtn.addEventListener('click', () => doSearch());
el.errorRetry.addEventListener('click', () => doSearch());

el.chips.forEach(chip => {
  chip.addEventListener('click', () => {
    el.input.value = chip.dataset.example;
    el.clearBtn.hidden = false;
    if (/^[A-Z][0-9]/i.test(chip.dataset.example)) setMode('fast');
    else setMode('smart');
    doSearch();
  });
});

// ============================================================
// NAVIGATION
// ============================================================
el.brandLink.addEventListener('click', e => {
  e.preventDefault();
  el.input.value = ''; el.clearBtn.hidden = true; state.query = '';
  state.browsePath = [];
  showView('empty');
});
el.browseBtn.addEventListener('click', () => {
  state.browsePath = [];
  showView('empty');
  document.querySelector('.chapters')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
el.historyBtn.addEventListener('click', renderHistory);
el.favsBtn.addEventListener('click', renderFavs);
el.settingsBtn.addEventListener('click', openSettings);
el.configAiBtn.addEventListener('click', openSettings);
el.aboutLink.addEventListener('click', e => {
  e.preventDefault();
  el.aboutModal.hidden = false;
  document.body.style.overflow = 'hidden';
});

el.clearHistBtn.addEventListener('click', () => {
  if (!confirm('Opravdu vymazat veškerou historii?')) return;
  state.history = [];
  storage.del(CONFIG.STORAGE.history);
  updateBadges();
  renderHistory();
});

// Keyboard shortcut: `/` to focus search
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== el.input &&
      el.modal.hidden && el.settingsModal.hidden && el.aboutModal.hidden) {
    e.preventDefault();
    el.input.focus();
  }
});

// ============================================================
// THEME
// ============================================================
(function initTheme() {
  const saved = storage.get(CONFIG.STORAGE.theme);
  const preferred = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', preferred);
  el.themeToggle.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    storage.set(CONFIG.STORAGE.theme, next);
  });
})();

// ============================================================
// SERVICE WORKER (PWA)
// ============================================================
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('SW registration failed:', err));
  });
}

// ============================================================
// INIT
// ============================================================
async function init() {
  setMode(state.mode);
  showView('empty');
  updateAiStatus();
  updateBadges();
  await loadData();
}

init();
