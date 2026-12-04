The storefront should talk only to the public integration API. The ERP stays the system of record for SKU, price, stock, tax, orders, fulfilment, and accounts. The shop owns the page, the cart, checkout, and card payment.

There is no published OpenAPI file. The contract below is what `/public/v1` actually implements.

## 1. API and access

**Protocol.** REST/JSON only. No GraphQL, SOAP, or RPC on this surface.

**Base URL.** The API process, default `http://localhost:4000`, path prefix `/public/v1`. Production is whatever host fronts that process (Caddy in the deploy setup). There is no separate public hostname in the repo.

**Documentation.** No OpenAPI/Swagger spec is generated. The staff desk API is a different, private surface and must not be called from the shop. It exposes cost, credit, and other internal fields, and it accepts staff tokens.

**Sandbox.** There is no hosted sandbox product. Locally, `pnpm demo:seed` creates a workspace named `demo`. For a real test tenant, a staff user creates an app under **Settings → Integrations**. The client id and secret are shown once.

**Authentication.** OAuth2 client-credentials, then a short-lived bearer JWT.

```http
POST /public/v1/oauth/token
Content-Type: application/json

{ "grant_type": "client_credentials", "client_id": "erp_ck_…", "client_secret": "erp_cs_…" }
```

```json
{ "access_token": "…", "token_type": "Bearer", "expires_in": 900, "scope": "catalog:read prices:read stock:read orders:read orders:write" }
```

The token lasts 15 minutes. It is a different token type from a staff login, so the two cannot be swapped. Send `Authorization: Bearer …` on every other call. Call this from the Next.js server only. A secret in browser or mobile code is public, and CORS is limited to the ERP web app’s origin.

Scopes are deny-by-default on one client. Create two clients if you want a read-only key and a write key:

| Scope | Allows |
|---|---|
| `catalog:read` / `catalog:write` | Product feed; create/update items via sync |
| `prices:read` | Prices on the app’s price list |
| `stock:read` | Availability for the app’s warehouse |
| `orders:read` / `orders:write` | Read or place/cancel this app’s orders |
| `orders:paid-prices` | Place an order at the amounts the shop already charged |
| `customers:read` / `customers:write` | Customer sync |
| `suppliers:read` / `suppliers:write` | Supplier sync (not needed for a shop) |

There are no admin or finance scopes. Each app is bound to one company, one warehouse, one selling price list, and one customer account. An optional IP allowlist is designed but not enforced.

Rotating the secret keeps the previous secret valid for 24 hours. Revoke takes effect on the next request.

**Limits.**

- Authenticated calls: 300 requests per minute per app, token bucket, burst of 30. `429` with `Retry-After` and `error.code = "RATE_LIMITED"`. The limiter is in memory on each API process, not shared across instances.
- Token endpoint: 60 attempts per minute per client id and IP, burst of 6.
- JSON body limit: 5 MB.
- Product and sync pages: `limit` 1–100, default 50.
- Price and stock lookups: up to 50 SKUs per request.
- Orders: 1–100 lines.
- Sync writes: 1–100 records per batch.

**Pagination.**

- `GET /public/v1/products`: cursor is the last SKU. `nextCursor` is `null` on the last page. Max 100.
- Sync feeds (`/sync/items`, `/sync/customers`): opaque `nextCursor`, plus `hasMore`. The feed stops 15 seconds behind the clock so a late commit is not skipped. Send `cursor` or `since`, not both.

**Webhooks.** Outbound only, configured by staff on the app (one HTTPS URL). Events: `order.updated`, `order.shipped`, `order.cancelled`, `stock.changed`. `stock.changed` needs `stock:read`; the order events need `orders:read`.

```http
POST https://shop.example/hooks/erp
Content-Type: application/json
X-ERP-Event: order.shipped
X-ERP-Delivery: <delivery uuid>
X-ERP-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>">
```

```json
{
  "id": "delivery-uuid",
  "type": "order.shipped",
  "createdAt": "2026-12-03T12:00:00.000Z",
  "data": {
    "orderId": "…",
    "number": "SO-00042",
    "reference": "shop-1001",
    "status": "SUBMITTED",
    "fulfilment": "DELIVERED",
    "shipments": [{ "carrier": "DPD", "trackingNumber": "15501234567890", "trackingLink": "https://…" }]
  }
}
```

