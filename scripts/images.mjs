// Dibuja los iconos a partir de icon.svg. Uso: node scripts/images.mjs
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage();
const svg = readFileSync('public/img/icon.svg', 'utf8');
for (const [name, size, full] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-180', 180, 1], ['icon-maskable-512', 512, 2]]) {
  await p.setViewport({ width: size, height: size });
  let s = svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
  if (full) s = s.replace('rx="112"', 'rx="0"');
  // En los iconos adaptables el sistema recorta los bordes: el dibujo va más pequeño y el fondo llega al final.
  if (full === 2) s = s.replace('id="dibujo"', 'transform="translate(51 51) scale(.8)"');
  await p.setContent(`<body style="margin:0">${s}</body>`);
  await p.screenshot({ path: `public/img/${name}.png`, omitBackground: true });
}
await b.close();
