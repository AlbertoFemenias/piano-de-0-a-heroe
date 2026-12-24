// Prueba de extremo a extremo contra la compilación: npm run build && npm run preview, y en otra terminal npm run e2e
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const URL = process.env.URL || 'http://localhost:4173/', wait = ms => new Promise(r => setTimeout(r, ms));
const route = JSON.parse(readFileSync('src/content/route.json', 'utf8')), theory = JSON.parse(readFileSync('src/content/theory.json', 'utf8')), patterns = JSON.parse(readFileSync('src/content/patterns.json', 'utf8'));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await browser.newPage(), errors = [];
let fails = 0;
p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/ytimg/.test(m.location()?.url || '') && errors.push(m.text()));
const ok = (c, t) => { if (!c) { fails++; console.log('FALLA', t) } else if (process.env.V) console.log('bien', t) };
const go = async h => { await p.evaluate(x => { location.hash = x }, h); await wait(90) };
const text = s => p.$eval(s, e => e.textContent).catch(() => null);
const state = () => p.evaluate(async () => { await new Promise(r => setTimeout(r, 200)); return JSON.parse(localStorage.getItem('piano-heroe.v2')) });
const click = async t => { const h = await p.evaluateHandle(x => [...document.querySelectorAll('button,a')].find(b => b.textContent.trim().startsWith(x) && b.offsetParent), t); const e = h.asElement(); if (!e) { ok(false, 'botón ' + t); return } await e.evaluate(b => b.click()); await wait(120) };
const lit = () => p.evaluate(() => [...document.querySelectorAll('.k[data-c]')].length);

await p.setViewport({ width: 390, height: 844 });
await p.goto(URL); await wait(1500);
ok((await text('h1'))?.includes('Improvisa al piano'), 'portada');
await p.click('.play'); await wait(1500); ok(await lit() > 3, 'la portada suena y marca la escala');
await click('Empezar'); await click('Ya toco'); ok((await text('h1')) === 'La ruta', 'elegir nivel');
await go('empezar'); await click('Empezar a tocar'); ok((await text('.read h1')) === 'Tu primera improvisación', 'empieza tocando');
await go('hoy'); ok((await text('h1')) === 'Tu sesión de hoy', 'hoy'); await click('Empezar'); ok((await text('.read h1')) === 'Tu primera improvisación', 'la sesión abre el primer paso');