`stock.changed` data is `{ "skus": ["TEE-RED-M"] }` only. Read the quantity from `GET /availability`. Verify the HMAC on the raw body and reject old timestamps. Answer 2xx. Retries: 8 attempts, delays 30s, 2m, 10m, 30m, 2h, 6h, 12h. There is no inbound webhook from the shop.

Do not poll the ERP on every page view. Cache the catalogue, prices, and stock in the storefront, refresh from webhooks, and call availability live only at checkout. If webhooks are down, a few minutes between catalogue polls is enough; the sync feed will not show changes newer than 15 seconds.

## 2. Products and catalog

Sellable rows are flat. A variant is its own item. Template (parent) items are excluded from the public catalogue.

`GET /public/v1/products?limit=50&cursor=<sku>`

```json
{
  "items": [
    {
      "sku": "TEE-RED-M",
      "name": "T-shirt",
      "type": "STOCK",
      "uom": "EA",
      "category": "Clothing / T-shirts",
      "attributes": { "Size": "M", "Colour": "Red" }
    }
  ],
  "nextCursor": "TEE-RED-M"
}
```

| Field | Meaning |
|---|---|
| `type` | `STOCK`, `NON_STOCK`, or `SERVICE` |
| `uom` | Base unit (`EA`, `KG`, …) |
| `category` | One category, as a path. `null` if unset. An item has at most one category. Categories are a tree. There is no category-list endpoint. |
| `attributes` | Variant axes only. `null` on a standalone item. |

There is no `GET /products/:sku`. The stable public key is the **SKU** (unique per workspace, max 64 characters). Use that as the storefront key. Internal UUIDs are not returned on this feed. Do not use the SKU as a URL slug unless you normalise it yourself; it is a business code, not a slug, and it can change through the sync API.

Barcodes (several per item, unique in the workspace, optionally for a pack unit) and GTIN/EAN exist in the ERP. They are not on the public product payload. The sync feed also omits them.

**Variants.** A template item lists the axes (`Size`, `Colour`). Each variant is a separate SKU with `attributes`, its own stock, price, and barcodes. The public product object does not include the parent SKU or template id, so the shop cannot rebuild the parent/child link from this API. Closest workaround: a SKU convention (`TEE-RED-M`) or keep the parent map in the storefront/CMS. Staff data has the link; the public API does not.

**Images and copy.** Not served by the public API. Files can be attached to an item inside the ERP, but those URLs are staff-authenticated, not public CDN links, and there is no storefront ordering field. Descriptions exist on the item and are returned only by `GET /public/v1/sync/items` (`description`, `weightKg`, `tracking`, `status`, `updatedAt`). There is no SEO title, meta description, or brand entity. Marketing copy, images, and SEO should live in the storefront or CMS. That matches how the Shopify connector is designed.

The sync item shape:

```json
{
  "sku": "TEE-RED-M",
  "externalId": "shop_99",
  "name": "T-shirt",
  "description": "Organic cotton",
  "type": "STOCK",
  "uom": "EA",
  "tracking": "NONE",
  "status": "ACTIVE",
  "category": "Clothing / T-shirts",
  "attributes": { "Size": "M", "Colour": "Red" },
  "weightKg": "0.180",
  "updatedAt": "2026-12-03T12:00:00.000Z"
}
```

`status` is `ACTIVE` or `DISCONTINUED`. Discontinued items drop off `GET /products` but still appear in the sync feed.

## 3. Pricing, tax, and currency

Money is a **decimal string**, never an integer of minor units and never a float. Currency comes from the app’s selling price list (one currency per list). The company has a base currency; other currencies can be enabled. UK VAT is the first tax pack. The price list has `pricesIncludeTax`.

`GET /public/v1/prices?skus=TEE-RED-M,TEE-RED-L` (`prices:read`)

```json
{
  "currency": "GBP",
  "pricesIncludeTax": true,
  "items": [
    { "sku": "TEE-RED-M", "price": "24.00", "uom": "EA" },
    { "sku": "UNKNOWN", "price": null, "uom": null }
  ]
}
```

