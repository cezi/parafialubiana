// Kontrola zdjęć Kroniki (scripts/zdjecia-kontrola.mjs) na plikach wygenerowanych przez sharp.
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { bledyZdjecia, infoWebp } from '../../scripts/zdjecia-kontrola.mjs';

const obraz = (w: number, h: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#8c3439' } });

describe('kontrola zdjęć Kroniki', () => {
  it('WebP stratny i bezstratny — wymiary', async () => {
    expect(infoWebp(await obraz(1600, 900).webp().toBuffer())).toMatchObject({
      szer: 1600,
      wys: 900,
      metadane: false,
    });
    expect(infoWebp(await obraz(321, 123).webp({ lossless: true }).toBuffer())).toMatchObject({
      szer: 321,
      wys: 123,
    });
  });
  it('poprawne zdjęcie przechodzi', async () => {
    expect(bledyZdjecia('a.webp', await obraz(1200, 800).webp().toBuffer())).toEqual([]);
  });
  it('za duże, nie-WebP i z metadanymi (GPS) — błędy', async () => {
    expect(bledyZdjecia('duze.webp', await obraz(2000, 1000).webp().toBuffer())[0]).toMatch(/najwyżej 1600/);
    expect(bledyZdjecia('foto.jpg', await obraz(100, 100).jpeg().toBuffer())[0]).toMatch(
      /nie jest plikiem WebP/,
    );
    const zGps = await obraz(800, 600)
      .webp()
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '54/1 6/1 0/1' } })
      .toBuffer();
    expect(bledyZdjecia('gps.webp', zGps)[0]).toMatch(/metadane/);
  });
});
