import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const esm = resolve(process.cwd(), 'dist/esm');
const cjs = resolve(process.cwd(), 'dist/cjs');
mkdirSync(esm, { recursive: true });
mkdirSync(cjs, { recursive: true });
writeFileSync(resolve(esm, 'package.json'), '{"type":"module"}\n', 'utf8');
writeFileSync(resolve(cjs, 'package.json'), '{"type":"commonjs"}\n', 'utf8');
