import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

// The first-time homebuyer quiz is a self-contained page in public/, served
// at /quiz-rewards and linked from the home page as "Quiz Rewards".
const root = process.cwd();
const quizFile = join(root, "public/quiz-rewards.html");
const quiz = existsSync(quizFile) ? readFileSync(quizFile, "utf8") : "";

describe("quiz rewards page", () => {
  it("is served at /quiz-rewards", async () => {
    const rewrites = await nextConfig.rewrites!();
    const list = Array.isArray(rewrites) ? rewrites : rewrites.beforeFiles ?? [];
    expect(list).toContainEqual({ source: "/quiz-rewards", destination: "/quiz-rewards.html" });
  });

  it("names its canonical address", () => {
    expect(quiz).toContain('<link rel="canonical" href="https://www.altamortgagegroup.net/quiz-rewards" />');
  });

  it("uses the site's brand green and gold", () => {
    expect(quiz).toContain("#004B1B");
    expect(quiz).toContain("#C79E41");
  });

  it("loads its images from the site, and each one exists", () => {
    expect(quiz).not.toContain("base64,");
    for (const src of ["/images/logo.svg", "/images/quiz-hero.webp"]) {
      expect(quiz).toContain(src);
      expect(existsSync(join(root, "public", src)), src).toBe(true);
    }
  });

  it("keeps the trademark notice for the gift card", () => {
    expect(quiz).toContain("not sponsored or endorsed by Home Depot");
  });
});

describe("home page", () => {
  it("links to the quiz as Quiz Rewards", () => {
    const hero = readFileSync(join(root, "src/components/home/hero.tsx"), "utf8");
    expect(hero).toMatch(/href="\/quiz-rewards"[^>]*>\s*(<[^>]+>\s*)*Quiz Rewards/);
  });
});

describe("quiz reward claim form", () => {
  it("posts the visitor's details to the leads API", () => {
    expect(quiz).toContain('id="claim-form"');
    expect(quiz).toContain('fetch("/api/leads"');
    for (const field of ['name="name"', 'name="email"', 'name="phone"']) expect(quiz).toContain(field);
  });

  it("requires a ticked consent box for texts and email", () => {
    expect(quiz).toMatch(/<input[^>]*type="checkbox"[^>]*id="claim-consent"[^>]*required/);
    expect(quiz).toContain("contact me by text message and email");
    expect(quiz).toContain("Reply STOP");
  });

  it("states the form and consent in the reward terms", () => {
    const terms = quiz.match(/<div class="disclaimer">([\s\S]*?)<\/div>/)?.[1] ?? "";
    expect(terms).toContain("submit the claim form on this page");
    expect(terms).toContain("by text message and email");
  });
});

describe("quiz rewards in search and analytics", () => {
  it("is listed in the sitemap", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    expect(sitemap().map((e) => e.url)).toContain("https://www.altamortgagegroup.net/quiz-rewards");
  });

  it("loads the site's Google Analytics tag", () => {
    expect(quiz).toContain('src="https://www.googletagmanager.com/gtag/js?id=G-20310CDH2P"');
    expect(quiz).toContain('gtag("config", "G-20310CDH2P")');
  });

  it("only counts visits on the live site, not previews or local copies", () => {
    expect(quiz).toContain('location.hostname === "www.altamortgagegroup.net"');
  });
});

describe("quiz name", () => {
  it("is called the Homebuyer Quiz, not the first-time homebuyer quiz", () => {
    expect(quiz).toContain("Homebuyer Quiz");
    expect(quiz).not.toMatch(/first-time (home)?buyer quiz/i);
    const hero = readFileSync(join(root, "src/components/home/hero.tsx"), "utf8");
    expect(hero).toContain("pass our homebuyer quiz");
    expect(hero).not.toMatch(/first-time (home)?buyer quiz/i);
  });
});
