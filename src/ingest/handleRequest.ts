import type { Client } from '@libsql/client';
import * as Evolu from '@evolu/common';
import { UAParser } from 'ua-parser-js';
import { UsageSignal } from '../usage/schema.ts';
import type { IngestEnv } from './env.ts';

const MAX_BODY_BYTES = 8 * 1024;
const formatTypeError = Evolu.createFormatTypeError();

interface DerivedEnv {
  readonly country: string | undefined;
  readonly deviceType: string;
  readonly os: string | undefined;
  readonly browser: string | undefined;
}

function corsHeaders(origin: string | null, allowed: ReadonlyArray<string>): HeadersInit {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
  if (origin !== null && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  return headers;
}

function readCountry(request: Request): string | undefined {
  const cf = request.headers.get('CF-IPCountry');
  if (cf !== null && cf.length > 0 && cf !== 'XX' && cf !== 'T1') {
    return cf;
  }
  return undefined;
}

function mapDeviceType(deviceType: string | undefined): string {
  if (deviceType === 'mobile' || deviceType === 'tablet') {
    return deviceType;
  }
  if (deviceType === undefined || deviceType.length === 0) {
    return 'desktop';
  }
  return 'unknown';
}

function deriveEnv(request: Request): DerivedEnv {
  const ua = request.headers.get('User-Agent') ?? '';
  const parsed = new UAParser(ua).getResult();
  const osName = parsed.os.name;
  const browserName = parsed.browser.name;
  return {
    country: readCountry(request),
    deviceType: mapDeviceType(parsed.device.type),
    os: osName === undefined || osName.length === 0 ? undefined : osName,
    browser: browserName === undefined || browserName.length === 0 ? undefined : browserName,
  };
}

async function readBodyWithinLimit(request: Request): Promise<string | undefined> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength !== null) {
    const length = Number(contentLength);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
      return undefined;
    }
  }
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > MAX_BODY_BYTES) {
    return undefined;
  }
  return new TextDecoder().decode(buffer);
}

function jsonResponse(status: number, body: unknown, cors: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      'Content-Type': 'application/json',
    },
  });
}

async function insertSignal(
  db: Client,
  signal: UsageSignal,
  env: DerivedEnv,
  receivedAt: number,
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO signals (
      visitor_id, run_id, received_at, country, device_type, os, browser, app_version, stats
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      signal.visitorId,
      signal.runId,
      receivedAt,
      env.country ?? null,
      env.deviceType,
      env.os ?? null,
      env.browser ?? null,
      signal.appVersion,
      JSON.stringify(signal.stats),
    ],
  });
}

export async function handleRequest(
  request: Request,
  db: Client | undefined,
  env: IngestEnv,
  now: () => number = Date.now,
): Promise<Response> {
  const origin = request.headers.get('Origin');
  const cors = corsHeaders(origin, env.allowedOrigins);
  const url = new URL(request.url);

  if (request.method === 'OPTIONS') {
    if (origin === null || !env.allowedOrigins.includes(origin)) {
      return new Response(null, { status: 403, headers: cors });
    }
    return new Response(null, { status: 204, headers: cors });
  }

  if (request.method !== 'POST' || url.pathname !== '/track') {
    return jsonResponse(404, { error: 'not found' }, cors);
  }

  if (db === undefined) {
    throw new Error('Turso client required for POST');
  }

  if (origin !== null && !env.allowedOrigins.includes(origin)) {
    return jsonResponse(403, { error: 'origin not allowed' }, cors);
  }

  const raw = await readBodyWithinLimit(request);
  if (raw === undefined) {
    return jsonResponse(400, { error: 'body too large' }, cors);
  }

  const json = Evolu.parseJson(raw);
  if (!json.ok) {
    return jsonResponse(400, { error: 'invalid json' }, cors);
  }

  const parsed = UsageSignal.fromUnknown(json.value);
  if (!parsed.ok) {
    return jsonResponse(400, { error: formatTypeError(parsed.error) }, cors);
  }

  const derived = deriveEnv(request);
  await insertSignal(db, parsed.value, derived, now());
  return new Response(null, { status: 204, headers: cors });
}
