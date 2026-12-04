# ERP webhooks

The ERP sends outbound webhooks. The shop receives them at `POST /api/webhooks/erp`.

## Register the URL

In the ERP, open **Settings → Integrations** and set the webhook URL to the shop’s public HTTPS address:

`https://<shop-host>/api/webhooks/erp`

Locally that path is `http://localhost:3000/api/webhooks/erp`. The ERP requires HTTPS for a deployed shop. Subscribe to `stock.changed` (`stock:read`). Order events (`order.updated`, `order.shipped`, `order.cancelled`) can be left off until checkout exists; the receiver records them and does not act on them.

## Signing secret

The ERP signs each request. The same secret is the server-only environment variable `ERP_WEBHOOK_SECRET` (see `.env.example`). It never reaches the browser. The header is:

```http
X-ERP-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>">
X-ERP-Event: stock.changed
X-ERP-Delivery: <delivery id>
```

The shop rejects a bad signature with `401` and a timestamp older than five minutes with `400`. `X-ERP-Delivery` is stored in Redis for 48 hours (`SET NX EX 172800`). A duplicate delivery returns `204` and is not processed again.

## What the shop does

`stock.changed` carries SKUs only. The worker calls `GET /public/v1/availability`, upserts `Stock`, then revalidates the `stock` and `product:<sku>` caches. The HTTP handler writes `WebhookDelivery.receivedAt`, enqueues the job, and returns `204`. `processedAt` is set when the job finishes.

Check a local payload with:

```bash
node --import tsx scripts/test-webhook.ts
```
