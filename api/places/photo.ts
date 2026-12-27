const gatewayBase = (): string => (process.env.AI_API_URL || process.env.GEMINI_GATEWAY_URL || '').replace(/\/$/, '');
const clientKey = (): string | null => (process.env.GATEWAY_CLIENT_API_KEY || process.env.CLIENT_API_KEY || '').trim() || null;

export async function GET(request: Request): Promise<Response> {
  const base = gatewayBase();
  const key = clientKey();
  if (!base || !key) {
    return Response.json({ detail: 'Gateway environment variables are not configured' }, { status: 500 });
  }
  const reqUrl = new URL(request.url);
  try {
    const upstream = await fetch(`${base}/api/places/photo${reqUrl.search}`, {
      method: 'GET',
      headers: { 'X-API-Key': key },
      signal: AbortSignal.timeout(25_000),
    });
    const headers: Record<string, string> = {
      'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
    };
    const cc = upstream.headers.get('cache-control');
    headers['Cache-Control'] = cc || (upstream.ok ? 'public, max-age=3600' : 'no-store');
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (err) {
    console.error('Places photo proxy failed', err);
    return Response.json({ detail: 'Gateway unreachable' }, { status: 502 });
  }
}