for (const l of route.levels) for (const s of l.steps) {
  await go('paso-' + s.id);
  ok((await text('.read h1')) === s.title, 'paso ' + s.id);
  if (s.music) { await p.click('.play.big'); await p.waitForFunction(() => document.querySelector('.step').dataset.playing === 'true', { timeout: 9000 }).catch(() => ok(false, 'suena ' + s.id)); if (l.n % 4 === 1) { await wait(2600 + (s.music.meter || 4) * 60000 / s.music.bpm / (s.speed || 1)); let on = 0; for (let k = 0; k < 8 && !on; k++) { on = await lit(); await wait(60) } ok(on > 0 || s.you === 'both', 'teclas ' + s.id) } await p.click('.play.big'); await wait(30) }
  const n = (await p.$$('.read .ex')).length;
  for (let i = 0; i < n; i++) { const link = await p.evaluate(j => { const b = document.querySelectorAll('.read .ex')[j]; if (!b.hasAttribute('aria-pressed')) return true; b.click(); return false }, i); if (!link) await wait(45) }
  if (n && !(await p.$$eval('.read .ex', e => e.every(x => !x.hasAttribute('aria-pressed'))))) { await wait(500); ok(await lit() > 0 || s.id === 'plist', 'ejemplo ' + s.id) }
}
await go('paso-impro'); await click('Todavía no'); ok(!(await state()).done.impro && (await state()).feel.impro.g === 1, 'todavía no'); await go('hoy'); await go('paso-impro'); await click('Me sale'); ok((await state()).done.impro, 'marcar un paso');
ok((await text('.read h1')) === 'El mapa del teclado', 'pasa al siguiente');
await click('Deshacer'); ok(!(await state()).done.impro, 'deshacer');
await go('paso-retoear'); await click('Saltar por ahora'); ok((await text('.read h1')) === 'Los cuatro acordes' && !(await state()).done.retoear, 'un reto se puede saltar sin darlo por hecho');
await go('paso-dedos'); ok((await p.$$('.hands3 svg')).length === 2, 'dibujo de las manos');
await go('paso-balada158'); await p.click('.play.big'); await wait(4500); ok(await p.$('.k[data-f]'), 'número de dedo en la tecla'); await click('Dedos'); await wait(300); ok(!(await p.$('.k[data-f]')), 'quitar los dedos'); await click('Dedos'); await p.click('.play.big');
// Tempo: una vuelta entera con mi mano se guarda al darlo por bueno.
await go('hoy'); await go('paso-curso2-0'); ok(await p.$eval('.k[data-mid]', e => e.dataset.m) === '60', 'Do central marcado');
{ const st = route.levels.flatMap(l => l.steps).find(s => s.id === 'curso2-0');
  await click('Derecha'); for (let i = 0; i < 20 && !(await p.$eval('[aria-label="Más rápido"]', e => e.disabled)); i++) await p.click('[aria-label="Más rápido"]');
  await p.click('.play.big'); await p.waitForFunction(() => /ppm/.test(document.querySelector('.next .go').textContent), { timeout: 60000 }).catch(() => ok(false, 'el botón dice el tempo')); await p.click('.play.big'); await wait(100);
  await click('Me sale'); ok(/a \d+ ppm/.test(await text('.toast')), 'aviso con tempo'); const t = (await state()).tempos['curso2-0']; ok(t?.last > st.music.bpm, 'tempo guardado ' + JSON.stringify(t));
  await click('Anterior'); ok((await text('.read h1')) === st.title && /Tu tempo/.test(await text('.tempo')), 'volver al paso anterior y ver el tempo');
  await p.click('.bar .ic'); await wait(100); ok((await text('h1')) === 'Tu sesión de hoy', 'la X sale aunque haya recorrido varios pasos');
  await go('paso-rumba-x'); await go('paso-curso2-0'); await p.click('button.where'); await wait(150); ok(await p.$('dialog[open]'), 'panel de niveles'); await click('Tu primera improvisación'); ok((await text('.read h1')) === 'Tu primera improvisación' && !(await p.$('dialog[open]')), 'saltar desde el panel');
  await go('ruta'); await p.click('.jump a:nth-child(12)'); await wait(100); ok((await text('h1')).startsWith('12.'), 'fila de niveles'); await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('piano-heroe.v2')); void s }) }
for (const s of route.levels[0].steps) { await go('paso-' + s.id); await click(s.music ? 'Me sale' : 'Lo tengo') }
ok((await text('.levelend h1')) === 'Nivel 1 terminado', 'fin de nivel'); await click('Tocar la pieza'); ok(await p.$('.partlist') && await p.$('.perf'), 'pieza');
await go('hoy'); ok((await p.$$('.rep .holes')).length > 0, 'tus piezas en Hoy');
await go('piezas'); ok((await p.$eval('.pieces', e => e.textContent)).includes('Improvisación'), 'la pieza del nivel 1, entera'); ok((await p.$$('.pieces .rep li')).length >= 18, 'lista de piezas');
for (const id of await p.$$eval('.pieces .rep a:first-child', e => e.map(x => x.getAttribute('href').slice(1)).filter(x => x.startsWith('pieza-')))) { await go(id); ok(await p.$('.partlist li') && await p.$('.perf'), id) }
await go('pieza-texp'); await p.click('.partlist li:nth-child(4) .pt'); await wait(150); await p.click('.play.big'); await wait(3500); ok(/Estribillo/.test(await text('.now')), 'suena solo esa parte'); await p.click('.play.big');
await go('paso-texarpeg'); await click('Me sale'); ok(/Se abre/.test(await text('.toast')), 'aviso de parte nueva'); await go('pieza-texp'); await click('Solo lo que sé'); ok((await p.$$('.partlist li[data-open=true]')).length === 2, 'partes abiertas'); await p.click('.partlist input'); await wait(200); ok((await state()).parts.texp?.length === 1, 'marcar una parte');
await go('videos'); ok((await p.$$('.videos li')).length >= 4 && await p.$eval('.videos a.btn', e => e.getAttribute('href').startsWith('#paso-')), 'vídeos'); await go('paso-curso2-3'); await click('Vídeo:'); ok((await text('h1')) === 'Vídeos', 'del paso al vídeo'); await go('mas'); ok((await p.$$('.rep li')).length === 3, 'más');

