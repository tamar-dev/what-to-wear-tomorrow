import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
test('אותו מספר גרסה בכל הקבצים, ואין טעינה בלי מספר', () => {
  const files = ['index.html', ...readdirSync(root).filter((f) => f.endsWith('.js'))];
  const versions = new Set(files.flatMap((f) => [...read(f).matchAll(/\?v=(\d+)/g)].map((m) => m[1])));
  assert.equal(versions.size, 1);
  assert.ok(read('sw.js').includes(`malilbosh-shell-${[...versions][0]}'`));
  for (const f of files) assert.doesNotMatch(read(f), /(from '\.\/[\w]+\.js'|(src|href)="[\w]+\.(js|css)")/, f);
});
