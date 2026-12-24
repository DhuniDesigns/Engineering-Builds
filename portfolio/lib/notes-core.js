// Shared logic for the note wall API, used by the Vercel function (api/notes.js) and the Cloudflare Worker (functions/api/notes.js).
// Storage: an Upstash Redis database, reached over its REST API (no packages needed).
// Needs two environment variables (Vercel's Upstash integration adds them for you):
//   KV_REST_API_URL and KV_REST_API_TOKEN   (or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN)
const COLORS = ["#fff3a8", "#ffd6e0", "#cfe8ff", "#d4f5c9", "#ffe0b8", "#e6dcff"];
const STICKERS = ["none", "heart", "star", "pin", "tape", "sparkle"];
const clean = (s, max) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

export async function notesHandler({ method, body, ip, city, env }) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL, token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return [503, { error: "The wall's storage isn't connected yet" }];
  const redis = async cmds => {
    const r = await fetch(url.replace(/\/$/, "") + "/pipeline", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(cmds) });
    if (!r.ok) throw new Error("storage " + r.status);
    return (await r.json()).map(x => x.result);
  };
  if (method === "GET") {
    const [list, hearts] = await redis([["LRANGE", "notes", "0", "299"], ["HGETALL", "hearts"]]);
    const h = {}; for (let i = 0; i < (hearts || []).length; i += 2) h[hearts[i]] = +hearts[i + 1];
    return [200, { notes: (list || []).map(s => { try { return JSON.parse(s); } catch (_) { return null; } }).filter(Boolean), hearts: h }];
  }
  if (method !== "POST") return [405, { error: "Use GET or POST" }];
  const b = typeof body === "string" ? JSON.parse(body || "{}") : (body || {});
  const [count] = await redis([["INCR", `rl:${ip}`], ["EXPIRE", `rl:${ip}`, "60", "NX"]]);
  if (count > 6) return [429, { error: "Slow down a little and try again in a minute" }];
  if (b.heart) {
    const id = clean(b.heart, 24); const [n] = await redis([["HINCRBY", "hearts", id, "1"]]);
    return [200, { id, hearts: n }];
  }
  const text = clean(b.text, 140), name = clean(b.name, 24) || "Someone";
  if (!text) return [400, { error: "Write something first" }];
  const note = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, name, city: clean(city, 32),
    color: COLORS.includes(b.color) ? b.color : COLORS[0], sticker: STICKERS.includes(b.sticker) ? b.sticker : "none",
    x: Math.max(-4000, Math.min(4000, Math.round(+b.x || 0))), y: Math.max(-4000, Math.min(4000, Math.round(+b.y || 0))),
    r: Math.max(-6, Math.min(6, +b.r || 0)), t: Date.now() };
  await redis([["LPUSH", "notes", JSON.stringify(note)], ["LTRIM", "notes", "0", "499"]]);
  return [200, { note }];
}
