// Rejestracja service workera i komunikat „Dostępna nowa wersja strony” (E3-2, E3-4).
//
// 1. Nowa wersja aplikacji (nowy /sw.js po wdrożeniu): nowy service worker czeka (src/sw.ts nie włącza się sam),
//    a strona pokazuje pasek „Odśwież”. Kliknięcie → SKIP_WAITING → przejęcie strony → przeładowanie.
//    Bez kliknięcia nowa wersja włączy się przy następnym otwarciu aplikacji (po zamknięciu wszystkich kart).
// 2. Aplikacja długo w tle (telefon wraca do niej po kilku godzinach): przy powrocie sprawdzamy aktualizację,
//    a gdy strona jest starsza niż STARA_PO — ten sam pasek proponuje odświeżenie (np. wczorajsza „najbliższa Msza”).

const STARA_PO = 6 * 3600 * 1000;
const SPRAWDZAJ_CO = 3600 * 1000;

export function podlaczAktualizacje(): void {
  const pasek = document.querySelector<HTMLElement>('[data-aktualizacja]');
  const tekst = pasek?.querySelector<HTMLElement>('[data-aktualizacja-tekst]');
  const odswiez = pasek?.querySelector<HTMLButtonElement>('[data-aktualizacja-odswiez]');
  const zamknij = pasek?.querySelector<HTMLButtonElement>('[data-aktualizacja-zamknij]');
  if (!pasek || !tekst || !odswiez || !zamknij) return;

  const zaladowano = Date.now();
  let czekajacy: ServiceWorker | undefined;
  let przeladowuje = false;

  const pokaz = (komunikat: string) => {
    tekst.textContent = komunikat;
    pasek.hidden = false;
  };

  odswiez.addEventListener('click', () => {
    odswiez.disabled = true;
    if (czekajacy) {
      czekajacy.postMessage({ type: 'SKIP_WAITING' }); // przeładowanie po „controllerchange”
      // Gdyby przejęcie nie nastąpiło (np. inna karta trzyma starą wersję) — i tak przeładuj.
      setTimeout(() => window.location.reload(), 3000);
    } else {
      window.location.reload();
    }
  });
  zamknij.addEventListener('click', () => {
    pasek.hidden = true;
  });

  const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
  if (import.meta.env.PROD && sw) {
    const nowaWersja = (w: ServiceWorker) => {
      czekajacy = w;
      pokaz('Dostępna nowa wersja strony.');
    };

    sw.addEventListener('controllerchange', () => {
      // Tylko po kliknięciu „Odśwież” (pierwsza instalacja też przejmuje stronę — wtedy bez przeładowania).
      if (czekajacy && !przeladowuje) {
        przeladowuje = true;
        window.location.reload();
      }
    });

    window.addEventListener('load', () => {
      void sw.register('/sw.js', { scope: '/' }).then((rejestracja) => {
        // Nowa wersja czekała już wcześniej (np. pobrana przy poprzedniej wizycie).
        if (rejestracja.waiting && sw.controller) nowaWersja(rejestracja.waiting);
        rejestracja.addEventListener('updatefound', () => {
          const nowy = rejestracja.installing;
          nowy?.addEventListener('statechange', () => {
            // Bez kontrolera = pierwsza instalacja — nie ma czego aktualizować.
            if (nowy.state === 'installed' && sw.controller) nowaWersja(nowy);
          });
        });

        let ostatnieSprawdzenie = Date.now();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible' || !navigator.onLine) return;
          if (Date.now() - ostatnieSprawdzenie > SPRAWDZAJ_CO) {
            ostatnieSprawdzenie = Date.now();
            void rejestracja.update().catch(() => undefined);
          }
        });
      });
    });
  }

  // Strona długo otwarta w tle — treść mogła się zmienić.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine || !pasek.hidden) return;
    if (Date.now() - zaladowano > STARA_PO) pokaz('Treść strony mogła się zmienić.');
  });
}