// Reto: acertar cinco seguidas leyendo la pregunta.
const PC = { Do: 0, 'Re♭': 1, 'Do♯': 1, Re: 2, 'Mi♭': 3, Mi: 4, Fa: 5, 'Fa♯': 6, 'Sol♯': 8, Sol: 7, 'La♭': 8, La: 9, 'Si♭': 10, Si: 11 };
await go('paso-retobuild');
for (let i = 0; i < 5; i++) {
  const name = (await text('.ask h2')).replace('Toca ', ''), min = name.endsWith('m'), pc = PC[min ? name.slice(0, -1) : name];
  for (const iv of [0, min ? 3 : 4, 7]) { const m = 60 + pc + iv, r = await p.evaluate(x => { const e = document.querySelector(`[data-m="${x}"]`).getBoundingClientRect(); return [e.x + e.width / 2, e.bottom - 12] }, m); await p.evaluate(() => document.querySelector('.game .stage').scrollIntoView({ block: 'center' })); const b = await p.$eval(`[data-m="${m}"]`, e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.bottom - 12] }); void r; await p.mouse.click(...b) }
  await click('Comprobar'); ok((await text('.verdict b')) === 'Bien.' || i === 4, 'acierto ' + name);
  if (i < 4) await click('Siguiente');
}
ok((await text('.result h2')) === 'Reto superado', 'reto superado'); ok((await state()).bestRun.retobuild === 5, 'récord del reto');
for (const g of ['cifrado-A', 'cifrado-B', 'nombra-A', 'nombra-B', 'nombra-C', 'oido-A', 'oido-B', 'oido-C', 'progresiones-A', 'progresiones-B']) {
  await go('juego-' + g);
  for (let i = 0; i < 8; i++) { if (await p.$('.opts button:disabled')) { if (i === 0) await click('Escuchar'); await p.waitForFunction(() => !document.querySelector('.opts button:disabled'), { timeout: 8000 }) } await p.click('.opts button'); await wait(40); await click(i < 7 ? 'Siguiente' : 'Ver resultado') }
  ok(/de 8/.test(await text('.huge')), 'ronda ' + g);
}
await go('juego-eco-A'); await click('Escuchar'); await p.waitForFunction(() => /Empieza en/.test(document.querySelector('.ask').textContent)); for (let i = 0; i < 3; i++) { await p.evaluate(() => { const e = document.querySelector('[data-m="60"]'); e.scrollIntoView({ block: 'center' }) }); const b = await p.$eval('[data-m="60"]', e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.bottom - 12] }); await p.mouse.click(...b) } ok(/Eran|Bien/.test(await text('.verdict')), 'eco');
await go('paso-leerdo'); await p.click('.play.big'); await wait(5500); ok(await p.$('.perf .hoja [aria-current]') && !(await p.$('.perf .roll')) && await lit() === 0, 'leer sin notas'); await click('Notas'); await wait(400); ok(await p.$('.perf .roll'), 'ver las notas'); await click('Notas'); await p.evaluate(() => document.querySelector('.play.big').click());
await go('portada'); ok(await p.evaluate(() => document.querySelector('footer').getBoundingClientRect().top > document.querySelector('.hero').getBoundingClientRect().bottom), 'el pie de la portada no pisa el teclado');
await go('%E0'); ok(/no existe/.test(await text('h1')), 'dirección mal escrita');
await go('paso-libremix'); await p.evaluate(() => document.querySelectorAll('.chords button')[2].click()); await p.click('.play.big'); await wait(500); ok(await p.$('.strip[data-loop=true]'), 'la mezcla al azar respeta el bucle'); await p.click('.play.big');
await go('juego-conduccion-A'); await click('Ver solución'); ok(await lit() >= 3, 'conducción');
// Ritmo: golpear justo donde toca, con un retraso constante.
await go('juego-ritmo-A'); await wait(200);
const hits = await p.$$eval('.grid i', e => e.map(x => parseFloat(x.style.left) / 6.25));
await p.evaluate(h => new Promise(res => { const pad = document.querySelector('.pad'), hit = () => pad.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), spb = 60 / 80; hit(); const o = new MutationObserver(() => { if (document.querySelector('.grid span[data-on=true]')) { o.disconnect(); const t0 = performance.now(); h.forEach(x => setTimeout(hit, (12 + x / 4) * spb * 1000 + 40 - 0 - (performance.now() - t0))); setTimeout(res, 13200) } }); o.observe(document.querySelector('.grid'), { subtree: true, attributes: true }) }), hits);
ok((await text('.verdict b')) === 'Bien.', 'ritmo: ' + await text('.verdict'));