`price` is the net unit price **for quantity 1** after the customer-group discount on the app’s shared customer account. It does not apply quantity breaks. Unknown, discontinued, and template SKUs come back as `null`.

Price lists support quantity breaks (`minQty`), date ranges, unit conversions, and a customer-group percent discount. There is no per-person price on this endpoint: every anonymous visitor gets the app’s price list and that one customer group. A different wholesale site needs its own app, pointed at a different price list and customer.

**Tax is computed by the ERP**, from the company country, the item’s tax category, the customer’s tax category, the date, and `pricesIncludeTax`. Tax is rounded per rate per document. The price endpoint does not return tax amounts.

For a shop that charges the customer itself, use `POST /public/v1/channel/orders`. The ERP re-prices and re-taxes the lines and refuses the order unless currency, gross, and tax match to the penny (`422`, code `TOTALS_MISMATCH`). Read `GET /public/v1/channel/config` first (`orders:paid-prices`):

```json
{ "currency": "GBP", "pricesIncludeTax": true, "country": "GB" }
```

The storefront should display and charge amounts the ERP will reproduce. Do not run a second tax engine.

**Discounts.** No coupon codes and no promotion engine on the API. A group discount is applied automatically. On a channel order the shop can send a line discount as `unitPrice`, `netUnitPrice`, and `discountPercent` (`netUnitPrice` ≤ `unitPrice`, percent ≤ 100). The ERP checks that the resulting tax and gross match `expected`.

## 4. Inventory and availability

`GET /public/v1/availability?skus=TEE-RED-M` (`stock:read`)

```json
{
  "items": [
    { "sku": "TEE-RED-M", "tracked": true, "available": "12" },
    { "sku": "GIFT-WRAP", "tracked": false, "available": null }
  ]
}
```

`available` is on-hand minus reserved, minus the app’s safety buffer, floored at zero, in the item’s base unit, for **the one warehouse on the app**. It is not a sum across warehouses. On-hand and reserved are not returned (they include internal figures). Non-stock and service items are `tracked: false`.

Call this from the server at checkout. Placing the order reserves what it can. A shortfall does not reject the order: the line comes back with `backOrderedQty`, and `reservedQty` is what was actually held. Oversell policy beyond the safety buffer is still an open product question.

Stock changes emit `stock.changed` with the SKUs. There is no quantity in the webhook, so one availability call after the event is the update. Volume is whatever the warehouse does that day; the webhook is the subscription, not a fixed poll.

## 5. Customers and addresses

The order API does not create a shopper and does not accept a customer id. Every order is booked to the single customer account configured on the app (the “web sales” account), with the delivery address stored on the order. Guest checkout is that model: the storefront may keep the shopper account; the ERP does not need one person per buyer.

`reference` on the order (max 100 characters) is the shop’s order number. Store the returned `id` yourselves. There is no “orders for this email” endpoint.

A separate sync API can create and update customer records, but those records are not who the order is sold to unless that record is the app’s configured customer.

`POST /public/v1/sync/customers` (`customers:write`), batch of up to 100, matched by your `externalId`:

```json
{
  "dryRun": false,
  "linkExisting": false,
  "records": [{
    "externalId": "shop_user_42",
    "name": "Ada Lovelace",
    "kind": "INDIVIDUAL",
    "email": "ada@example.com",
    "phone": "+447700900123",
    "address": {
      "addressLine1": "1 Example Street",
      "addressLine2": null,
      "city": "London",
      "region": null,
      "postcode": "SW1A 1AA",
      "country": "GB"
    }
  }]
}
```

Required to create: `externalId`, `name`, `kind` (`ORGANISATION` or `INDIVIDUAL`). Optional: `code` (max 20), `email`, `phone`, `taxId`, `currency` (ISO 4217; fixed once a credit limit exists), `active`, and one address. The address becomes the default. The ERP also stores billing vs shipping defaults and several addresses, but this payload only sets the default address. Credit limit, payment terms, price list, tax category, and on-hold cannot be written here.

`GET /public/v1/sync/customers?cursor=…` returns the same public fields plus `code`, `addresses` (with `isDefaultBilling` and `isDefaultShipping`), and `updatedAt`.

## 6. Cart and orders

There is no server-side cart. Keep the cart in the storefront. Submit once, when the order is placed.

