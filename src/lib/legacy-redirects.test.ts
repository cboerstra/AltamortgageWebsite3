import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

// Addresses from the previous website that Google Search Console reported as
// "Not found (404)" on 2026-11-28, and the current page each now belongs to.
const EXPECTED: Record<string, string> = {
  "/index.html": "/",
  "/about/aboutus": "/about",
  "/about/licensing": "/licensing",
  "/about/privacy-policy": "/privacy",
  "/get-a-quote": "/contact",
  "/get-a-quote/refinance": "/refinance",
  "/loan-programs/refinance-loans": "/refinance",
  "/get-a-quote/va-loans": "/loan-options",
  "/loan-programs/jumbo-loans": "/loan-options",
  "/loan-programs/20-down-from-the-state-of-utah": "/first-time-homebuyer",
  "/mortgage-information/mortgage-information": "/learning-center",
  "/requested-documents": "/portal/login",
  "/about/customer-testimonials": "/testimonials",
};

// Old blog posts with no matching page stay 404 on purpose.
const LEFT_AS_404 = [
  "/blog/295792/va-loans/va-mortgage-rate-basics-explained",
  "/blog/281881/happy-veterans-day",
  "/blog/231397/purchasing-a-home/higher-loan-limits-for-2025-announced",
];

async function redirects() {
  return (await nextConfig.redirects!()).filter((r) => !r.has);
}

describe("old website addresses", () => {
  it("send each known old page to its current page permanently", async () => {
    const list = await redirects();
    for (const [source, destination] of Object.entries(EXPECTED)) {
      const rule = list.find((r) => r.source === source);
      expect(rule, source).toBeDefined();
      expect(rule).toMatchObject({ destination, permanent: true });
    }
  });

  it("add no other host-independent redirects", async () => {
    const sources = (await redirects()).map((r) => r.source).sort();
    expect(sources).toEqual(Object.keys(EXPECTED).sort());
  });

  it("leave old blog posts without a match as 404", async () => {
    const sources = (await redirects()).map((r) => r.source);
    for (const path of LEFT_AS_404) expect(sources).not.toContain(path);
  });

  it("never send a page back to an address that itself redirects", async () => {
    const list = await redirects();
    const sources = new Set(list.map((r) => r.source));
    for (const r of list) expect(sources.has(r.destination), r.destination).toBe(false);
  });
});
