// Cloudflare Worker: serves the site's files and answers /api/now-playing (Spotify), the Spotify connect pages and /api/notes
import { onRequestGet as nowPlaying } from "./functions/api/now-playing.js";
import { onRequest as notes } from "./functions/api/notes.js";
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/now-playing" || pathname === "/api/spotify-login" || pathname === "/api/spotify-callback") return nowPlaying({ request, env });
    if (pathname === "/api/notes") return notes({ request, env });
    return env.ASSETS.fetch(request);
  },
};
