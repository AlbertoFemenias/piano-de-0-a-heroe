// Dibuja los iconos a partir de icon.svg. Uso: node scripts/images.mjs
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage();
const svg = readFileSync('public/img/icon.svg', 'utf8');
for (const [name, size, full] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-180', 180, 1], ['icon-maskable-512', 512, 2]]) {
  await p.setViewport({ width: size, height: size });
  let s = svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
  if (full) s = s.replace('rx="9"', 'rx="0"');
  if (full === 2) s = s.replace('viewBox="0 0 40 40"', 'viewBox="-5 -5 50 50"').replace('<rect width="40" height="40"', '<rect x="-5" y="-5" width="50" height="50"');
  await p.setContent(`<body style="margin:0">${s}</body>`);
  await p.screenshot({ path: `public/img/${name}.png`, omitBackground: true });
}
await b.close();
