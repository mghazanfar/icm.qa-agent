import { NextRequest, NextResponse } from "next/server";
import { readExpected, saveExpected } from "@/lib/expected";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await readExpected());
}

// Body: { rules: [{ entity, product, leverage, instruments, min_deposit }] }. The next run (scheduled, manual or from the dashboard) uses them.
export async function PUT(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { rules?: unknown };
  if (!Array.isArray(body.rules)) return NextResponse.json({ ok: false, error: "Send { rules: [...] }." }, { status: 400 });
  const res = await saveExpected(body.rules);
  return NextResponse.json(res, { status: res.ok ? 200 : 502 });
}
