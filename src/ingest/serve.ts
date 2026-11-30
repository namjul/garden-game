import { createIngestClient } from './createClient.ts';
import { parseIngestEnv } from './env.ts';
import { handleRequest } from './handleRequest.ts';

export async function handleIngestRequest(
  request: Request,
  bindings: unknown,
): Promise<Response> {
  const env = parseIngestEnv(bindings);
  const db = request.method === 'POST' ? createIngestClient(env) : undefined;
  return handleRequest(request, db, env);
}
