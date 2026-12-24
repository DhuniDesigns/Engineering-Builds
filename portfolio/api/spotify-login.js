// Vercel function: one-time Spotify connect. Switches itself off once SPOTIFY_REFRESH_TOKEN is set.
import { login } from "../lib/spotify-core.js";
export default function handler(req, res) {
  const { status, headers, body } = login(process.env, `https://${req.headers.host}`);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.status(status).send(body);
}
