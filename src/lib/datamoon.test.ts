import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { datamoonScript } from "./datamoon";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const HOST = "www.altamortgagegroup.net";

/** Runs the tag in a stand-in page and returns the script addresses it added. */
function run({ hostname = HOST, pathname = "/rates", referrer = "", gpc = false } = {}) {
  const added: { src?: string }[] = [];
  const first = { parentNode: { insertBefore: (el: { src?: string }) => added.push(el) } };
  const document = { referrer, createElement: () => ({}), getElementsByTagName: () => [first] };
  const window: Record<string, unknown> = { location: { hostname, pathname }, navigator: { globalPrivacyControl: gpc } };
  const context = { window, document, Date, URL };
  const load = () => runInNewContext(datamoonScript, context);
  load();
  return { added, window, load };
}

describe("datamoonScript", () => {
  it("loads Datamoon with this site's id on a marketing page", () => {
    const { added, window } = run();
    expect(added).toHaveLength(1);
    expect(added[0].src).toMatch(/^https:\/\/app\.datamoon\.com\/script\?request_id=altamortgagegroupnet&t=\d+$/);
    expect(window.pixelClientId).toBe("altamortgagegroupnet");
  });

  it("loads once per page", () => {
    const { added, load } = run();
    load();
    expect(added).toHaveLength(1);
  });

  it.each(["localhost", "altamortgage-website3.vercel.app"])("stays off on %s", (hostname) => {
    expect(run({ hostname }).added).toHaveLength(0);
  });

  it.each(["/apply", "/portal", "/portal/documents"])("stays off on %s", (pathname) => {
    expect(run({ pathname }).added).toHaveLength(0);
  });

  // Datamoon is sent document.referrer, and application links carry a resume token.
  it("stays off when the visitor just came from the application", () => {
    expect(run({ referrer: `https://${HOST}/apply?resume=secret` }).added).toHaveLength(0);
    expect(run({ referrer: "https://www.google.com/" }).added).toHaveLength(1);
  });

  it("respects the browser's Global Privacy Control opt-out", () => {
    expect(run({ gpc: true }).added).toHaveLength(0);
  });
});

describe("where the tag is used", () => {
  it("is in the site layout", () => {
    expect(read("src/app/layout.tsx")).toContain("<Datamoon />");
  });

  it("is on the quiz page, word for word the same", () => {
    expect(read("public/quiz-rewards.html").replace(/\r\n/g, "\n")).toContain(`<script>${datamoonScript}</script>`);
  });

  it("is disclosed in the privacy policy", () => {
    const policy = read("src/app/privacy/page.tsx");
    for (const text of ["Datamoon", "LiveIntent", "Global Privacy Control"]) expect(policy).toContain(text);
  });
});
