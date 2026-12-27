// Aggregate measurement: never persist a visitor key or client-supplied revenue.
const buckets = new Map();
function limited(headers) {
  const key = headers.get('x-shipsite-qa-visit') || headers.get('cf-connecting-ip') || 'local';
  const minute = Math.floor(Date.now() / 60000);
  const bucket = buckets.get(key);
  if (bucket?.minute === minute) return ++bucket.count > 120;
  if (buckets.size >= 4096) buckets.delete(buckets.keys().next().value);
  buckets.set(key, { minute, count: 1 });
  return false;
}

const allowed = new Set('tool tool_id capability operation format duration_ms elapsed_ms duration plan tier placement source target action cta label attempt_id probe sample example utm_source utm_medium utm_campaign utm_content referrer_host ref_host entry_path destination status reason'.split(' '));
export async function handleEvents(request, env) {
  const fail = status => new Response(null, {status});
  if (request.method !== 'POST') return fail(405);
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return fail(403);
  if (limited(request.headers)) return fail(429);
  if (+request.headers.get('content-length') > 8192) return fail(413);
  const body = await request.json().catch(() => null);
  const { name, path, props = {} } = body ?? {};
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{1,39}$/.test(name) ||
      ['purchase','refund','checkout_completed'].includes(name) ||
      typeof path !== 'string' ||
      path.length > 160 || !/^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]*$/i.test(path) ||
      !props || typeof props !== 'object' || Array.isArray(props)) return fail(400);
  const clean = {};
  for (const [key,value] of Object.entries(props)) {
    if (allowed.has(key) && (Number.isFinite(value) || typeof value === 'boolean' ||
        (typeof value === 'string' && /^[\w .:/-]{1,100}$/.test(value)))) clean[key] = value;
  }
  if (request.headers.get('x-shipsite-probe') === '1' || request.headers.has('x-shipsite-qa-visit')) clean.probe = 1;
  try {
    await env.DB.prepare(`INSERT INTO shipsite_events (id,name,path,props,occurred_at,sid)
      VALUES ('evt_' || lower(hex(randomblob(8))),?,?,?,?,'')`)
      .bind(name,path,JSON.stringify(clean),new Date().toISOString()).run();
    return fail(204);
  } catch { return fail(503); }
}
