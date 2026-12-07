import { NextResponse } from "next/server";
import { createApplication, listApplications } from "../../../../lib/trackerStore";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const sp = request.nextUrl.searchParams;
  const results = listApplications({
    status: sp.get("status") || undefined,
    search: sp.get("search") || undefined,
    overdue: sp.get("overdue") === "true",
  });
  return NextResponse.json({ count: results.length, results });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return NextResponse.json({ detail: "Invalid JSON body" }, { status: 400 });
  }
  try {
    const created = createApplication(body);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json({ detail: err.message }, { status: 400 });
  }
}
