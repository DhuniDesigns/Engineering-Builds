// Vercel function: Spotify sends you back here after you approve access; shows the refresh token once.
import { callback } from "../lib/spotify-core.js";
export default async function handler(req, res) {
  const { status, headers, body } = await callback(process.env, `https://${req.headers.host}`, req.query.code, req.query.error);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.status(status).send(body);
}
