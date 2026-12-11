export function GET() {
  return Response.json({ error: "Automatyczne szkice startów zostały wyłączone." }, { status: 410 });
}
