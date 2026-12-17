// Przykładowy plik kalendarza dla wzornika (/wzornik/). Pliki wydarzeń: src/pages/terminarz/[id].ics.ts.
import type { APIRoute } from 'astro';
import { utworzICS } from '../../lib/ics';

export const GET: APIRoute = () =>
  new Response(
    utworzICS({
      uid: 'wzornik-msza-za-ojczyzne@parafialubiana.pl',
      tytul: 'Msza święta w intencji Ojczyzny',
      data: '2026-11-11',
      godzina: '10:00',
      miejsce: 'Kościół parafialny, ul. Kościelna 6, 83-407 Łubiana',
      opis: 'Przykładowe wydarzenie ze wzornika komponentów.',
    }),
    { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } },
  );