Two create endpoints, both requiring `Idempotency-Key` (8–128 characters: letters, digits, `_ . : -`).

**ERP prices the order** — `POST /public/v1/orders` (`orders:write`). Use this when the shop displays ERP prices and does not take payment itself.

```json
{
  "reference": "shop-1001",
  "shippingAddress": {
    "label": "Delivery",
    "addressLine1": "1 Example Street",
    "addressLine2": null,
    "city": "London",
    "region": null,
    "postcode": "SW1A 1AA",
    "country": "GB"
  },
  "lines": [{ "sku": "TEE-RED-M", "qty": "2" }]
}
```

**Shop already charged the customer** — `POST /public/v1/channel/orders` (`orders:paid-prices`). This is the one a headless checkout should use. It skips the credit check (`prepaid`) and keeps the paid line amounts. Currency, `gross`, and `tax` must match the ERP’s own calculation.

```json
{
  "reference": "shop-1001",
  "shippingAddress": {
    "label": "Delivery",
    "addressLine1": "1 Example Street",
    "city": "London",
    "postcode": "SW1A 1AA",
    "country": "GB"
  },
  "lines": [{
    "sku": "TEE-RED-M",
    "qty": "2",
    "unitPrice": "24.00",
    "netUnitPrice": "20.00",
    "discountPercent": "16.6667"
  }],
  "expected": { "currency": "GBP", "gross": "48.00", "tax": "8.00" }
}
```

`qty`, prices, and totals are decimal strings. There is no shipping-charge field. A delivery charge only hits the ERP total if you add it as its own line (a `SERVICE` SKU). Country is ISO 3166-1 alpha-2.

Success is `201` the first time and `200` with `Idempotent-Replay: true` when the same key and body are retried. The same key with a different body is `422` `IDEMPOTENCY_KEY_REUSED`. A request still in flight is `409` `IDEMPOTENCY_IN_PROGRESS`.

```json
{
  "id": "6f1c…",
  "number": "SO-00042",
  "status": "SUBMITTED",
  "fulfilment": "NOT_DELIVERED",
  "reference": "shop-1001",
  "currency": "GBP",
  "pricesIncludeTax": true,
  "netTotal": "40.00",
  "taxTotal": "8.00",
  "grossTotal": "48.00",
  "shippingAddress": { "label": "Delivery", "addressLine1": "1 Example Street", "addressLine2": null, "city": "London", "region": null, "postcode": "SW1A 1AA", "country": "GB" },
  "shipments": [],
  "createdAt": "2026-12-03T12:00:00.000Z",
  "lines": [{
    "sku": "TEE-RED-M",
    "description": "T-shirt",
    "uom": "EA",
    "qty": "2",
    "unitPrice": "20.00",
    "net": "40.00",
    "tax": "8.00",
    "gross": "48.00",
    "deliveredQty": "0",
    "backOrderedQty": "0"
  }]
}
```

`unitPrice` on the way out is the net unit price (after discount).

**Status model.** Not a payment pipeline. Payment happens in the shop before you call the channel endpoint.

| `status` | Meaning |
|---|---|
| `SUBMITTED` | Accepted, stock reserved where it was available |
| `CANCELLED` | Cancelled before or instead of delivery |
| `CLOSED` | Partly delivered, remainder no longer wanted |

| `fulfilment` | Meaning |
|---|---|
| `NOT_DELIVERED` | Nothing shipped |
| `PART_DELIVERED` | Some quantity shipped |
| `DELIVERED` | Fully shipped |

There is no `paid`, `processing`, or `delivered-to-customer` status. “Shipped” is `fulfilment` plus `shipments[]`. Courier delivery scans are not written back yet.

`GET /public/v1/orders/:id` (`orders:read`) returns the same object, including tracking once booked. The id is the UUID from create, not the human `number`. An app can read only orders it created. There is no order list; keep the ids in the shop for the account page and confirmation email. `order.updated`, `order.shipped`, and `order.cancelled` carry id, number, reference, status, fulfilment, and shipments. Fetch the order for line detail.

## 7. Payments and shipping

