import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const files = readdirSync('test').filter((name) => name.endsWith('.test.js')).sort().map((name) => join('test', name));
let failed = 0;

for (const file of files) {
  let output = '';
  try {
    output = execFileSync('node', [file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    output = `${error.stdout ?? ''}${error.stderr ?? ''}`;
    failed += 1;
  }
  const summary = output.split('\n').find((line) => line.includes('pass') && line.includes('fail')) ?? '';
  const failedMatch = summary.match(/fail (\d+)/);
  const fileFailed = failedMatch && Number(failedMatch[1]) > 0;
  if (fileFailed) failed += 1;
  console.log(`${fileFailed ? 'FAIL' : 'ok  '} ${file} ${summary.trim()}`);
}

console.log(`\n${files.length} test files run, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
