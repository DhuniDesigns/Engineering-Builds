// Cloudflare Worker route for /api/notes. Same logic as the Vercel function (lib/notes-core.js).
// Add KV_REST_API_URL and KV_REST_API_TOKEN as Secrets in Cloudflare (Settings → Variables and Secrets).
import { notesHandler } from "../../lib/notes-core.js";
export async function onRequest({ request, env }) {
  try {
    const ip = request.headers.get("cf-connecting-ip") || "anon";
    const body = request.method === "POST" ? await request.text() : null;
    const [status, data] = await notesHandler({ method: request.method, body, ip, city: request.cf?.city || "", env });
    return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (e) { return new Response(JSON.stringify({ error: "Something went wrong" }), { status: 500, headers: { "Content-Type": "application/json" } }); }
}
