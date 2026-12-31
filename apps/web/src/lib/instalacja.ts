// Instalacja aplikacji (E3-3): baner na stronie startowej (telefon), blok w stopce, strona /aplikacja/.
// - Android/Chrome/Edge: przeglądarka zgłasza „beforeinstallprompt” → „Zainstaluj” otwiera jej okienko instalacji.
// - iPhone/iPad: przeglądarka nie ma takiego okienka → „Zainstaluj” prowadzi do instrukcji (/aplikacja/#iphone).
// - W zainstalowanej aplikacji baner i blok w stopce są ukryte.
// Baner zamknięty „×” nie wraca przez 90 dni (localStorage); bez JS banera nie ma, link w stopce prowadzi do instrukcji.

interface ZdarzenieInstalacji extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type NavigatorIOS = Navigator & { standalone?: boolean };

const KLUCZ_UKRYTY = 'instalacja-baner-ukryty';
const DNI_UKRYCIA = 90;

export function zainstalowana(): boolean {
  return (navigator as NavigatorIOS).standalone === true || matchMedia('(display-mode: standalone)').matches;
}

export function platforma(): 'iphone' | 'android' | 'komputer' {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return 'komputer';
}

function banerUkryty(): boolean {
  try {
    const kiedy = Number(localStorage.getItem(KLUCZ_UKRYTY));
    return kiedy > 0 && Date.now() - kiedy < DNI_UKRYCIA * 24 * 3600 * 1000;
  } catch {
    return false;
  }
}

function ukryjBaner(): void {
  try {
    localStorage.setItem(KLUCZ_UKRYTY, String(Date.now()));
  } catch {
    // tryb prywatny — baner wróci przy następnej wizycie
  }
}

export function podlaczInstalacje(): void {
  let odlozone: ZdarzenieInstalacji | undefined;
  const banery = () => document.querySelectorAll<HTMLElement>('[data-instalacja-baner]');
  const przyciski = () => document.querySelectorAll<HTMLElement>('[data-instaluj-teraz]');

  const odswiez = () => {
    const juz = zainstalowana();
    for (const blok of document.querySelectorAll<HTMLElement>('[data-instalacja-blok]')) blok.hidden = juz;
    for (const b of banery()) b.hidden = juz || banerUkryty() || !(odlozone || platforma() === 'iphone');
    // Przycisk „Zainstaluj teraz” (strona /aplikacja/) — tylko gdy przeglądarka może sama zainstalować.
    for (const p of przyciski()) p.hidden = juz || !odlozone;
    for (const z of document.querySelectorAll<HTMLElement>('[data-instalacja-gotowe]')) z.hidden = !juz;
  };

  window.addEventListener('beforeinstallprompt', (zdarzenie) => {
    zdarzenie.preventDefault(); // bez automatycznego paska przeglądarki — pokazujemy własny baner
    odlozone = zdarzenie as ZdarzenieInstalacji;
    odswiez();
  });
  window.addEventListener('appinstalled', () => {
    odlozone = undefined;
    ukryjBaner();
    odswiez();
  });

  // „Zainstaluj” — okienko przeglądarki, jeśli jest; inaczej zwykły link do instrukcji.
  document.addEventListener('click', (zdarzenie) => {
    const cel = zdarzenie.target instanceof Element ? zdarzenie.target : null;
    const link = cel?.closest<HTMLElement>('[data-instaluj], [data-instaluj-teraz]');
    if (link && odlozone) {
      zdarzenie.preventDefault();
      const z = odlozone;
      odlozone = undefined; // okienko można pokazać tylko raz; przeglądarka zgłosi nowe zdarzenie, gdy będzie można
      void z.prompt().then(async () => {
        await z.userChoice;
        odswiez();
      });
      return;
    }
    if (cel?.closest('[data-instalacja-zamknij]')) {
      ukryjBaner();
      odswiez();
    }
  });

  odswiez();
}
