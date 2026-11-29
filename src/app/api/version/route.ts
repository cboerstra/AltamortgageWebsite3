// Deployment + configuration diagnostics.
//
// Anyone may call <deployment-url>/api/version and learn only that the site
// is up and which commit is running. The full diagnostics (which integrations
// are configured and whether the database can be reached right now, with row
// counts) need the staff key, because they describe the business to anyone
// who asks:
//
//   curl -H "Authorization: Bearer $STAFF_API_KEY" <deployment-url>/api/version
//
// Never leaks a secret value: only presence, timings, and error text.

import { NextResponse } from "next/server";
import { getPool, isDbConfigured } from "@/lib/db";
import { mismoBackend } from "@/lib/mismo/store";
import { isDocumentEncryptionConfigured } from "@/lib/portal/crypto";
import { SLOT_IDS } from "@/lib/portal/document-types";
import { requireStaffKey, STAFF_HEADERS } from "@/lib/staff-auth";

export const runtime = "nodejs";

// Captured once per function instance. A change between two requests means
// a cold start happened in between.
const PROCESS_STARTED_AT = new Date().toISOString();

interface DbProbe {
  configured: boolean;
  reachable: boolean;
  connectMs: number | null;
  applicationsCount: number | null;
  draftsCount: number | null;
  /**
   * Borrower-portal tables that do not exist on this database. db/schema.sql
   * is run by hand, so the portal can ship without them; when it does, every
   * sign-in fails silently — the login endpoint answers every request the same
   * way by design — while everything above still reads healthy. Empty means
   * the portal's tables are all present; null means the check did not run.
   */
  portalTablesMissing: string[] | null;
  /**
   * Document slots the code offers that the database's slot CHECK constraint
   * would reject, so uploads to them fail. Fixed by the borrower_documents
   * ALTER in db/schema.sql. Empty is healthy; null means the check did not run.
   */
  portalSlotsMissing: string[] | null;
  error: string | null;
}

const PORTAL_TABLES = [
  "borrowers",
  "borrower_login_codes",
  "borrower_sessions",
  "borrower_documents",
  "borrower_document_parts",
  "portal_login_events",
];

async function probeDatabase(): Promise<DbProbe> {
  const result: DbProbe = {
    configured: isDbConfigured(),
    reachable: false,
    connectMs: null,
    applicationsCount: null,
    draftsCount: null,
    portalTablesMissing: null,
    portalSlotsMissing: null,
    error: null,
  };
  if (!result.configured) return result;

  const pool = getPool();
  if (!pool) return result;

  const started = Date.now();
  try {
    const client = await pool.connect();
    result.connectMs = Date.now() - started;
    try {
      const counts = await client.query<{ apps: string; drafts: string }>(
        `SELECT
           (SELECT COUNT(*) FROM applications)       AS apps,
           (SELECT COUNT(*) FROM application_drafts) AS drafts`
      );
      result.applicationsCount = Number(counts.rows[0]?.apps ?? 0);
      result.draftsCount = Number(counts.rows[0]?.drafts ?? 0);
      result.reachable = true;

      // to_regclass answers NULL for a missing table instead of raising, so
      // this cannot fail the probe on exactly the database it is diagnosing.
      const missing = await client.query<{ name: string }>(
        `SELECT name FROM unnest($1::text[]) AS name WHERE to_regclass(name) IS NULL`,
        [PORTAL_TABLES]
      );
      result.portalTablesMissing = missing.rows.map((r) => r.name);

      const slotCheck = await client.query<{ def: string }>(
        `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'borrower_documents_slot_check'`
      );
      const def = slotCheck.rows[0]?.def;
      if (def) result.portalSlotsMissing = SLOT_IDS.filter((id) => !def.includes(`'${id}'`));
    } finally {
      client.release();
    }
  } catch (err) {
    result.connectMs = Date.now() - started;
    result.error = err instanceof Error ? err.message : String(err);
  }
  return result;
}

export async function GET(request: Request) {
  // A wrong, missing or unconfigured key all get the same public answer, so
  // the response does not reveal whether a staff key exists.
  if (requireStaffKey(request) !== null) {
    return NextResponse.json(
      {
        ok: true,
        commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || null,
        serverTime: new Date().toISOString(),
      },
      { headers: STAFF_HEADERS }
    );
  }

  const db = await probeDatabase();

  // Vercel sets these on every deployment. Absent means "not on Vercel".
  const deployment = {
    platform: process.env.VERCEL ? "vercel" : "other",
    environment: process.env.VERCEL_ENV || null,
    url: process.env.VERCEL_URL || null,
    deploymentId: process.env.VERCEL_DEPLOYMENT_ID || null,
    gitSha: process.env.VERCEL_GIT_COMMIT_SHA || null,
    gitShaShort: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || null,
    gitBranch: process.env.VERCEL_GIT_COMMIT_REF || null,
    gitMessage: process.env.VERCEL_GIT_COMMIT_MESSAGE || null,
  };

  // Presence only — never the values.
  const config = {
    database: db.configured,
    blob: mismoBackend() === "blob",
    blobAuth: process.env.BLOB_READ_WRITE_TOKEN
      ? "token"
      : process.env.BLOB_STORE_ID
        ? "oidc"
        : null,
    smtp: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
    notificationEmail: Boolean(process.env.NOTIFICATION_EMAIL),
    crm: Boolean(process.env.CRM_API_URL && process.env.CRM_API_KEY),
    cronSecret: Boolean(process.env.CRON_SECRET),
    draftLinkKey: Boolean(process.env.DRAFT_LINK_KEY),
    documentEncryptionKey: isDocumentEncryptionConfigured(),
    staffApiKey: Boolean(process.env.STAFF_API_KEY),
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || null,
  };

  return NextResponse.json(
    {
      ok: true,
      deployment,
      config,
      db,
      process: {
        startedAt: PROCESS_STARTED_AT,
        uptimeSeconds: Math.round(process.uptime()),
        nodeVersion: process.version,
        nodeEnv: process.env.NODE_ENV || "development",
      },
      serverTime: new Date().toISOString(),
    },
    { headers: STAFF_HEADERS }
  );
}
