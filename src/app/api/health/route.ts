import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Lightweight liveness endpoint for external uptime monitors (no auth, no DB). */
export function GET() {
  return NextResponse.json(
    { ok: true, service: "taskflow" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
