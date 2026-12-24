// Vercel serverless function: GET /api/notes lists the wall, POST /api/notes adds a note or a heart. Logic lives in lib/notes-core.js.
import { notesHandler } from "../lib/notes-core.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
    const city = decodeURIComponent(req.headers["x-vercel-ip-city"] || "");
    const [status, data] = await notesHandler({ method: req.method, body: req.body, ip, city, env: process.env });
    res.status(status).json(data);
  } catch (e) { res.status(500).json({ error: "Something went wrong" }); }
}
