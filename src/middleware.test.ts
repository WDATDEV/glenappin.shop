import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({
  serverEnv: { NODE_ENV: "test" },
}));
vi.mock("@/lib/db", () => ({
  prisma: {
    redirect: {
      findUnique: vi.fn(async ({ where }: { where: { from: string } }) => {
        if (where.from === "/old-path") return { from: "/old-path", to: "/p/new-slug" };
        return null;
      }),
    },
  },
}));

import { middleware } from "@/middleware";

describe("redirect middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 301 when the path is in the Redirect table", async () => {
    const response = await middleware(new NextRequest("http://localhost:3000/old-path"));

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toMatch(/\/p\/new-slug$/);
  });

  it("continues when the path has no redirect", async () => {
    const response = await middleware(new NextRequest("http://localhost:3000/unknown"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});
