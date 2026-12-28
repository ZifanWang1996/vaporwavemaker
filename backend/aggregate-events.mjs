// Aggregate counters only. Drop identifiers, campaign strings and user content.
const names = new Set(['page_view', 'task_start', 'task_complete', 'task_error', 'export', 'price_view']);
const paths = new Set(['/', '/about/', '/pricing/', '/contact/', '/privacy/', '/terms/', '/refund/']);
export async function aggregateEvents(request, env) {
  const reply = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return reply(405);
  const h = request.headers;
  if (h.get('Origin') !== new URL(request.url).origin) return reply(403);
  if (h.get('DNT') === '1' || h.get('Sec-GPC') === '1') return reply(204);
  if (h.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
  let e;
  try {
    const reader = request.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
    let text = '', size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4096) { await reader.cancel(); return reply(413); }
      text += decoder.decode(value, { stream: true });
    }
    e = JSON.parse(text + decoder.decode());
  } catch { return reply(400); }
  if (!names.has(e?.name) || !paths.has(e.path)) return reply(400);
  const input = e.props ?? {}, props = {};
  if (input.probe === 1 || h.get('X-Shipsite-Probe') === '1' || h.has('X-Shipsite-Qa-Visit')) props.probe = 1;
  if (e.name === 'page_view' && input.entrance === true) props.entrance = true;
  if (typeof input.site_version_id === 'string' && /^ver_[A-Za-z0-9_.-]{1,124}$/.test(input.site_version_id)) props.site_version_id = input.site_version_id;
  try {
    // Replays carry the original event key. Legacy senders without it remain independent.
    const key = h.get('Idempotency-Key') ?? crypto.randomUUID();
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key)) return reply(400);
    const id = 'evt_' + key.replaceAll('-', '');
    const insert = () => env.DB.prepare("INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,'') ON CONFLICT(id) DO NOTHING")
      .bind(id, e.name, e.path, JSON.stringify(props), new Date().toISOString()).run();
    try {
      await insert();
    } catch (error) {
      // Fresh local Workers can start before migrations have run. Never retry other failures.
      if (!/no such table: shipsite_events\b/i.test(error.message)) throw error;
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS shipsite_events (
        id TEXT PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at TEXT, sid TEXT
      )`).run();
      await insert();
    }
    return reply(204);
  } catch { return reply(503); }
}