The ERP does not capture cards and has no Stripe or Adyen connection on this API. The shop charges the customer. Card data must not be sent. A channel order is stored as prepaid, so the shared web account’s credit limit is not applied. Recording the gateway fee and the bank payout is internal accounting, not a storefront call.

Shipping rates are not calculated by the ERP. No rate-shop endpoint and no live courier rating (the shipping adapter is manual). The storefront chooses the method and the price. After the warehouse picks and packs, staff book a consignment. Tracking then appears on the order and on `order.shipped`:

```json
"shipments": [{ "carrier": "DPD", "trackingNumber": "15501234567890", "trackingLink": "https://track.example/15501234567890" }]
```

A cancelled booking removes that row and sends `order.updated`.

## 8. Returns, cancellations, and refunds

**Cancel** is the only storefront write: `POST /public/v1/orders/:id/cancel` (`orders:write`).

```json
{ "reason": "Customer changed their mind" }
```

This works while the order is `SUBMITTED` and nothing has been delivered and the warehouse has not started picking. Once a pick list exists, the API returns `422` `IN_WAREHOUSE`. Cancelling twice returns the cancelled order. The webhook is `order.cancelled`.

**Returns and refunds** are staff operations, not public routes. A customer return is raised against a delivery (`DRAFT` → `SUBMITTED` or `CANCELLED`), stock comes back, and a credit note is raised. A refund is a receivables document. The shop cannot open a return, read return status, or trigger a refund through `/public/v1`. Workaround until that exists: a support request in the shop, processed in the ERP, with the outcome emailed by the shop.

## 9. Non-functional

**Uptime.** No published SLA. This API is part of the ERP going live for the first UK customer around the end of January 2027. A suspended workspace rejects app tokens immediately.

**Errors.** Every failure is:

```json
{ "error": { "code": "TOTALS_MISMATCH", "message": "The ERP worked out GBP 48.00 with 8.00 tax, but the shop charged GBP 48.00 with 7.20 tax", "correlationId": "…" } }
```

Typical codes: `401` bad or missing token, `403` missing scope, `404` not found (including another app’s order), `409` idempotency in progress, `422` domain rejection (`IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_KEY_REUSED`, `TOTALS_MISMATCH`, `CUSTOMER_ON_HOLD`, `IN_WAREHOUSE`), `429` rate limit, `503` `BUSY` when the database is saturated (`Retry-After: 5`). Validation failures use the HTTP status name as `code`. `5xx` messages stay generic.

**Privacy.** UK GDPR applies. The shop should store the minimum account data it needs. Do not send card numbers. The public order payload has no cost, margin, supplier, or credit limit. Names, email, addresses, and phone on synced customers are personal data. Export and erasure are supported in the product direction; retention after a tenant leaves is not yet a fixed policy (it will be in the data-processing agreement). Do not cache personal order data in a shared CDN.

**Credentials.** There is no staging-to-production key promotion. Each workspace has its own clients. Create a client in the test workspace and another in production. Rotation overlaps for 24 hours.

## Storefront endpoint list

| Method | Path | Scope |
|---|---|---|
| `POST` | `/public/v1/oauth/token` | none |
| `GET` | `/public/v1/products` | `catalog:read` |
| `GET` | `/public/v1/prices?skus=` | `prices:read` |
| `GET` | `/public/v1/availability?skus=` | `stock:read` |
| `GET` | `/public/v1/channel/config` | `orders:paid-prices` |
| `POST` | `/public/v1/orders` | `orders:write` |
| `POST` | `/public/v1/channel/orders` | `orders:paid-prices` |
| `GET` | `/public/v1/orders/:id` | `orders:read` |
| `POST` | `/public/v1/orders/:id/cancel` | `orders:write` |
| `GET`/`POST` | `/public/v1/sync/items` | `catalog:read` / `catalog:write` |
| `GET`/`POST` | `/public/v1/sync/customers` | `customers:read` / `customers:write` |

Webhooks are not a request the shop makes. Staff register the URL.

## Working examples

The Shopify connector is a separate app. It uses this same `/public/v1` API with `orders:paid-prices`, one shared web-sales customer per store, and stock and tracking webhooks. It is not in this repository. No marketplace (Amazon, eBay) or mobile app is connected. Courier APIs are not connected yet; labels are booked manually and tracking is written back onto the order.
