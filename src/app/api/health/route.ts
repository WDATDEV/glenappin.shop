import { NextResponse } from "next/server";

import { cms } from "@/lib/cms/client";
import { loadCatalogue } from "@/lib/crm";
import { prisma } from "@/lib/db";
import { pingRedis } from "@/lib/webhooks/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Status = "ok" | "down";

export async function GET(): Promise<NextResponse> {
  const [db, crm, redis, cmsStatus] = await Promise.all([
    check(async () => {
      await prisma.$queryRaw`SELECT 1`;
    }),
    check(async () => {
      await loadCatalogue();
    }),
    check(pingRedis),
    check(async () => {
      await cms.fetch<number>(`count(*[_type == "siteSettings"])`);
    }),
  ]);
  const body = { db, crm, redis, cms: cmsStatus };
  const healthy = db === "ok" && crm === "ok" && redis === "ok" && cmsStatus === "ok";
  return NextResponse.json(body, { status: healthy ? 200 : 503 });
}

async function check(run: () => Promise<void>): Promise<Status> {
  try {
    await run();
    return "ok";
  } catch {
    return "down";
  }
}
