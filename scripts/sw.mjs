// Genera dist/sw.js con la lista exacta de archivos y una versión que cambia solo si cambian ellos.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = 'dist', files = [];
const walk = d => readdirSync(d).forEach(f => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(relative(root, p).replaceAll('\\', '/')) });
walk(root);
const list = files.filter(f => f !== 'sw.js' && !f.endsWith('og.png')).sort(), h = createHash('sha256');
list.forEach(f => h.update(f).update(readFileSync(join(root, f))));
const audio = list.filter(f => f.startsWith('audio/')), core = list.filter(f => !f.startsWith('audio/'));
writeFileSync(join(root, 'sw.js'), `const V='piano-${h.digest('hex').slice(0, 10)}',CORE=${JSON.stringify(['./', ...core])},AUDIO=${JSON.stringify(audio)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{await c.addAll(CORE);await Promise.allSettled(AUDIO.map(async u=>{await c.add(u)}))}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put('./',y))}return x}).catch(()=>caches.match('./')));return}
e.respondWith(caches.match(r).then(x=>x||fetch(r)))});
`);
console.log(`sw.js: ${list.length} archivos`);
