import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The first-time homebuyer quiz is one self-contained page in public/.
  async rewrites() {
    return [{ source: "/quiz-rewards", destination: "/quiz-rewards.html" }];
  },
  async redirects() {
    return [
      // Pages from the previous site that Google still knows, sent to the
      // page that replaced each one. Search Console listed them as "Not found
      // (404)" on 2026-11-28. Old blog posts with no matching page are left
      // as 404 on purpose; a redirect to an unrelated page helps no one.
      { source: "/about/customer-testimonials", destination: "/testimonials", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/about/aboutus", destination: "/about", permanent: true },
      { source: "/about/licensing", destination: "/licensing", permanent: true },
      { source: "/about/privacy-policy", destination: "/privacy", permanent: true },
      { source: "/get-a-quote", destination: "/contact", permanent: true },
      { source: "/get-a-quote/refinance", destination: "/refinance", permanent: true },
      { source: "/loan-programs/refinance-loans", destination: "/refinance", permanent: true },
      { source: "/get-a-quote/va-loans", destination: "/loan-options", permanent: true },
      { source: "/loan-programs/jumbo-loans", destination: "/loan-options", permanent: true },
      { source: "/loan-programs/20-down-from-the-state-of-utah", destination: "/first-time-homebuyer", permanent: true },
      { source: "/mortgage-information/mortgage-information", destination: "/learning-center", permanent: true },
      { source: "/requested-documents", destination: "/portal/login", permanent: true },
      // The Vercel project address serves a full copy of the site. Send pages
      // to the real domain so search engines see one site. /api/ is left
      // alone: the reminder workflow may still POST to this address, and
      // curl without -L would treat a redirect as success.
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "altamortgage-website3.vercel.app" }],
        destination: "https://www.altamortgagegroup.net/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
