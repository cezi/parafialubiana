// Cały terminarz jako jeden plik kalendarza (import lub subskrypcja): /terminarz/kalendarz.ics
// Terminy od 30 dni wstecz — kalendarze nie dostają całej historii.
import type { APIRoute } from 'astro';
import { dodajDni, dzisiajLokalnie } from '../../lib/czas';
import { utworzICS } from '../../lib/ics';
import { doICS, terminy } from '../../lib/terminarz';
import { wydarzenia } from '../../lib/tresci';

export const GET: APIRoute = async ({ site }) => {
  const od = dodajDni(dzisiajLokalnie(), -30);
  const lista = (await wydarzenia()).flatMap((wpis) =>
    terminy(wpis)
      .filter((t) => (t.koniecData ?? t.data) >= od)
      .map((t) => doICS(t, { url: new URL(`/terminarz/${wpis.id}/`, site).href })),
  );
  return new Response(utworzICS(lista, { nazwa: 'Parafia Łubiana — terminarz' }), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
