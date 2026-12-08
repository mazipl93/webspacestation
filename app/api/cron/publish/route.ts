import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { ARTICLES_TAG } from "@/lib/cache/tags";
import { runScheduledPublish } from "@/lib/server/articles";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const scheduled = await runScheduledPublish();
  if (scheduled.published > 0) revalidateTag(ARTICLES_TAG);
  return NextResponse.json({ scheduled });
}
