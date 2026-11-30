import { afterEach, describe, expect, it, vi } from "vitest";
import { CRM_ORIGIN, crmLandingUrl, withCrmBase } from "@/lib/crm-landing";
import { GET } from "@/app/lp/[...path]/route";

// CRM landing pages (such as the Homebuyer Quiz) are served at
// www.altamortgagegroup.net/lp/<slug>. The site fetches the page from the CRM
// and adds <base href> so its scripts, images and form posts go to the CRM,
// the same way freehomesearchutah.com does it.

describe("crmLandingUrl", () => {
  it("points at the same path on the CRM, keeping the ad's query string", () => {
    expect(crmLandingUrl(["homebuyer-quiz"], "?utm_source=facebook&fbclid=abc")).toBe(
      "https://altamortgagecrm.net/lp/homebuyer-quiz?utm_source=facebook&fbclid=abc",
    );
    expect(crmLandingUrl(["homebuyer-quiz", "thanks"], "")).toBe(
      "https://altamortgagecrm.net/lp/homebuyer-quiz/thanks",
    );
  });

  it("can't be used to reach other CRM paths", () => {
    expect(crmLandingUrl(["..", "api", "trpc"], "")).toBeNull();
    expect(crmLandingUrl(["."], "")).toBeNull();
  });

  it("encodes each part of the path", () => {
    expect(crmLandingUrl(["a/b c"], "")).toBe("https://altamortgagecrm.net/lp/a%2Fb%20c");
  });
});

describe("withCrmBase", () => {
  it("adds the CRM as the base address right after <head>", () => {
    const out = withCrmBase('<!doctype html><html><head><meta charset="UTF-8" /></head><body></body></html>');
    expect(out).toContain(`<head><base href="${CRM_ORIGIN}/"><meta charset="UTF-8" />`);
  });

  it("keeps attributes on the head tag", () => {
    expect(withCrmBase('<head lang="en">x</head>')).toBe(`<head lang="en"><base href="${CRM_ORIGIN}/">x</head>`);
  });

  it("leaves a page that already has a base tag alone", () => {
    const html = '<head><base href="https://example.com/"></head>';
    expect(withCrmBase(html)).toBe(html);
  });
});

describe("GET /lp/[...path]", () => {
  afterEach(() => vi.unstubAllGlobals());

  const call = (url: string, path: string[]) =>
    GET(new Request(url, { headers: { "user-agent": "facebookexternalhit/1.1" } }), {
      params: Promise.resolve({ path }),
    });

  it("serves the CRM page with the base tag and passes the visitor's browser along", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("<html><head><title>Quiz</title></head></html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=UTF-8" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await call("https://www.altamortgagegroup.net/lp/homebuyer-quiz?utm_source=fb", ["homebuyer-quiz"]);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://altamortgagecrm.net/lp/homebuyer-quiz?utm_source=fb",
      expect.objectContaining({ cache: "no-store" }),
    );
    const init = fetchMock.mock.calls[0][1];
    expect(new Headers(init.headers).get("user-agent")).toBe("facebookexternalhit/1.1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await res.text()).toBe(`<html><head><base href="${CRM_ORIGIN}/"><title>Quiz</title></head></html>`);
  });

  it("keeps the CRM's status code", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<head></head>", { status: 404 })));
    const res = await call("https://www.altamortgagegroup.net/lp/missing", ["missing"]);
    expect(res.status).toBe(404);
  });

  it("answers 502 when the CRM can't be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const res = await call("https://www.altamortgagegroup.net/lp/homebuyer-quiz", ["homebuyer-quiz"]);
    expect(res.status).toBe(502);
  });
});
