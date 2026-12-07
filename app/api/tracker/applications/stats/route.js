import { NextResponse } from "next/server";
import { trackerStats } from "../../../../../lib/trackerStore";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(trackerStats());
}
