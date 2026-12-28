export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { serverTime: Date.now() },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  );
}
