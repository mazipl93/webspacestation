import { getMapOpsData } from "@/lib/ops/get-ops-data";
import { buildMapPins } from "@/lib/ops/map-geo";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getMapOpsData().catch(() => null);
  const pins = snapshot?.mapPins ?? buildMapPins(null, []);
  return Response.json(pins.filter(pin => pin.kind !== "iss"), {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300" },
  });
}
