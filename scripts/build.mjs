import { mkdir, copyFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, 'index.html');
const output = join(root, 'dist');
const html = await readFile(source, 'utf8');

if (!html.includes('<!doctype html>') || !html.includes('</html>')) {
  throw new Error('index.html is not a complete HTML document');
}

await mkdir(output, { recursive: true });
await copyFile(source, join(output, 'index.html'));
await copyFile(join(root, 'consultation-widget.js'), join(output, 'consultation-widget.js'));
await copyFile(join(root, 'consultation-widget.css'), join(output, 'consultation-widget.css'));
console.log('Built dist/index.html');
