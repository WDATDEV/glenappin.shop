import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { serverEnv } from "@/lib/env";
import { runCatalogSync } from "@/lib/sync/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function sync(request: Request): Promise<NextResponse> {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const phases = await runCatalogSync({ full: false, dryRun: false });
  const failed = phases.reduce((total, phase) => total + phase.failed, 0);
  return NextResponse.json({ phases }, { status: failed > 0 ? 500 : 200 });
}

export const POST = sync;
export const GET = sync;

function authorized(request: Request): boolean {
  const header = request.headers.get("authorization");
  const expected = `Bearer ${serverEnv.CRON_SECRET}`;
  if (!header || header.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}
