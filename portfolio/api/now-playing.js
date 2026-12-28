import { nowPlaying } from "../lib/spotify-core.js";

// The Spotify keys live on Cloudflare. When this Vercel copy doesn't have them,
// ask the Cloudflare worker instead of answering 503.
const FALLBACK = "https://dhuni-designs.dhunibash.workers.dev/api/now-playing";
const hasSpotify = (env) => env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET && env.SPOTIFY_REFRESH_TOKEN;

export default async function handler(req, res) {
  if (!hasSpotify(process.env)) {
    try {
      const r = await fetch(FALLBACK, { headers: { accept: "application/json" } });
      res.setHeader("cache-control", r.headers.get("cache-control") || "public, max-age=0, s-maxage=30");
      if (r.status === 204) return res.status(204).end();
      res.setHeader("content-type", r.headers.get("content-type") || "application/json");
      return res.status(r.status).send(await r.text());
    } catch {
      return res.status(204).end();
    }
  }
  const { status, headers, body } = await nowPlaying(process.env);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  status === 204 ? res.status(204).end() : res.status(status).send(body);
}
