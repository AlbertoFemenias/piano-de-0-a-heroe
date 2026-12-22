// Copia la compilación en docs/, la carpeta que sirve GitHub Pages.
import { cpSync, rmSync, writeFileSync } from 'node:fs';
rmSync('docs', { recursive: true, force: true });
cpSync('dist', 'docs', { recursive: true });
writeFileSync('docs/.nojekyll', '');
