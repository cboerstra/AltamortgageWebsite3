// Landing pages built in the CRM (altamortgagecrm.net), served on this site at
// /lp/<slug>. The CRM's page is a single-page app whose scripts, images and API
// calls use root-relative paths, so a <base href> pointing at the CRM makes
// them load from there while the address bar stays on altamortgagegroup.net.
// The CRM allows this site's origin for its API (Settings → Websites).

export const CRM_ORIGIN = "https://altamortgagecrm.net";

/** The CRM address for /lp/<path>, or null for paths that would leave /lp/. */
export function crmLandingUrl(path: string[], search: string): string | null {
  if (path.length === 0 || path.some((part) => part === "." || part === ".." || part === "")) return null;
  return `${CRM_ORIGIN}/lp/${path.map(encodeURIComponent).join("/")}${search}`;
}

/** Adds <base href> for the CRM right after <head>, unless the page already has one. */
export function withCrmBase(html: string): string {
  if (/<base\s/i.test(html)) return html;
  return html.replace(/<head(\s[^>]*)?>/i, (tag) => `${tag}<base href="${CRM_ORIGIN}/">`);
}
