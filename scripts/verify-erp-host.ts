import "dotenv/config";

const base = process.env.ERP_BASE_URL;
const clientId = process.env.ERP_CLIENT_ID;
const clientSecret = process.env.ERP_CLIENT_SECRET;

const requiredScopes = ["catalog:read", "prices:read", "stock:read"];
const optionalScopes = ["orders:read", "orders:write", "orders:paid-prices", "customers:read"];

if (!base || !clientId || !clientSecret) {
  fail("Missing ERP_BASE_URL, ERP_CLIENT_ID, or ERP_CLIENT_SECRET");
}

const token = await requestToken(base, clientId, clientSecret);
const product = await firstProduct(base, token);
console.log(`${product.sku} ${product.name} ${product.type}`);

const price = await firstRow(base, token, `/prices?skus=${encodeURIComponent(product.sku)}`, "price");
console.log(JSON.stringify(price));

const availability = await firstRow(
  base,
  token,
  `/availability?skus=${encodeURIComponent(product.sku)}`,
  "availability",
);
console.log(JSON.stringify(availability));

await channelConfig(base, token);

function fail(reason: string): never {
  console.error(reason);
  process.exit(1);
}

async function requestToken(baseUrl: string, id: string, secret: string): Promise<string> {
  const response = await fetch(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: id,
      client_secret: secret,
    }),
  });
  const body = await readJson(response);
  if (!response.ok) fail(`Token request failed: ${reason(response.status, body)}`);
  if (!body || typeof body !== "object") fail("Token response was not an object");
  const record = body as Record<string, unknown>;
  if (typeof record.access_token !== "string" || record.access_token.length === 0) {
    fail("Token response has no access_token");
  }
  const scopes = readScopes(record.scope);
  for (const scope of requiredScopes) {
    if (!scopes.includes(scope)) fail(`Token scope is missing ${scope}`);
  }
  for (const scope of optionalScopes) {
    if (!scopes.includes(scope)) console.warn(`Warning: token scope is missing ${scope}`);
  }
  return record.access_token;
}

async function firstProduct(
  baseUrl: string,
  accessToken: string,
): Promise<{ sku: string; name: string; type: string }> {
  const body = await getJson(baseUrl, accessToken, "/products?limit=1");
  const items = body.items;
  if (!Array.isArray(items) || items.length === 0) fail("Products response has no items");
  const first = items[0];
  if (!first || typeof first !== "object") fail("First product was not an object");
  const product = first as Record<string, unknown>;
  if (typeof product.sku !== "string" || product.sku.length === 0) fail("First product has no sku");
  if (typeof product.name !== "string" || product.name.length === 0) fail("First product has no name");
  if (typeof product.type !== "string" || product.type.length === 0) fail("First product has no type");
  return { sku: product.sku, name: product.name, type: product.type };
}

async function firstRow(
  baseUrl: string,
  accessToken: string,
  path: string,
  label: string,
): Promise<unknown> {
  const body = await getJson(baseUrl, accessToken, path);
  const items = body.items;
  if (!Array.isArray(items) || items.length === 0) fail(`${label} response has no rows`);
  return items[0];
}

async function channelConfig(baseUrl: string, accessToken: string): Promise<void> {
  const response = await fetch(`${baseUrl}/channel/config`, {
    headers: { authorization: `Bearer ${accessToken}`, accept: "application/json" },
  });
  if (response.status === 403) {
    console.warn("channel config returned 403. The channel scope is optional.");
    return;
  }
  const body = await readJson(response);
  if (!response.ok) fail(`channel config failed: ${reason(response.status, body)}`);
  console.log(JSON.stringify(body));
}

async function getJson(baseUrl: string, accessToken: string, path: string): Promise<Record<string, unknown>> {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { authorization: `Bearer ${accessToken}`, accept: "application/json" },
  });
  const body = await readJson(response);
  if (!response.ok) fail(`${path} failed: ${reason(response.status, body)}`);
  if (!body || typeof body !== "object" || Array.isArray(body)) fail(`${path} returned a non-object`);
  return body as Record<string, unknown>;
}

async function readJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  const text = await response.text();
  try {
    return text ? (JSON.parse(text) as unknown) : null;
  } catch {
    console.error(`HOST_IS_NOT_THE_API — got ${contentType}`);
    console.error(text.slice(0, 200));
    process.exit(1);
  }
}

function readScopes(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value.split(/\s+/).filter((scope) => scope.length > 0);
}

function reason(status: number, body: unknown): string {
  if (!body || typeof body !== "object" || !("error" in body)) return String(status);
  const error = (body as { error?: unknown }).error;
  if (!error || typeof error !== "object") return String(status);
  const record = error as Record<string, unknown>;
  const code = typeof record.code === "string" ? record.code : "";
  const message = typeof record.message === "string" ? record.message : "";
  return `${status} ${code} ${message}`.trim();
}
