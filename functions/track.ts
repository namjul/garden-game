/// <reference types="@cloudflare/workers-types" />
import { handleIngestRequest } from '../src/ingest/serve.ts';

interface IngestBindings {
  readonly TURSO_DATABASE_URL: string;
  readonly TURSO_AUTH_TOKEN: string;
  readonly ALLOWED_ORIGINS: string;
}

export const onRequest: PagesFunction<IngestBindings> = async (context) => {
  try {
    return await handleIngestRequest(context.request, context.env);
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: 'internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
