// Plik kalendarza jednego wydarzenia (wszystkie powtórzenia): /terminarz/<id>.ics
import type { APIRoute, GetStaticPaths } from 'astro';
import { utworzICS } from '../../lib/ics';
import { doICS, terminy } from '../../lib/terminarz';
import { wydarzenia } from '../../lib/tresci';

export const getStaticPaths = (async () =>
  (await wydarzenia()).map((wpis) => ({
    params: { id: wpis.id },
    props: { wpis },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) => {
  const { wpis } = props as { wpis: Awaited<ReturnType<typeof wydarzenia>>[number] };
  const url = new URL(`/terminarz/${wpis.id}/`, site).href;
  return new Response(utworzICS(terminy(wpis).map((t) => doICS(t, { url }))), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
