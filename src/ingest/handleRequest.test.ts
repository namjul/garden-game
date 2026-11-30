import { readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseIngestEnv, type IngestEnv } from './env.ts';
import { handleRequest } from './handleRequest.ts';

const { createClient } = createRequire(import.meta.url)(
  '@libsql/client/node',
) as typeof import('@libsql/client/node');

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const schema = readFileSync(join(repoRoot, 'usage/schema.sql'), 'utf8');
const fixture = readFileSync(join(repoRoot, 'usage/fixture.json'), 'utf8');

describe('parseIngestEnv', () => {
  it('parses valid bindings, ignores extra runtime keys like ASSETS, and strips wildcards', () => {
    const env = parseIngestEnv({
      TURSO_DATABASE_URL: 'libsql://example.turso.io',
      TURSO_AUTH_TOKEN: 'secret-token',
      ALLOWED_ORIGINS: ' https://garden-game.pages.dev , *, http://localhost:5173 ',
      ASSETS: { fetch: () => new Response() },
      VITE_USAGE_ENDPOINT: '/track',
    });
    expect(env.allowedOrigins).toEqual(['https://garden-game.pages.dev', 'http://localhost:5173']);
  });

  it('throws on missing or wildcard-only origins', () => {
    expect(() =>
      parseIngestEnv({
        TURSO_DATABASE_URL: 'libsql://example.turso.io',
        TURSO_AUTH_TOKEN: 'secret',
        ALLOWED_ORIGINS: '*',
      }),
    ).toThrow();
    expect(() => parseIngestEnv({})).toThrow();
  });
});

describe('handleRequest', () => {
  let dbPath = '';
  let db: ReturnType<typeof createClient>;
  let env: IngestEnv;

  beforeEach(async () => {
    dbPath = join(tmpdir(), `garden-usage-ingest-${Date.now()}-${Math.random()}.db`);
    db = createClient({ url: `file:${dbPath}` });
    await db.executeMultiple(schema);
    env = {
      tursoUrl: `file:${dbPath}`,
      tursoToken: 'unused',
      allowedOrigins: ['http://localhost:5173'],
    };
  });

  afterEach(() => {
    db.close();
    rmSync(dbPath, { force: true });
  });

  const post = (
    body: string,
    headers: Record<string, string> = {},
    fixedNow = 1_764_500_000_000,
  ): Promise<Response> =>
    handleRequest(
      new Request('http://localhost/track', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:5173',
          'user-agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          'cf-ipcountry': 'DE',
          'x-forwarded-for': '203.0.113.42',
          ...headers,
        },
        body,
      }),
      db,
      env,
      () => fixedNow,
    );

  it('inserts valid signals, derives coarse environment, and rejects invalid requests', async () => {
    const ok1 = await post(fixture);
    const ok2 = await post(fixture, { 'cf-ipcountry': 'XX' }, 1_764_500_060_000);
    const badJson = await post('{');
    const badSchema = await post(JSON.stringify({ v: 999 }));
    const oversized = await post('x'.repeat(9 * 1024));
    const forbidden = await post(fixture, { origin: 'https://evil.example' });
    const notFound = await handleRequest(
      new Request('http://localhost/other', { method: 'POST' }),
      db,
      env,
    );
    const optionsOk = await handleRequest(
      new Request('http://localhost/track', {
        method: 'OPTIONS',
        headers: { origin: 'http://localhost:5173' },
      }),
      undefined,
      env,
    );
    const optionsForbidden = await handleRequest(
      new Request('http://localhost/track', {
        method: 'OPTIONS',
        headers: { origin: 'https://evil.example' },
      }),
      undefined,
      env,
    );

    expect(ok1.status).toBe(204);
    expect(ok1.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
    expect(ok1.headers.get('Vary')).toBe('Origin');
    expect(ok2.status).toBe(204);
    expect(badJson.status).toBe(400);
    expect(badSchema.status).toBe(400);
    expect(oversized.status).toBe(400);
    expect(forbidden.status).toBe(403);
    expect(notFound.status).toBe(404);
    expect(optionsOk.status).toBe(204);
    expect(optionsForbidden.status).toBe(403);

    const rows = await db.execute(
      'SELECT visitor_id, run_id, received_at, country, device_type, os, browser, app_version, stats FROM signals ORDER BY id',
    );
    expect(rows.rows).toHaveLength(2);
    expect(rows.rows[0].visitor_id).toBe('visitor-fixture-1');
    expect(rows.rows[0].run_id).toBe('run-fixture-1');
    expect(rows.rows[0].received_at).toBe(1_764_500_000_000);
    expect(rows.rows[0].country).toBe('DE');
    expect(rows.rows[0].device_type).toBe('desktop');
    expect(rows.rows[0].browser).toBe('Chrome');
    expect(rows.rows[1].country).toBeNull();

    const serialized = JSON.stringify(rows.rows);
    expect(serialized).not.toContain('203.0.113.42');
    expect(serialized).not.toContain('AppleWebKit');
  });

  it('rejects unknown extra keys on stats or counts', async () => {
    const withExtra = JSON.parse(fixture) as Record<string, unknown>;
    (withExtra.stats as Record<string, unknown>).extraField = 'nope';
    const res = await post(JSON.stringify(withExtra));
    expect(res.status).toBe(400);
  });
});
