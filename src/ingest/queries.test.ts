import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { IngestEnv } from './env.ts';
import { handleRequest } from './handleRequest.ts';

const { createClient } = createRequire(import.meta.url)(
  '@libsql/client/node',
) as typeof import('@libsql/client/node');

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const schemaSql = readFileSync(join(repoRoot, 'usage/schema.sql'), 'utf8');
const queriesDir = join(repoRoot, 'usage/queries');

describe('usage SQL reports', () => {
  let dbPath = '';
  let db: ReturnType<typeof createClient>;
  let env: IngestEnv;

  beforeEach(async () => {
    dbPath = join(tmpdir(), `garden-usage-queries-${Date.now()}-${Math.random()}.db`);
    db = createClient({ url: `file:${dbPath}` });
    await db.executeMultiple(schemaSql);
    env = {
      tursoUrl: `file:${dbPath}`,
      tursoToken: 'unused',
      allowedOrigins: ['https://garden-game.pages.dev'],
    };
  });

  afterEach(() => {
    db.close();
    rmSync(dbPath, { force: true });
  });

  async function ingest(
    payload: Record<string, unknown>,
    receivedAt: number,
    country = 'DE',
    ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
  ) {
    const res = await handleRequest(
      new Request('https://garden-game.pages.dev/track', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://garden-game.pages.dev',
          'cf-ipcountry': country,
          'user-agent': ua,
        },
        body: JSON.stringify(payload),
      }),
      db,
      env,
      () => receivedAt,
    );
    expect(res.status).toBe(204);
  }

  it('executes every report query and returns expected aggregates', async () => {
    const t0 = 1_764_500_000_000;

    await ingest(
      {
        visitorId: 'v1',
        runId: 'run-a',
        appVersion: '1.0.0',
        timestamp: '2026-11-30T10:00:00.000Z',
        stats: {
          v: 1,
          language: 'ENG',
          retrievalMode: 'both',
          configuredTrials: 4,
          skippedTraining: false,
          adaptiveScoring: false,
          enforceStartLock: true,
          fromSharedSeed: true,
          completed: false,
          seed: 'seed-1',
          counts: {
            trialsCompleted: 0,
            alloRecalls: 0,
            egoRecalls: 0,
            alloPointsSum: 0,
            egoPointsSum: 0,
            guideOpens: 1,
            shareCopies: 0,
          },
        },
      },
      t0,
      'DE',
    );

    await ingest(
      {
        visitorId: 'v1',
        runId: 'run-a',
        appVersion: '1.0.0',
        timestamp: '2026-11-30T10:05:00.000Z',
        stats: {
          v: 1,
          language: 'ENG',
          retrievalMode: 'both',
          configuredTrials: 4,
          skippedTraining: false,
          adaptiveScoring: false,
          enforceStartLock: true,
          fromSharedSeed: true,
          completed: true,
          seed: 'seed-1',
          counts: {
            trialsCompleted: 4,
            alloRecalls: 8,
            egoRecalls: 8,
            alloPointsSum: 64,
            egoPointsSum: 48,
            guideOpens: 1,
            shareCopies: 1,
          },
        },
      },
      t0 + 5 * 60_000,
      'DE',
    );

    await ingest(
      {
        visitorId: 'v1',
        runId: 'run-b',
        appVersion: '1.0.0',
        timestamp: '2026-11-30T11:00:00.000Z',
        stats: {
          v: 1,
          language: 'GER',
          retrievalMode: 'egocentric',
          configuredTrials: 12,
          skippedTraining: true,
          adaptiveScoring: true,
          enforceStartLock: false,
          fromSharedSeed: false,
          completed: false,
          seed: 'seed-2',
          counts: {
            trialsCompleted: 1,
            alloRecalls: 0,
            egoRecalls: 2,
            alloPointsSum: 0,
            egoPointsSum: 14,
            guideOpens: 0,
            shareCopies: 0,
          },
        },
      },
      t0 + 60 * 60_000,
      'DE',
    );

    await ingest(
      {
        visitorId: 'v2',
        runId: 'run-c',
        appVersion: '1.0.0',
        timestamp: '2026-11-30T12:00:00.000Z',
        stats: {
          v: 1,
          language: 'ENG',
          retrievalMode: 'both',
          configuredTrials: 60,
          skippedTraining: false,
          adaptiveScoring: true,
          enforceStartLock: true,
          fromSharedSeed: false,
          completed: false,
          seed: 'seed-3',
          counts: {
            trialsCompleted: 0,
            alloRecalls: 0,
            egoRecalls: 0,
            alloPointsSum: 0,
            egoPointsSum: 0,
            guideOpens: 0,
            shareCopies: 0,
          },
        },
      },
      t0 + 120 * 60_000,
      'AT',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    );

    const files = readdirSync(queriesDir).filter((f) => f.endsWith('.sql')).sort();
    expect(files).toHaveLength(6);

    const results: Record<string, Array<Record<string, unknown>>> = {};
    for (const file of files) {
      const name = basename(file, '.sql');
      const rawSql = readFileSync(join(queriesDir, file), 'utf8');
      const sql = rawSql.replaceAll(':gap_ms', '1200000');
      const res = await db.execute(sql);
      results[name] = res.rows.map((r) => {
        const row: Record<string, unknown> = {};
        for (const col of res.columns) row[col] = r[col];
        return row;
      });
    }

    expect(results['visitors-summary'][0]).toEqual({
      visitor_count: 2,
      returning_visitors: 1,
      total_return_sessions: 1,
    });

    expect(results['runs-and-funnel'][0]).toMatchObject({
      total_runs: 3,
      players_with_runs: 2,
      dropped_before_first_recall: 1,
      reached_round_1: 2,
      reached_round_4: 1,
      completed_runs: 1,
    });

    expect(results['feature-usage'][0]).toMatchObject({
      tracked_runs: 3,
      lang_eng: 2,
      lang_ger: 1,
      mode_both: 2,
      mode_ego_only: 1,
      skipped_training: 1,
      raw_scoring_runs: 1,
      unlocked_start_runs: 1,
      shared_seed_runs: 1,
      runs_with_guide: 1,
      runs_with_share_copy: 1,
    });

    const rawCompleted = results['performance-summary'].find(
      (r) => r.scoring_mode === 'raw' && r.run_status === 'completed',
    );
    expect(rawCompleted).toMatchObject({
      run_count: 1,
      total_allo_recalls: 8,
      avg_allo_points: 8,
      total_ego_recalls: 8,
      avg_ego_points: 6,
    });

    expect(results['environment-mix'].length).toBeGreaterThanOrEqual(2);
    expect(results['session-lengths'][0].session_count).toBe(3);
  });
});
