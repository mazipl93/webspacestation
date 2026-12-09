export function POST() {
  return Response.json({ message: "Przetwarzanie RSS zostało wyłączone." }, { status: 410 });
}
