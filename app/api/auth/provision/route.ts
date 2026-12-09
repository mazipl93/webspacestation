import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json({ error: "Public account feature retired" }, { status: 410 });
}
