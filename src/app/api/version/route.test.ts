// /api/version is public. Anyone may ask whether the site is up and which
// commit is running; only a caller holding STAFF_API_KEY sees the
// configuration and database diagnostics. Hermetic: DATABASE_URL unset.

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET } from "./route";

const KEY = "test-staff-key-0123456789";
const CLEARED = ["DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL", "STAFF_API_KEY", "VERCEL_GIT_COMMIT_SHA"];
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of CLEARED) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  process.env.STAFF_API_KEY = KEY;
  process.env.VERCEL_GIT_COMMIT_SHA = "96ecc38520c3fd8221a838c04173e021d74c28da";
});

afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function call(headers?: Record<string, string>) {
  return GET(new Request("http://localhost/api/version", { headers }));
}

const PUBLIC_KEYS = ["commit", "ok", "serverTime"];

describe("GET /api/version without the staff key", () => {
  it("answers 200 with only ok, the short commit and the time", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Object.keys(body).sort()).toEqual(PUBLIC_KEYS);
    expect(body.ok).toBe(true);
    expect(body.commit).toBe("96ecc38");
  });

  it("gives a wrong key the same public answer", async () => {
    const body = await (await call({ Authorization: "Bearer wrong" })).json();
    expect(Object.keys(body).sort()).toEqual(PUBLIC_KEYS);
  });

  it("stays public when no staff key is configured", async () => {
    delete process.env.STAFF_API_KEY;
    const res = await call({ Authorization: "Bearer anything" });
    expect(res.status).toBe(200);
    expect(Object.keys(await res.json()).sort()).toEqual(PUBLIC_KEYS);
  });

  it("is never cached or indexed", async () => {
    const res = await call();
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});

describe("GET /api/version with the staff key", () => {
  it("returns the full diagnostics", async () => {
    const res = await call({ Authorization: `Bearer ${KEY}` });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.config).toBeDefined();
    expect(body.db).toMatchObject({ configured: false, applicationsCount: null });
    expect(body.deployment.gitShaShort).toBe("96ecc38");
  });
});
