import { nowPlaying } from "../lib/spotify-core.js";

// The Spotify keys live on Cloudflare. When this Vercel copy doesn't have them, ask the Cloudflare worker first,
// then fall back to Last.fm (which Vercel does have), so the card always shows the latest song.
const CF = "https://dhuni-designs.dhunibash.workers.dev/api/now-playing";
const hasSpotify = (env) => env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET && env.SPOTIFY_REFRESH_TOKEN;
const send = (res, { status, headers, body }) => { for (const [k, v] of Object.entries(headers)) res.setHeader(k, v); status === 204 ? res.status(204).end() : res.status(status).send(body); };

export default async function handler(req, res) {
  if (!hasSpotify(process.env)) {
    try {
      const r = await fetch(CF, { headers: { accept: "application/json" } });
      if (r.status === 200) {
        res.setHeader("content-type", "application/json"); res.setHeader("cache-control", "public, max-age=15, s-maxage=15");
        return res.status(200).send(await r.text());
      }
      res.setHeader("X-NP-CF", `${r.status} ${r.headers.get("x-np-why") || ""}`.trim());
    } catch (e) { res.setHeader("X-NP-CF", "unreachable"); }
  }
  const out = await nowPlaying(process.env);
  if (out.headers) out.headers["Access-Control-Expose-Headers"] = "X-NP-Why, X-NP-CF";
  send(res, out);
}
