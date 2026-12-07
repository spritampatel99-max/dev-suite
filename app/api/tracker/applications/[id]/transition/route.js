import { NextResponse } from "next/server";
import { transitionApplication } from "../../../../../../lib/trackerStore";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return NextResponse.json({ detail: "Invalid JSON body" }, { status: 400 });
  }
  const result = transitionApplication(id, body?.status);
  if (result.error === "not_found") {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  if (result.error === "unknown_status") {
    return NextResponse.json(
      { detail: `Unknown status '${body?.status}'.` },
      { status: 400 }
    );
  }
  if (result.error === "invalid_transition") {
    return NextResponse.json(
      {
        detail: `Cannot move from '${result.from}' to '${result.target}'.`,
        allowed_next_statuses: result.allowed,
      },
      { status: 400 }
    );
  }
  return NextResponse.json(result.app);
}
