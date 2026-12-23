// Kronika parafii (E2-9): zajawki wpisów i link „Zgłoś zdjęcie do usunięcia”.

/** Pierwsze zdania treści bez znaczników Markdown — do listy wpisów. */
export function zajawka(tresc: string | undefined, maks = 220): string {
  const tekst = (tresc ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (tekst.length <= maks) return tekst;
  const ciecie = tekst.slice(0, maks);
  return `${ciecie.slice(0, ciecie.lastIndexOf(' ') > 0 ? ciecie.lastIndexOf(' ') : maks)}…`;
}

/** mailto: do kancelarii z tytułem wpisu i adresem — prośba o usunięcie zdjęcia (np. brak zgody). */
export function linkZgloszenia(email: string, tytul: string, adres: string): string {
  const temat = `Kronika: prośba o usunięcie zdjęcia — ${tytul}`;
  const tresc = `Proszę o usunięcie zdjęcia z wpisu w Kronice parafii.\n\nWpis: ${adres}\nNumer zdjęcia: \nPowód (opcjonalnie): \n`;
  return `mailto:${email}?subject=${encodeURIComponent(temat)}&body=${encodeURIComponent(tresc)}`;
}
