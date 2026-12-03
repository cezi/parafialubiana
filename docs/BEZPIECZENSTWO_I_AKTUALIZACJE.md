# Bezpieczeństwo i aktualizacje

**Ustalone:** 2026-12-03 · **Dotyczy:** repozytorium `cezi/parafialubiana`, konto Cloudflare, panel treści

## 1. Aktualizacje zależności

| Co | Jak aktualizujemy |
|---|---|
| Zależności npm (strona Astro, Worker panelu `workers/cms`, później Worker push) | **Dependabot** ([.github/dependabot.yml](../.github/dependabot.yml)): w poniedziałki 5:00 otwiera PR; drobne wersje w jednej paczce; CI sprawdza build i testy |
| **Sveltia CMS** | instalowana z npm i budowana razem ze stroną (nie z unpkg) — obejmuje ją Dependabot, a `/admin/` nie zależy od zewnętrznego CDN (łatwiejsza CSP) |
| **Sveltia CMS Additions** (Worker `parafialubiana-cms`) | Dependabot → scalenie → wdrożenie przez GitHub Actions. Komunikat „nowa wersja” w Administration to tylko przypomnienie |
| Akcje GitHub w workflow | Dependabot (osobna grupa) |

**Wstrzymanie (cooldown):** nowe wydania trafiają do PR po 3 dniach, wersje główne (np. 5 → 6) po 14 dniach — Sveltia wydaje bardzo często (13 wersji w 9 dni na przełomie XI/XII 2026), a błędy w świeżych wydaniach zwykle są poprawiane w ciągu dni.

**Zasady scalania:**
- **łatki bezpieczeństwa** (Dependabot security updates) — od razu, po zielonym CI;
- **drobne wersje** (minor/patch) — raz w tygodniu, paczką, po zielonym CI;
- **wersje główne** — po przeczytaniu informacji o wydaniu i ręcznym teście panelu (logowanie, zapis wpisu, upload zdjęcia).

Wersje są przypięte dokładnie (bez `^`), pliki `package-lock.json` są w repo.

**Kto:** do odbioru — wykonawca; po odbiorze — w ramach gwarancji (12 mies.) i ewentualnej umowy opieki technicznej.

## 2. Bezpieczeństwo repozytorium

| Zabezpieczenie | Stan |
|---|---|
| Skanowanie sekretów + blokada wypychania sekretów (push protection) | ✅ |
| Alerty Dependabota i automatyczne łatki bezpieczeństwa | ✅ 2026-12-03 |
| Analiza kodu CodeQL (domyślna konfiguracja: JS/TS, workflow) | ✅ 2026-12-03 |
| Prywatne zgłaszanie podatności + [SECURITY.md](../SECURITY.md) | ✅ 2026-12-03 |
| Ruleset `main`: bez usuwania i force push (bez wymogu PR — panel i bot zapisują bezpośrednio) | ✅ E0-2 |
| Ruleset tagów: bez usuwania, nadpisywania i zmian | ✅ E0-2 |
| GitHub App panelu zainstalowana tylko na tym repozytorium | ✅ E0-5 |
| MFA na kontach GitHub i Cloudflare właściciela | ✅ potwierdzone 2026-12-03 |
| Token wdrożeniowy Cloudflare (`parafialubiana-ci-deploy`) w środowisku GitHub `production` (dostępny tylko z `main`) | ✅ E1-5 |
| Minimalne uprawnienia (`permissions:`) w każdym workflow | ✅ od E1-1 (`ci.yml`: tylko odczyt, checkout bez zapisanych poświadczeń) |
| Content Security Policy i nagłówki bezpieczeństwa strony (`public/_headers`), test braku stylów/skryptów inline w CI | ✅ E1-5 |
| Content Security Policy dla `/admin/` (Sveltia) | ⏳ E2-2 |
| Wdrożenie tylko po zielonym CI na `main` (`deploy.yml` uruchamiany przez `workflow_run`) | ✅ E1-5 |

## 3. Sekrety

| Sekret | Gdzie |
|---|---|
| Token Cloudflare do pracy lokalnej (`parafialubiana-dev-wrangler`) | `.env` w katalogu repo (w `.gitignore`); data ważności — sprawdzić w panelu Cloudflare (My Profile → API Tokens); wymienić po Etapie 4 |
| `ADMIN_SECRET` panelu (Additions) | tylko menedżer haseł właściciela |
| Klucze VAPID (Web Push, produkcja) | Cloudflare Secrets Workera push (E4-1) |
| Token wdrożeniowy CI (`parafialubiana-ci-deploy`, Workers Scripts: Edit) | GitHub → środowisko `production` → sekret `CLOUDFLARE_API_TOKEN` (tylko z `main`) |

Danych osobowych nie commitujemy: `docs/private/` i wybrane eksporty WP są w `.gitignore` (repo jest publiczne).
