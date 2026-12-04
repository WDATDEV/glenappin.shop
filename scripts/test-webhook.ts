import "dotenv/config";
import { createHmac, randomUUID } from "node:crypto";

import pg from "pg";

const sku = "TEE-NAVY-L";
const url = "http://127.0.0.1:3000/api/webhooks/erp";
const secret = process.env.ERP_WEBHOOK_SECRET;
const databaseUrl = process.env.DATABASE_URL;

if (!secret || !databaseUrl) {
  console.error("ERP_WEBHOOK_SECRET and DATABASE_URL are required");
  process.exit(1);
}

const signingSecret = secret;

const payload = JSON.stringify({
  id: "pending",
  type: "stock.changed",
  createdAt: new Date().toISOString(),
  data: { skus: [sku] },
});

function signature(body: string, timestamp: number): string {
  const mac = createHmac("sha256", signingSecret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${mac}`;
}

async function post(body: string, headers: Record<string, string>): Promise<number> {
  const response = await fetch(url, { method: "POST", headers, body });
  return response.status;
}

const unsigned = await post(payload, {
  "content-type": "application/json",
  "x-erp-event": "stock.changed",
  "x-erp-delivery": randomUUID(),
});
if (unsigned !== 401) {
  console.error(`Unsigned payload returned ${unsigned}, expected 401`);
  process.exit(1);
}

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();
try {
  await client.query(`UPDATE "Stock" SET available = '99', "fetchedAt" = '2000-01-01' WHERE sku = $1`, [
    sku,
  ]);

  const delivery = randomUUID();
  const body = payload.replace('"pending"', `"${delivery}"`);
  const timestamp = Math.floor(Date.now() / 1000);
  const status = await post(body, {
    "content-type": "application/json",
    "x-erp-event": "stock.changed",
    "x-erp-delivery": delivery,
    "x-erp-signature": signature(body, timestamp),
  });
  if (status !== 204) {
    console.error(`Signed payload returned ${status}, expected 204`);
    process.exit(1);
  }

  const deadline = Date.now() + 2000;
  let available: string | null = "99";
  let processed = false;
  while (Date.now() < deadline) {
    const stock = await client.query<{ available: string | null }>(
      `SELECT available FROM "Stock" WHERE sku = $1`,
      [sku],
    );
    const row = await client.query<{ processedAt: Date | null }>(
      `SELECT "processedAt" FROM "WebhookDelivery" WHERE id = $1`,
      [delivery],
    );
    available = stock.rows[0]?.available ?? null;
    processed = Boolean(row.rows[0]?.processedAt);
    if (processed && available !== "99") break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  if (!processed || available === "99") {
    console.error(`Stock was not updated within 2 seconds (available=${available}, processed=${processed})`);
    process.exit(1);
  }

  const duplicate = await post(body, {
    "content-type": "application/json",
    "x-erp-event": "stock.changed",
    "x-erp-delivery": delivery,
    "x-erp-signature": signature(body, timestamp),
  });
  console.log(`unsigned=401 signed=204 duplicate=${duplicate} ${sku} available=${available}`);
} finally {
  await client.end();
}
