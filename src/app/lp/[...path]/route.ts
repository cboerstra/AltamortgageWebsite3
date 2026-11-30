import { crmLandingUrl, withCrmBase } from "@/lib/crm-landing";

// Serves CRM landing pages (such as the Homebuyer Quiz) at /lp/<slug>.
// See src/lib/crm-landing.ts.

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const target = crmLandingUrl(path, new URL(request.url).search);
  if (!target) return new Response("Not found", { status: 404 });

  // The browser's user agent is passed on so ad platforms' link previews get
  // the page's share tags, which the CRM writes into the HTML.
  const headers = new Headers({ accept: "text/html" });
  const userAgent = request.headers.get("user-agent");
  if (userAgent) headers.set("user-agent", userAgent);

  let upstream: Response;
  try {
    upstream = await fetch(target, { headers, cache: "no-store" });
  } catch {
    return new Response("This page is temporarily unavailable. Please try again shortly.", { status: 502 });
  }

  const html = withCrmBase(await upstream.text());
  return new Response(html, {
    status: upstream.status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
