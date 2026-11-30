import { createClient, type Client } from '@libsql/client/web';
import type { IngestEnv } from './env.ts';

export function createIngestClient(env: IngestEnv): Client {
  return createClient({
    url: env.tursoUrl,
    authToken: env.tursoToken,
  });
}
