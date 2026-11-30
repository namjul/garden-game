#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { createClient } = require('@libsql/client/node');

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const queriesDir = join(repoRoot, 'usage', 'queries');

const args = process.argv.slice(2);
let jsonMode = false;
const positional = [];
for (const arg of args) {
  if (arg === '-j' || arg === '--json') {
    jsonMode = true;
  } else {
    positional.push(arg);
  }
}

const queryFiles = readdirSync(queriesDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();
const queryNames = queryFiles.map((f) => basename(f, '.sql'));

const target = positional[0] ?? 'list';
const gapMs = Number(positional[1] ?? 1_200_000);

if (target === 'list') {
  console.log('Available usage queries:');
  for (const name of queryNames) {
    console.log(`  - ${name}`);
  }
  process.exit(0);
}

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url) {
  console.error('TURSO_DATABASE_URL is not set. Run via: fnox exec -- node scripts/usage-report.mjs <query>');
  process.exit(1);
}

const selected = target === 'all' ? queryNames : [target];
for (const name of selected) {
  if (!queryNames.includes(name)) {
    console.error(`Unknown query "${name}". Available: ${queryNames.join(', ')}`);
    process.exit(1);
  }
}

const client = createClient({ url, authToken });
const output = {};

try {
  for (const name of selected) {
    const rawSql = readFileSync(join(queriesDir, `${name}.sql`), 'utf8');
    const sql = rawSql.replaceAll(':gap_ms', String(Number.isFinite(gapMs) ? gapMs : 1_200_000));
    const result = await client.execute(sql);
    const rows = result.rows.map((row) => {
      const obj = {};
      for (const col of result.columns) {
        obj[col] = row[col];
      }
      return obj;
    });
    output[name] = rows;
    if (!jsonMode) {
      console.log(`\n=== ${name} ===`);
      console.table(rows);
    }
  }
  if (jsonMode) {
    console.log(JSON.stringify(output, null, 2));
  }
} finally {
  client.close();
}