for (const c of theory) { await go('teoria-' + c.id); ok((await text('.read h1')) === c.title, 'capítulo ' + c.id); const e = await p.$('.read .ex[aria-pressed]'); if (e) { await e.evaluate(b => b.click()); await wait(700); ok(await lit() > 0, 'ejemplo en ' + c.id) } }
for (const c of patterns) { await go('patron-' + c.id); ok((await text('.read h1')) === c.title, 'patrón ' + c.id) }
for (const c of ['pop', 'anos50', 'epica', 'ambiente', 'rock', 'blues', 'lofi', 'jazz', 'final', 'andaluza', 'canon', 'baja']) {
  await go('chuleta-' + c); const ways = await p.$$('.way .play'); ok(ways.length > 4 && (await p.$$('.lane i')).length > 20, 'chuleta ' + c);
  if (['pop', 'ambiente', 'blues'].includes(c)) for (const b of ways) { await b.evaluate(x => x.click()); await wait(350); ok(await b.evaluate(x => x.dataset.on) === 'true', 'suena en la chuleta ' + c) }
  await click('Escuchar entero'); await wait(500); ok(await p.$('.plan li[aria-current=true]'), 'plan ' + c); await click('Parar');
}
await go('chuleta-pop'); await p.select('.tools select', '7'); await wait(100); ok((await p.$$eval('.acc b', e => e.map(x => x.textContent).join(' '))) === 'Sol Re Mim Do', 'chuleta en otra tonalidad');
ok(await p.$('.know') && await p.$('.learn'), 'lo que sabes y lo que falta'); await p.click('.learn'); await wait(100); ok(await p.$('.read h1'), 'enlace a la lección');
await go('paso-balada158'); await click('Chuleta:'); ok((await text('h1')) === 'Los cuatro acordes del pop', 'del paso a su chuleta'); await click('Volver a lo que tocabas'); ok((await text('.read h1')) === 'Tu balada 1–5–8', 'y vuelta');
await go('paso-cancion1'); await click('Cinco maneras'); await wait(200); ok((await text('h1')) === 'Cinco maneras de romper un acorde' && (await p.$$('.read .chips button')).length === 5, 'patrones del vídeo'); await p.click('.bar .ic'); await wait(200); ok((await text('h1')) === 'Tu primera canción entera', 'del patrón, vuelta al paso');
// Impresas, dos caras de A4 como mucho.
for (const id of await (async () => { await go('chuletas'); return p.$$eval('.sheets a', e => e.map(x => x.getAttribute('href').slice(1))) })()) {
  await go(id); await wait(150); const pages = Buffer.from(await p.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length; ok(pages === 2, `${id} se imprime en ${pages} caras`);
}
await go('chuleta-general'); ok((await p.$$('.modes>:not(.print) tbody tr')).length === 12, 'chuleta general');
await go('glosario'); await p.type('#q, .search input', 'sincopa'); await wait(100); ok((await p.$$('.gloss dt')).length >= 1 && (await p.$$('.gloss dt')).length < 6, 'glosario sin acentos');
await go('acordes'); await click('Mi♭'); await click('maj7'); ok((await text('.caption b')) === 'Mi♭maj7', 'explorador');

await go('jam'); await p.click('.play.big'); await wait(2500); ok(await lit() > 0, 'jam suena');
for (const b of await p.$$('.shelf button')) { await b.evaluate(x => x.click()); await wait(1500); ok(await p.$eval('.play.big', e => e.dataset.on) === 'true', 'estilo ' + await b.evaluate(x => x.textContent)) }
{ const press = t => p.evaluate(t => [...document.querySelectorAll('.transport button')].find(e => e.textContent.trim() === t)?.getAttribute('aria-pressed'), t);
  await go('jam'); await click('Derecha'); await wait(60); await p.click('[aria-label="Siguiente estilo"]'); await wait(200); ok(await press('Derecha') === 'true', 'la mano elegida sigue en el estilo siguiente');
  await go('paso-balada158'); await p.click('.play.big'); await wait(900); await click('Guía'); await wait(60); await p.evaluate(() => document.querySelectorAll('.chords button')[1].click()); await wait(500); ok(await press('Guía') === 'true' && await p.$('.strip[data-loop=true]'), 'el bucle conserva la guía');
  await go('ruta'); await p.evaluate(() => window.scrollTo(0, 900)); await wait(150); await p.evaluate(() => { location.hash = 'paso-balada158' }); await wait(300); await p.click('[aria-label="Salir del paso"]'); await wait(400); ok(await p.evaluate(() => scrollY) > 800, 'la ruta vuelve a su altura'); await go('jam'); }
await click('Llevar esta parte'); ok(await p.$('.toks'), 'llevar a Crear');
await go('crear'); const before = (await p.$$('.toks li')).length; await p.click('.add .bor'); await wait(100); ok((await p.$$('.toks li')).length === before + 1, 'añadir acorde');
const sel = await p.$$('.pick select');
for (const s of sel) { const vals = await s.evaluate(e => [...e.options].map(o => o.value)); for (const v of vals.slice(0, 40)) { await s.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })) }, v); await wait(15) } }
{ const pk = async (l, v) => { await p.evaluate((l, v) => { const e = [...document.querySelectorAll('.pick')].find(x => x.innerText.startsWith(l)).querySelector('select'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })) }, l, v); await wait(60) };
  await pk('Compás', '3'); await pk('O parte', 'blues'); await wait(250); ok((await state()).draft.drums === 'balada', 'la batería cambia con el compás'); }
