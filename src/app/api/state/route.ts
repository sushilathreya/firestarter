import { NextResponse } from "next/server";
import { readAppStateFromDisk, writeAppStateToDisk } from "@/lib/persistence";
import { initializeState } from "@/lib/logic";
import type { AppState } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await readAppStateFromDisk();
  return NextResponse.json(state, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as AppState;
    const saved = await writeAppStateToDisk(initializeState(payload));
    return NextResponse.json(saved, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Could not save Firestarter state." }, { status: 400 });
  }
}
