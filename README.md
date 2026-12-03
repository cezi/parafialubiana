# Parafia św. Maksymiliana Marii Kolbego w Łubianie — aplikacja PWA

Nowa strona parafii jako PWA (instalacja na telefonie, powiadomienia Web Push), następca obecnej witryny parafialubiana.pl.

**Stack:** Astro 7 · Sveltia CMS · Cloudflare Workers (static assets, D1, Queues, Cron) · GitHub Actions

## Dokumenty

- [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) — założenia projektu
- [docs/PLAN_WDROZENIA.md](docs/PLAN_WDROZENIA.md) — plan wdrożenia, etapy, kryteria akceptacji
- [docs/DECYZJE.md](docs/DECYZJE.md) — rejestr decyzji
- [docs/BEZPIECZENSTWO_I_AKTUALIZACJE.md](docs/BEZPIECZENSTWO_I_AKTUALIZACJE.md) — aktualizacje zależności, zabezpieczenia repo, sekrety
- [SECURITY.md](SECURITY.md) — zgłaszanie podatności
- [docs/migracja/galeria-wp.md](docs/migracja/galeria-wp.md) — spis galerii obecnej strony
- [backlog/BACKLOG.md](backlog/BACKLOG.md) — postęp prac (synchronizowany z GitHub Issues)
- [prototype/](prototype/) — prototyp UI zatwierdzony w konsultacjach

## Praca lokalna (strona)

```
cd apps/web
npm ci
npm run dev        # podgląd na http://localhost:4321
npm run ci         # lint, formatowanie, typy, testy, build — to samo co CI
npm run test:e2e   # testy w przeglądarce (najpierw: npx playwright install chromium)
```

Wymagany Node ≥ 22.23.4. **Windows:** uruchamiaj z katalogu z wielką literą dysku (`F:\…`, nie `f:\…`) — inaczej Vitest ładuje się dwukrotnie i zgłasza „failed to find the current suite”.

## Backlog ↔ Issues

```
node scripts/backlog-sync.mjs --dry-run
node scripts/backlog-sync.mjs
```
