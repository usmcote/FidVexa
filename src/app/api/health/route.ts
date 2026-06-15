import { NextResponse } from "next/server";
import { integrationStatus } from "@/lib/env";

// Always run on the Node runtime and never cache — this is Railway's healthcheck.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "fidvexa",
    version: process.env.npm_package_version ?? "0.1.0",
    timestamp: new Date().toISOString(),
    // Reports only whether each integration's env config is present (no values).
    integrations: integrationStatus(),
  });
}
