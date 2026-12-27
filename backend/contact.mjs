const maxBodyBytes = 32 * 1024;
const unavailable = "Your message couldn’t be sent. Try again shortly.";

function reply(status, data, extra = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra } });
}

async function readBody(request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBodyBytes) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBodyBytes);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, length);
      length += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  return new Response(bytes.subarray(0, length), { headers: { "Content-Type": request.headers.get("content-type") ?? "" } });
}

export async function handleContact(request, env) {
  if (request.method !== "POST") return reply(405, { error: "Only POST is supported." }, { Allow: "POST" });
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return reply(403, { error: unavailable });
  if (!env.DB || !env.CONTACT_LIMIT) return reply(503, { error: unavailable });

  try {
    const visit = env.SHIPSITE_ENVIRONMENT === "preview" ? request.headers.get("x-shipsite-qa-visit")?.trim() : "";
    const key = visit ? `qa:${visit.slice(0, 160)}` : `ip:${request.headers.get("CF-Connecting-IP") ?? "local"}`;
    const { success } = await env.CONTACT_LIMIT.limit({ key });
    if (!success) return reply(429, { error: "Your message wasn’t sent. Wait a minute before trying again." }, { "Retry-After": "60" });
  } catch {
    return reply(503, { error: unavailable });
  }

  const type = (request.headers.get("content-type") ?? "").split(";", 1)[0].trim().toLowerCase();
  if (!["multipart/form-data", "application/x-www-form-urlencoded", "application/json"].includes(type)) {
    return reply(415, { error: unavailable });
  }
  let payload;
  try {
    const body = await readBody(request);
    if (!body) return reply(413, { error: "Your message is too large. Try a shorter message." });
    const fields = type === "application/json" ? await body.json() : await body.formData();
    const field = name => fields instanceof FormData ? fields.get(name) : fields?.[name];
    const text = name => { const value = field(name); return typeof value === "string" ? value.trim() : ""; };
    payload = { name: text("name"), email: text("email"), message: text("message") };
  } catch {
    return reply(400, { error: "Your message couldn’t be read. Check the form and try again." });
  }
  const { name, email, message } = payload;
  if (name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 4000) {
    return reply(400, { error: "Your message needs a valid reply email and 1–4000 characters of text." });
  }

  const id = `msg_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
  try {
    const result = await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(id, "/contact/", JSON.stringify(payload), new Date().toISOString()).run();
    if (!result.success || result.meta.changes !== 1) return reply(503, { error: unavailable });
    return reply(201, { id });
  } catch {
    return reply(503, { error: unavailable });
  }
}