await click('Guardar esta jam'); await p.type('#jamname', 'Prueba'); await click('Guardar'); ok((await state()).jams[0]?.name === 'Prueba', 'guardar jam');
await p.reload(); await wait(600); ok((await text('.rep b')) === 'Prueba', 'la jam sigue tras recargar'); { const j = (await state()).jams[0].id; await go('chuleta-jam-' + j); ok((await text('h1')) === 'Prueba' && (await p.$$('.way')).length > 3, 'chuleta de una jam') }

await go('ajustes'); await click('Copiar mi código'); const code = await p.$eval('textarea', e => e.value); ok(code.startsWith('PIANO2.'), 'código');
await click('Borrar mi progreso'); await click('Sí, borrar'); ok(!Object.keys((await state()).done).length, 'borrar'); 
await p.$eval('textarea', (e, c) => { e.value = c; e.dispatchEvent(new Event('input', { bubbles: true })) }, code); await wait(80); await click('Cargar código'); await click('Sí, sustituir'); ok(Object.keys((await state()).done).length === route.levels[0].steps.length + 2, 'cargar código');
await go('noexiste'); ok((await text('h1')) === 'Esta página no existe', 'enlace roto');

await p.evaluate(() => navigator.serviceWorker?.ready); await wait(2500); await p.setOfflineMode(true); await p.reload(); await wait(1500);
ok(await p.$('.nav'), 'abre sin conexión'); await go('paso-quieta'); await p.click('.play.big'); await wait(6000); ok(await lit() > 0, 'suena sin conexión'); await p.setOfflineMode(false);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('piano0h', JSON.stringify({ tr: { ck: { impro: 1, teclado: 1 } }, days: ['2026-01-01'] })) }); await p.evaluate(() => navigator.serviceWorker.getRegistrations().then(r => r.forEach(x => x.unregister()))); 
const q = await browser.newPage(); await q.goto(URL + '#hoy'); await wait(700); ok((await q.$eval('.count b', e => e.textContent).catch(() => '')) === '2', 'progreso de la versión anterior');
for (const e of new Set(errors)) if (!/ERR_INTERNET_DISCONNECTED/.test(e)) { fails++; console.log('ERROR', e) }
console.log(fails ? `${fails} fallos` : 'Todo bien');
await browser.close(); process.exit(fails ? 1 : 0);
