// „Pobierz PDF” w zainstalowanej aplikacji na iPhonie/iPadzie: systemowe okno udostępniania
// („Zachowaj w Plikach”, „Książki”, Mail, AirDrop) zamiast otwierania PDF-a.
// iOS w aplikacji z ekranu głównego ignoruje atrybut download i Content-Disposition: attachment —
// PDF otwierał się na pełnym ekranie bez możliwości powrotu. Po zamknięciu okna zostajemy w aplikacji.
// Gdzie indziej (przeglądarka, Android, komputer) link działa zwyczajnie — pobiera plik.
//
// iOS otwiera okno udostępniania tylko tuż po dotknięciu. Jeśli pobranie pliku trwa za długo,
// przycisk zmienia się w „Plik gotowy — dotknij, aby zapisać” i drugie dotknięcie otwiera okno od razu.

type NavigatorIOS = Navigator & { standalone?: boolean };

export function aplikacjaNaIOS(): boolean {
  if ((navigator as NavigatorIOS).standalone === true) return true;
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return ios && matchMedia('(display-mode: standalone)').matches;
}

export function podlaczPobieraniePdf(): void {
  if (!aplikacjaNaIOS() || typeof navigator.share !== 'function') return;

  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-pobierz-pdf]')) {
    const etykieta = link.innerHTML;
    let plik: File | undefined;
    let pobieranie: Promise<File> | undefined;

    const pobierz = () =>
      (pobieranie ??= fetch(link.href)
        .then((odp) => {
          if (!odp.ok) throw new Error(`HTTP ${odp.status}`);
          return odp.blob();
        })
        .then((blob) => {
          const nazwa = link.getAttribute('download') || 'biuletyn.pdf';
          plik = new File([blob], nazwa, { type: 'application/pdf' });
          return plik;
        }));

    const nieObslugiwane = () => {
      // iOS bez udostępniania plików (starszy niż 15) — zostaje zwykły link.
      link.innerHTML = etykieta;
      link.removeAttribute('data-pobierz-pdf');
      window.location.href = link.href;
    };

    link.addEventListener('click', async (zdarzenie) => {
      if (!link.hasAttribute('data-pobierz-pdf')) return;
      zdarzenie.preventDefault();
      let f = plik;
      if (!f) {
        link.textContent = 'Przygotowuję plik…';
        link.setAttribute('aria-busy', 'true');
        try {
          f = await pobierz();
        } catch {
          pobieranie = undefined;
          link.textContent = 'Brak połączenia — dotknij, aby spróbować ponownie';
          return;
        } finally {
          link.removeAttribute('aria-busy');
        }
      }
      if (navigator.canShare && !navigator.canShare({ files: [f] })) {
        nieObslugiwane();
        return;
      }
      try {
        await navigator.share({ files: [f], title: f.name });
        link.innerHTML = etykieta;
      } catch (blad) {
        if (blad instanceof DOMException && blad.name === 'AbortError') {
          link.innerHTML = etykieta; // zamknięte okno udostępniania
        } else {
          // Najczęściej NotAllowedError: minął czas od dotknięcia. Plik już jest — drugie dotknięcie otworzy okno od razu.
          link.textContent = 'Plik gotowy — dotknij, aby zapisać';
        }
      }
    });
  }
}
