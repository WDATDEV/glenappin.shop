import { NextResponse } from "next/server";

import { cms } from "@/lib/cms/client";
import { prisma } from "@/lib/db";
import { getErpToken, resetErpToken } from "@/lib/erp";
import { pingRedis } from "@/lib/webhooks/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Status = "ok" | "down";

export async function GET(): Promise<NextResponse> {
  const [db, erp, redis, cmsStatus] = await Promise.all([
    check(async () => {
      await prisma.$queryRaw`SELECT 1`;
    }),
    check(async () => {
      await resetErpToken();
      await getErpToken();
    }),
    check(pingRedis),
    check(async () => {
      await cms.fetch<number>(`count(*[_type == "siteSettings"])`);
    }),
  ]);
  const body = { db, erp, redis, cms: cmsStatus };
  const healthy = db === "ok" && erp === "ok" && redis === "ok" && cmsStatus === "ok";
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
