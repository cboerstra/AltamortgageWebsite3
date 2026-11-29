import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_URL } from "./constants";
import { breadcrumbSchema, generateLocalBusinessSchema, generateOrganizationSchema } from "./seo";

// The live site answers on https://www. and every page's canonical points
// there, so the structured data must name the same address.
const WWW = "https://www.altamortgagegroup.net";

describe("structured data address", () => {
  it("uses the www address as the site URL", () => {
    expect(SITE_URL).toBe(WWW);
    expect(generateOrganizationSchema().url).toBe(WWW);
    expect(generateLocalBusinessSchema().url).toBe(WWW);
  });

  it("gives the organization and the local business one shared @id", () => {
    const id = `${WWW}/#organization`;
    expect(generateOrganizationSchema()["@id"]).toBe(id);
    expect(generateLocalBusinessSchema()["@id"]).toBe(id);
  });

  it("builds breadcrumb links on the www address", () => {
    const schema = breadcrumbSchema([{ label: "Home", href: "/" }, { label: "Utah", href: "/utah" }, { label: "Weber County" }]);
    expect(schema.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: `${WWW}/` },
      { "@type": "ListItem", position: 2, name: "Utah", item: `${WWW}/utah` },
      { "@type": "ListItem", position: 3, name: "Weber County" },
    ]);
  });
});

describe("page title template", () => {
  const layout = readFileSync(join(process.cwd(), "src/app/layout.tsx"), "utf8");

  it("adds only the business name after each page title", () => {
    expect(layout).toContain(`template: "%s | Alta Mortgage Group"`);
  });

  it("keeps the home page title", () => {
    expect(layout).toContain(`default: "Alta Mortgage Group | Utah Mortgage Broker"`);
  });
});
