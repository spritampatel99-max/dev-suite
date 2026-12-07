import { NextResponse } from "next/server";
import {
  deleteApplication,
  getApplication,
  updateApplication,
} from "../../../../../lib/trackerStore";

export const dynamic = "force-dynamic";

async function parseBody(request) {
  try {
    return await request.json();
  } catch (_) {
    return null;
  }
}

export async function GET(_request, { params }) {
  const { id } = await params;
  const app = getApplication(id);
  if (!app) return NextResponse.json({ detail: "Not found" }, { status: 404 });
  return NextResponse.json(app);
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const body = await parseBody(request);
  if (!body) return NextResponse.json({ detail: "Invalid JSON body" }, { status: 400 });
  const updated = updateApplication(id, body);
  if (!updated) return NextResponse.json({ detail: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export const PATCH = PUT;

export async function DELETE(_request, { params }) {
  const { id } = await params;
  if (!deleteApplication(id)) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: Number(id) });
}
