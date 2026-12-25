import { readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative, sep } from 'node:path';

const root = join(process.cwd(), 'behavior_pack', 'scripts');

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.name.endsWith('.js')) files.push(full);
  }
  return files;
}

const files = walk(root).sort();
let failed = 0;

for (const file of files) {
  try {
    execFileSync('node', ['--check', file], { stdio: 'pipe' });
    console.log(`ok   ${relative(process.cwd(), file)}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${relative(process.cwd(), file)}`);
    console.error(error.stderr?.toString() ?? error.message ?? String(error));
  }
}

console.log(`\n${files.length - failed}/${files.length} files parse cleanly`);
process.exit(failed === 0 ? 0 : 1);
