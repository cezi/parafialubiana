// Kontrola zdjęć z panelu (E2-9): WebP, najwyżej 1600 px, bez metadanych EXIF/XMP (m.in. GPS).
// Panel (Sveltia) konwertuje zdjęcia przy wgrywaniu — ta kontrola łapie pliki dodane inną drogą.

export const MAKS_BOK = 1600;

/** Wymiary i metadane pliku WebP (RIFF) albo null, gdy to nie WebP. */
export function infoWebp(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP')
    return null;
  let szer = 0;
  let wys = 0;
  let metadane = false;
  for (let i = 12; i + 8 <= buf.length;) {
    const typ = buf.toString('ascii', i, i + 4);
    const dl = buf.readUInt32LE(i + 4);
    const d = i + 8;
    if (typ === 'VP8X') {
      if (buf[d] & 0x0c) metadane = true; // flagi EXIF (0x08) i XMP (0x04)
      szer = buf.readUIntLE(d + 4, 3) + 1;
      wys = buf.readUIntLE(d + 7, 3) + 1;
    } else if (typ === 'VP8 ' && !szer) {
      szer = buf.readUInt16LE(d + 6) & 0x3fff;
      wys = buf.readUInt16LE(d + 8) & 0x3fff;
    } else if (typ === 'VP8L' && !szer) {
      const b = buf.readUInt32LE(d + 1);
      szer = (b & 0x3fff) + 1;
      wys = ((b >> 14) & 0x3fff) + 1;
    } else if (typ === 'EXIF' || typ === 'XMP ') metadane = true;
    i = d + dl + (dl % 2);
  }
  return { szer, wys, metadane };
}

/** Lista problemów ze zdjęciem (pusta = w porządku). */
export function bledyZdjecia(nazwa, buf) {
  const info = infoWebp(buf);
  if (!info) return [`${nazwa}: nie jest plikiem WebP — wgraj zdjęcie przez panel (konwersja do WebP)`];
  const bledy = [];
  if (info.szer > MAKS_BOK || info.wys > MAKS_BOK)
    bledy.push(`${nazwa}: ${info.szer}×${info.wys} px — najwyżej ${MAKS_BOK} px`);
  if (info.metadane) bledy.push(`${nazwa}: zawiera metadane EXIF/XMP (np. GPS) — wgraj zdjęcie przez panel`);
  return bledy;
}
