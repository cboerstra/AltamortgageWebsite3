import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The site runs Google Analytics on marketing pages (components/analytics), so
// the privacy policy has to say so, say where it does not run, and say how to
// opt out.
const page = readFileSync(join(process.cwd(), "src/app/privacy/page.tsx"), "utf8").replace(/\s+/g, " ");

describe("privacy policy: Google Analytics", () => {
  it("names Google Analytics", () => {
    expect(page).toContain("Google Analytics");
  });

  it("says it does not run on the application or the borrower portal", () => {
    expect(page).toContain("does not run on our loan application or borrower portal pages");
  });

  it("links to Google's privacy policy and the opt-out add-on", () => {
    expect(page).toContain("https://policies.google.com/privacy");
    expect(page).toContain("https://tools.google.com/dlpage/gaoptout");
  });

  it("shows the date of this update", () => {
    expect(page).toContain("Last updated: November 2026");
  });
});
