import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IMAGES } from "./images";

// The home page hero is the photo of a family receiving their keys in front
// of a Utah home, cropped to 1600x1000.
describe("home page hero photo", () => {
  it("uses the Utah family photo, and the file exists", () => {
    expect(IMAGES.heroFamily).toBe("/images/hero-utah-family.jpg");
    expect(existsSync(join(process.cwd(), "public", IMAGES.heroFamily))).toBe(true);
  });

  it("gives the image its real size so the page doesn't jump while loading", () => {
    const hero = readFileSync(join(process.cwd(), "src/components/home/hero.tsx"), "utf8");
    expect(hero).toMatch(/width=\{1600\}\s*height=\{1000\}/);
  });
});
