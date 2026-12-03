# ERP developer guide

Call the public API from the shop server only. The spec is [openapi.json](openapi.json). `ERP_BASE_URL` is the full base, including `/public/v1`, for example `https://erp-rosy-two.vercel.app/public/v1`. A GET to that path without a Bearer token may redirect to the staff sign-in page. That is normal.

The ERP is the source of truth for SKU, price, stock, tax, orders, fulfilment, and accounts. The shop owns pages, cart state, checkout orchestration, card payment, CMS content, and the search index.

There is no `GET /products/:sku`. There are no images, descriptions, SEO fields, a category list, or parent/child links on `/products`. Descriptions come from `/sync/items`. Content for the shop comes from the CMS. There is no server-side cart, no shipping-rate calculation, no payment capture, and no coupon engine on this API. Returns and refunds are not on `/public/v1`.

## Authentication

`POST /oauth/token` with `grant_type`, `client_id`, and `client_secret`. The token is a Bearer JWT, valid for 15 minutes (`expires_in: 900`). Send `Authorization: Bearer …` on every other call. Scopes are a space-separated string on the token.

On 401, drop the cached token and retry once. On 429 or 503, wait for `Retry-After` and retry at most 3 times.

## Money and quantities

Prices, tax, totals, and quantities are decimal strings (`"24.00"`, `"2"`). Do not parse them with `Number`, `parseFloat`, or `parseInt`.

## Catalogue

`GET /products` pages with `limit` 1–100 (default 50) and `cursor`. Follow `nextCursor` until it is null. The cursor is the last SKU.

`GET /prices` and `GET /availability` take up to 50 comma-separated SKUs. An unknown or unpriced SKU has `price: null`. Services, non-stock items, and unknown SKUs have `tracked: false` and `available: null`.

## Orders

`POST /orders` needs `orders:write` and an `Idempotency-Key` header matching `^[A-Za-z0-9_.:-]{8,128}$`. The ERP sets price and tax. A shortfall becomes a back order. The same key and body returns the original order with `Idempotent-Replay: true`.

`GET /orders/{id}` reads an order this app placed. `POST /orders/{id}/cancel` cancels it until the warehouse is working on it.

`GET /channel/config` and `POST /channel/orders` are for a trusted channel that already charged the customer (`orders:paid-prices`). Checkout in this shop does not call them yet.

## Sync

`GET /sync/items` returns changes oldest first, with `nextCursor` and `hasMore`. Omit both `since` and `cursor` for a full copy. Do not send both. Changes appear after about 15 seconds. `POST /sync/items` upserts by `externalId`, at most 100 records.

The same pattern exists for `/sync/customers` and `/sync/suppliers`. The shop does not sync those.

## Errors

Errors are `{ "error": { "code", "message", "details"?, "correlationId"? } }`. Branch on `code`. Quote `correlationId` when reporting a failure.
