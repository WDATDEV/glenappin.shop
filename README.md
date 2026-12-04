# Glen Appin shop

Headless storefront for Glen Appin. The ERP is the source of truth for SKU, price, stock, tax, and orders. The shop owns pages, the cart, the CMS, and search.

## Setup

```bash
pnpm install
cp .env.example .env
```

Fill in `.env`. Postgres must be running and the database named in `DATABASE_URL` must exist.

### Connect to ERP

1. `pnpm verify:erp`

That exchanges the client credentials and prints one product, one price, one availability row, and the channel config.

```bash
pnpm exec prisma migrate deploy
pnpm sync:catalog
pnpm dev
```

The shop is at [http://localhost:3000](http://localhost:3000).

## Environment

Validate happens at build time in `src/lib/env.ts`. A missing required key fails the build. Only `NEXT_PUBLIC_SITE_URL` may reach the browser.

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `ERP_BASE_URL` | ERP API base, including `/public/v1`. Server-only. |
| `ERP_CLIENT_ID` | ERP OAuth client |
| `ERP_CLIENT_SECRET` | ERP OAuth secret |
| `ERP_WEBHOOK_SECRET` | HMAC secret for inbound ERP webhooks |
| `UPSTASH_REDIS_REST_URL` | Redis REST URL for webhook dedupe |
| `UPSTASH_REDIS_REST_TOKEN` | Redis REST token |
| `NEXT_PUBLIC_SITE_URL` | Public site origin, used for canonical URLs |
| `CRON_SECRET` | Bearer token for `GET` or `POST /api/cron/sync` |
| `SANITY_PROJECT_ID` | Sanity project |
| `SANITY_DATASET` | Sanity dataset |
| `SANITY_STUDIO_PROJECT_ID` | Same project id, read by the studio bundle |
| `SANITY_STUDIO_DATASET` | Same dataset, read by the studio bundle |
| `SANITY_READ_TOKEN` | Server read token |
| `SANITY_WRITE_TOKEN` | Server write token |
| `SANITY_WEBHOOK_SECRET` | Sanity webhook signature secret |
| `MEILISEARCH_HOST` | Meilisearch origin, server-only |
| `MEILISEARCH_API_KEY` | Meilisearch key |
| `LOG_LEVEL` | Optional log level: `debug`, `info`, `warn`, or `error`. Defaults to `info`. |

## Catalogue sync

```bash
pnpm sync:catalog
```

That pulls products, prices, stock, and slugs from the ERP into Postgres. Reindex search with `pnpm search:index` after a sync when Meilisearch is running.

## Studio

```bash
pnpm studio
```

The studio is also mounted in the shop at `/studio`.

## Cron

`GET` or `POST /api/cron/sync` runs an incremental catalogue sync. Send:

```http
Authorization: Bearer <CRON_SECRET>
```

Point a scheduler at `https://<shop-host>/api/cron/sync` on an interval of a few minutes. The ERP sync feed lags the clock by 15 seconds, and webhooks cover stock between polls.

## Webhooks

In the ERP, open **Settings → Integrations** and register:

`https://<shop-host>/api/webhooks/erp`

Use the same signing secret as `ERP_WEBHOOK_SECRET`. Subscribe to `stock.changed`. Details, headers, and a local signed request are in [docs/webhooks.md](docs/webhooks.md).

```bash
node --import tsx scripts/test-webhook.ts
```

## Health

`GET /api/health` returns `{ db, erp, redis, cms }`. Each value is `ok` or `down`. The response is `503` when any dependency is down.

## What's not built yet

Checkout, orders, returns, and refunds are not built. `/checkout` is a stub: it shows the bag and a disabled pay button, and it does not charge a card or place an order. Tax stays with the ERP. Order webhooks (`order.updated`, `order.shipped`, `order.cancelled`) are recorded and ignored until checkout exists.
