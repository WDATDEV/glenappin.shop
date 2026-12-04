import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({
  serverEnv: {
    ERP_BASE_URL: "https://erp.example.com/public/v1",
    ERP_CLIENT_ID: "id",
    ERP_CLIENT_SECRET: "secret",
  },
}));
vi.mock("@/lib/log", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));
vi.mock("@/lib/erp/token", () => ({
  getErpToken: vi.fn(async () => "token"),
  resetErpToken: vi.fn(async () => {}),
}));

import { getChannelConfig } from "@/lib/erp/catalog";
import { ErpError } from "@/lib/erp/errors";
import { resetErpToken } from "@/lib/erp/token";

const channel = { currency: "GBP", pricesIncludeTax: true, country: "GB" };

function jsonResponse(status: number, body: unknown, headers?: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("ERP client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.mocked(resetErpToken).mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("waits for Retry-After before retrying a 429", async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(429, { error: { code: "RATE_LIMITED", message: "slow" } }, { "retry-after": "3" }),
      )
      .mockResolvedValueOnce(jsonResponse(200, channel));

    const pending = getChannelConfig();
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toMatchObject(channel);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws after 3 retries on 429", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(429, { error: { code: "RATE_LIMITED", message: "slow" } }, { "retry-after": "0" }),
    );

    await expect(getChannelConfig()).rejects.toBeInstanceOf(ErpError);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("resets the token and retries a 401 once", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { error: { code: "UNAUTHORIZED", message: "expired" } }))
      .mockResolvedValueOnce(jsonResponse(200, channel));

    await expect(getChannelConfig()).resolves.toMatchObject(channel);
    expect(resetErpToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws when a second 401 follows the token reset", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: "UNAUTHORIZED", message: "expired" } }));

    await expect(getChannelConfig()).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
    expect(resetErpToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws ErpError when a success body is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("not-json", { status: 200 }));

    await expect(getChannelConfig()).rejects.toMatchObject({ code: "INVALID_JSON", status: 200 });
  });
});
