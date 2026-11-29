// The quiz reward claim posts to /api/leads with the visitor's agreement to
// be contacted by text and email, and their pass code. Both must reach the
// CRM and the notification email. Hermetic: CRM and email are replaced.

import { beforeEach, describe, expect, it, vi } from "vitest";

const forwardToCRM = vi.fn();
const sendLeadNotification = vi.fn();
vi.mock("@/lib/crm", async (orig) => ({ ...(await orig<typeof import("@/lib/crm")>()), forwardToCRM }));
vi.mock("@/lib/email", () => ({ sendLeadNotification }));

const { POST } = await import("./route");

const base = { name: "Pat Buyer", email: "pat@example.com", phone: "8015550100", loanPurpose: "purchase" };
let ip = 0;

function post(body: object) {
  ip += 1; // a fresh address per test keeps the rate limit out of the way
  return POST(
    new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${ip}` },
      body: JSON.stringify(body),
    }) as never
  );
}

beforeEach(() => {
  forwardToCRM.mockReset().mockResolvedValue({ status: "sent" });
  sendLeadNotification.mockReset().mockResolvedValue({ status: "sent" });
});

describe("/api/leads contact consent", () => {
  it("tells the CRM the visitor agreed to texts when they ticked the box", async () => {
    const res = await post({ ...base, contactConsent: true, quizPassCode: "FTHB-7K2M", source: "/quiz-rewards" });
    expect(res.status).toBe(200);
    expect(forwardToCRM).toHaveBeenCalledWith(expect.objectContaining({ smsConsent: true }));
  });

  it("records the agreement and the pass code in the notification", async () => {
    await post({ ...base, contactConsent: true, quizPassCode: "FTHB-7K2M", source: "/quiz-rewards" });
    const rows = sendLeadNotification.mock.calls[0][0].rows as Array<[string, string]>;
    expect(rows).toContainEqual(["Quiz pass code", "FTHB-7K2M"]);
    expect(rows).toContainEqual(["Agreed to texts and email", "Yes"]);
  });

  it("does not claim consent for a form without the box", async () => {
    await post(base);
    expect(forwardToCRM).toHaveBeenCalledWith(expect.objectContaining({ smsConsent: false }));
  });

  it("rejects a pass code in the wrong form", async () => {
    const res = await post({ ...base, contactConsent: true, quizPassCode: "<script>" });
    expect(res.status).toBe(400);
  });
});
