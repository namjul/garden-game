# Usage Tracking

Append-only, privacy-preserving usage and performance tracking backed by Turso and served via a Cloudflare Pages Function (`functions/track.ts` → `POST|OPTIONS /track`).

## Endpoints & Validation

- `OPTIONS /track` — CORS preflight checked against exact `ALLOWED_ORIGINS` (no `*`). Returns `204` or `403`.
- `POST /track` — accepts `UsageSignal` JSON (`≤ 8 KiB`), validated with `@evolu/common` ([src/usage/schema.ts](../src/usage/schema.ts)). Returns `204` on success, `400` on invalid/oversized/unknown-key payloads, `403` on disallowed origins.

## Privacy Guarantees

- Stores only coarse `country` (from `CF-IPCountry`, excluding `XX`/`T1`), `device_type`, `os`, and `browser` (derived via `ua-parser-js`).
- Never persists IP addresses, raw User-Agent strings, movement coordinates, or individual drop locations.
- `visitor_id` is a random anonymous UUID in `localStorage`. `received_at` is server Unix ms (UTC) and drives session-gap derivation at query time.
- When `VITE_USAGE_ENDPOINT` is unset, tracking is a no-op so static forks work without any backend.

## Provisioning (First-Time Setup)

Run the interactive wizard to create the Turso database, apply `usage/schema.sql`, configure local `fnox` / `.env` credentials, and set up the Cloudflare Pages project:

```bash
./scripts/setup-usage-wizard.sh
```

### Cloudflare Pages Environment Variables

Set these on **both Production and Preview** in Cloudflare Pages:

| Name | Type | Purpose |
| --- | --- | --- |
| `TURSO_DATABASE_URL` | Secret | LibSQL/Turso database URL (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Secret | Database auth token for that Turso DB |
| `ALLOWED_ORIGINS` | Text | Comma-separated exact origins, e.g. `https://garden-game.pages.dev` |
| `VITE_USAGE_ENDPOINT` | Text (build env) | `/track` (same-origin on Cloudflare Pages) |

## Local Development

Local dev reads `ALLOWED_ORIGINS` and `VITE_USAGE_ENDPOINT` from [mise.development.toml](../mise.development.toml) and Turso secrets from `fnox.toml`:

```bash
export MISE_ENV=development

# Terminal 1 — Cloudflare Pages Function (/track on :8788)
mise run dev:pages

# Terminal 2 — Vite app (:5173 posting to http://127.0.0.1:8788/track)
mise run dev
```

Smoke test against local Pages dev:

```bash
curl -sI -X OPTIONS -H 'Origin: http://localhost:5173' http://127.0.0.1:8788/track
curl -s -X POST http://127.0.0.1:8788/track \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:5173' \
  -d @usage/fixture.json -w '\n%{http_code}\n'
```

Expect `204` for both.

## SQL Reports

Queries live in [usage/queries/](../usage/queries/) (`:gap_ms` defaults to `1200000` = 20 minutes):

```bash
mise run usage:report -- list
mise run usage:report -- visitors-summary
mise run usage:report -- runs-and-funnel
mise run usage:report -- performance-summary
mise run usage:report -- all
mise run usage:report -- --json all 1200000 | jq .
```

## GitHub Pages Redirect Cutover

Once Cloudflare Pages is live and verified, switch `.github/workflows/deploy-pages.yml` to publish `redirect/index.html` (with `__TARGET_URL__` replaced by your Cloudflare Pages URL) so previously shared `https://namjul.github.io/garden-game/?seed=...` links forward with their `?seed=...` query parameters preserved.
