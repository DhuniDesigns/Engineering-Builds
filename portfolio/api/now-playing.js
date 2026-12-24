// Vercel function: GET /api/now-playing — what Hafsoh is listening to on Spotify. Logic: lib/spotify-core.js
import { nowPlaying } from "../lib/spotify-core.js";
export default async function handler(req, res) {
  const { status, headers, body } = await nowPlaying(process.env);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  status === 204 ? res.status(204).end() : res.status(status).send(body);
}
