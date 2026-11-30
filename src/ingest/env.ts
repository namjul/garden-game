import * as Evolu from '@evolu/common';

const IngestBindingsSchema = Evolu.object({
  TURSO_DATABASE_URL: Evolu.NonEmptyString,
  TURSO_AUTH_TOKEN: Evolu.NonEmptyString,
  ALLOWED_ORIGINS: Evolu.NonEmptyString,
});

const formatTypeError = Evolu.createFormatTypeError();

export interface IngestEnv {
  readonly tursoUrl: string;
  readonly tursoToken: string;
  readonly allowedOrigins: ReadonlyArray<string>;
}

export function parseIngestEnv(bindings: unknown): IngestEnv {
  const record =
    typeof bindings === 'object' && bindings !== null
      ? (bindings as Record<string, unknown>)
      : {};

  const parsed = IngestBindingsSchema.fromUnknown({
    TURSO_DATABASE_URL: record.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN: record.TURSO_AUTH_TOKEN,
    ALLOWED_ORIGINS: record.ALLOWED_ORIGINS,
  });
  if (!parsed.ok) {
    throw new Error(`Invalid ingest environment: ${formatTypeError(parsed.error)}`);
  }

  const allowedOrigins = parsed.value.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== '*');

  if (allowedOrigins.length === 0) {
    throw new Error('ALLOWED_ORIGINS must list at least one explicit origin');
  }

  return {
    tursoUrl: parsed.value.TURSO_DATABASE_URL,
    tursoToken: parsed.value.TURSO_AUTH_TOKEN,
    allowedOrigins,
  };
}
