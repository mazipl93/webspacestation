export function GET() {
  return Response.json({ message: "Automatyczny import RSS został wyłączony." }, { status: 410 });
}
