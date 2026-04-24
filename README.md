# MKN-10 · Chytrý vyhledávač diagnóz

Moderní alternativa k mknn.cz s **AI sémantickým vyhledáváním**, kompletní českou databází (38 769 kódů), PWA offline režimem a nulovými provozními náklady.

## ✨ Klíčové funkce

- 🔍 **Hybridní vyhledávání** — rychlý fuzzy fulltext + AI sémantické hledání přes Claude (BYOK)
- 🏥 **Kompletní MKN-10-CZ** — oficiální číselník ÚZIS, verze 2025, všech 22 kapitol
- 📚 **Slovník synonym** — rozumí "mrtvice", "cukrovka", "vysoký tlak", "šedý zákal", "hemeroidy"…
- 🌳 **Hierarchický procházeč** — kapitoly → bloky → kódy → podkódy
- ⭐ **Oblíbené + historie** — uložené lokálně v prohlížeči
- 📤 **Export do CSV** — vyhledávání i oblíbené
- 📱 **PWA** — funguje offline (kromě AI režimu)
- 🌗 **Světlý / tmavý režim** — auto-detekce
- 🔐 **BYOK (Bring Your Own Key)** — 0 Kč náklady na provoz

## 🚀 Rychlé nasazení na Cloudflare Pages (zdarma)

**Požadavky:** GitHub/GitLab účet, vlastní doména (volitelné).

### 1. Nahrajte na GitHub

```bash
cd mkn-search
git init
git add .
git commit -m "Initial commit"
gh repo create mkn-search --public --source=. --push
```

### 2. Připojte k Cloudflare Pages

1. Zaregistrujte se na [dash.cloudflare.com](https://dash.cloudflare.com) (zdarma)
2. **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. Vyberte repozitář `mkn-search`
4. Build settings:
   - **Framework preset:** None
   - **Build command:** (nechte prázdné)
   - **Build output directory:** `/`
5. **Deploy**

Za ~30 vteřin běží na `https://mkn-search.pages.dev`.

### 3. Vlastní doména

1. V Pages projektu → **Custom domains** → **Set up a custom domain**
2. Zadejte vaši doménu (např. `mkn.vase-domena.cz`)
3. Přidejte CNAME záznam u vašeho DNS providera podle instrukcí
4. HTTPS certifikát se vygeneruje automaticky do ~5 min

## 💰 Náklady

| Položka | Cena |
|---------|------|
| Hosting (Cloudflare Pages) | **0 Kč** (neomezený provoz) |
| Doména `.pages.dev` | **0 Kč** |
| Vlastní doména `.cz` | ~200 Kč/rok (volitelné) |
| AI vyhledávání (na uživatele) | uživatel platí vlastní klíč |
| **Celkem pro vás** | **0 Kč / měsíc** |

## 🤖 Jak funguje BYOK AI (Bring Your Own Key)

Uživatelé si zadají svůj vlastní Anthropic API klíč v nastavení. Klíč se ukládá pouze do `localStorage` jejich prohlížeče — nikdy neodchází na váš server.

**Pro uživatele:**
1. Zaregistruje se na [console.anthropic.com](https://console.anthropic.com/)
2. Dostane **$5 kreditu zdarma** (~100 000 dotazů s Haiku)
3. Vytvoří API klíč, vloží do nastavení vaší aplikace
4. AI vyhledávání funguje

Volání směřuje přímo z prohlížeče na `api.anthropic.com` s hlavičkou `anthropic-dangerous-direct-browser-access: true`, kterou Anthropic oficiálně podporuje právě pro BYOK aplikace.

## 📂 Struktura projektu

```
mkn-search/
├── index.html            # Hlavní HTML (SPA)
├── styles.css            # Design tokens, light/dark, responzivní
├── app.js                # Aplikační logika (ES modul)
├── synonyms.js           # Slovník českých laických synonym
├── sw.js                 # Service Worker (PWA offline cache)
├── manifest.webmanifest  # PWA manifest
├── robots.txt            # SEO
├── _headers              # Cloudflare Pages: CORS, cache, security
├── data/
│   ├── mkn10-meta.json     # Metadata + kapitoly (2 KB)
│   ├── mkn10-core.json     # Kódy kromě XX (~1 MB, gz 156 KB)
│   └── mkn10-external.json # Kapitola XX – vnější příčiny (lazy, 3.5 MB)
└── README.md
```

## 🛠️ Lokální vývoj

```bash
cd mkn-search
python3 -m http.server 8000
# http://localhost:8000
```

Pozn.: AI vyhledávání funguje i lokálně (uživatel si zadá svůj klíč). PWA funguje pouze na HTTPS — lokálně test bez PWA.

## 🔄 Aktualizace číselníku

ÚZIS publikuje aktualizace cca 1× ročně. Postup:

```bash
# Stáhnout nový CSV z https://www.nzip.cz/data/2479-ciselnik-mkn-10-cz-otevrena-data
python3 parse_mkn.py        # Vygeneruje nové JSON soubory
# Zvyšte VERSION v sw.js (např. v1.0.0 → v1.1.0) aby se cache vyprázdnila
git commit -am "Update MKN-10 to $(date +%Y-%m-%d)"
git push
# Cloudflare Pages automaticky nasadí novou verzi
```

## 🎨 Design

- **Barevná paleta:** warm cream + deep teal + coral accenty (klinicky důvěryhodné, ne sterilní)
- **Typografie:** Instrument Serif (display) + Inter Tight (body) + JetBrains Mono (kódy)
- **Responzivita:** mobile-first od 360px
- **Přístupnost:** WCAG AA kontrast, `prefers-reduced-motion`, focus states, sémantické HTML, `lang="cs"`
- **Klávesové zkratky:** `/` zaostří vyhledávání, `Esc` zavře modální okna / vyčistí dotaz

## 📊 Data & licence

- **Zdroj:** ÚZIS ČR, Číselník MKN-10-CZ
- **Licence dat:** CC BY 4.0 (citace vyžadována)
- **Verze:** 2025-01-01
- **Citace:** *Zvolský M., Medková L., Daňková Š., Jochcová M., Vičar M., Komenda M., Dušek L. Číselník MKN-10-CZ (česká verze 10. revize Mezinárodní klasifikace nemocí). Národní zdravotnický informační portál, 2025.*

## ⚠️ Disclaimer

Aplikace je pomocný nástroj. AI výstupy mohou být nepřesné. Vždy ověřte kód proti oficiálnímu zdroji [mkn10.uzis.cz](https://mkn10.uzis.cz/) před použitím v klinické dokumentaci.

## 📝 Licence

Kód: MIT. Data: CC BY 4.0 (ÚZIS).
