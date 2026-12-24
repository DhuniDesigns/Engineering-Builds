// Cloudflare Worker routes for the music card: /api/now-playing, plus the one-time Spotify connect pages. Logic: lib/spotify-core.js
import { nowPlaying, login, callback } from "../../lib/spotify-core.js";
const send = ({ status, headers, body }) => new Response(status === 204 ? null : body, { status, headers });
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (u.pathname === "/api/spotify-login") return send(login(env, u.origin));
  if (u.pathname === "/api/spotify-callback") return send(await callback(env, u.origin, u.searchParams.get("code"), u.searchParams.get("error")));
  return send(await nowPlaying(env));
}
