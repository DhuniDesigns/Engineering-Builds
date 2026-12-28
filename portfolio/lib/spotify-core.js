// What Hafsoh is listening to on Spotify, for the music card on the homepage.
// Used by the Cloudflare Worker (worker.js) and the Vercel functions in /api.
// Needs three secrets (Cloudflare: Settings → Variables and Secrets; Vercel: Settings → Environment Variables):
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET  from your app at https://developer.spotify.com/dashboard
//   SPOTIFY_REFRESH_TOKEN                     shown once by /api/spotify-login after you approve access
// The connect pages (/api/spotify-login, /api/spotify-callback) switch themselves off once SPOTIFY_REFRESH_TOKEN is set.
const SCOPES = "user-read-currently-playing user-read-recently-played";
let tok = null, tokExp = 0, cache = null, cacheAt = 0;
const json = (status, data, maxAge = 0) => ({ status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": maxAge ? `public, max-age=${maxAge}, s-maxage=${maxAge}` : "no-store" }, body: JSON.stringify(data) });
const html = (status, body) => ({ status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }, body });
const basic = env => "Basic " + btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function token(env) {
  if (tok && Date.now() < tokExp - 60000) return tok;
  const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { Authorization: basic(env), "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: env.SPOTIFY_REFRESH_TOKEN }) });
  if (!r.ok) throw new Error(`Spotify sign-in answered ${r.status}`);
  const d = await r.json(); tok = d.access_token; tokExp = Date.now() + (d.expires_in || 3600) * 1000; return tok;
}
function pick(t) {
  if (!t || !t.id || t.type === "episode") return null;
  const imgs = (t.album && t.album.images) || [];
  const art = imgs.slice().sort((a, b) => Math.abs((a.width || 300) - 300) - Math.abs((b.width || 300) - 300))[0];
  return { id: t.id, t: t.name, a: (t.artists || []).map(x => x.name).join(", "), al: (t.album && t.album.name) || "", y: ((t.album && t.album.release_date) || "").slice(0, 4), art: art ? art.url : "", url: (t.external_urls && t.external_urls.spotify) || "" };
}

// Last.fm backup: scrobbles keep a reliable "recently played" even when Spotify's own history comes back empty.
const LFM_BLANK = /2a96cbd8b46e442fc41c2b86b821562f/;
async function lastfm(env) {
  if (!env.LASTFM_USER || !env.LASTFM_API_KEY) return null;
  const q = new URLSearchParams({ method: "user.getrecenttracks", user: env.LASTFM_USER, api_key: env.LASTFM_API_KEY, format: "json", limit: "12" });
  const r = await fetch(`https://ws.audioscrobbler.com/2.0/?${q}`);
  if (!r.ok) throw new Error(`lastfm ${r.status}`);
  const d = await r.json(), list = [];
  for (const it of (d.recenttracks && d.recenttracks.track) || []) {
    const t = it.name, a = it.artist && (it.artist["#text"] || it.artist.name);
    if (!t || !a || list.some(x => x.t === t && x.a === a)) continue;
    const art = ((it.image || []).map(i => i["#text"]).filter(u => u && !LFM_BLANK.test(u)).pop()) || "";
    list.push({ id: "", t, a, al: (it.album && it.album["#text"]) || "", y: "", art, url: it.url || "", live: !!(it["@attr"] && it["@attr"].nowplaying) });
    if (list.length >= 7) break;
  }
  if (!list.length) return null;
  const [track, ...recent] = list;
  return { source: "lastfm", nowPlaying: track.live, track, recent };
}

export async function nowPlaying(env) {
  const hasSp = env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET && env.SPOTIFY_REFRESH_TOKEN;
  const hasLf = env.LASTFM_USER && env.LASTFM_API_KEY;
  if (!hasSp && !hasLf) return json(503, { error: "No music source is connected yet" });
  if (cache && Date.now() - cacheAt < 15000) return json(200, cache, 15);
  const why = [];
  if (hasSp) {
    try {
      const t = await token(env), h = { Authorization: `Bearer ${t}` };
      let track = null, live = false;
      const c = await fetch("https://api.spotify.com/v1/me/player/currently-playing", { headers: h });
      why.push(`now=${c.status}`);
      if (c.status === 200) { const d = await c.json().catch(() => null); track = pick(d && d.item); live = !!(track && d.is_playing); }
      const r = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=20", { headers: h });
      why.push(`recent=${r.status}`);
      const recent = [];
      if (r.ok) { const d = await r.json(); for (const it of d.items || []) { const p = pick(it.track); if (p && !recent.some(x => x.id === p.id) && (!track || p.id !== track.id)) recent.push({ ...p, playedAt: it.played_at }); if (recent.length >= 6) break; } }
      if (!track && recent.length) track = recent.shift();
      if (track) { cache = { source: "spotify", nowPlaying: live, track, recent }; cacheAt = Date.now(); return json(200, cache, 15); }
    } catch (e) { why.push(`spotify=${String(e.message).slice(0, 60)}`); }
  }
  if (hasLf) {
    try { const lf = await lastfm(env); if (lf) { cache = lf; cacheAt = Date.now(); return json(200, cache, 15); } why.push("lastfm=empty"); }
    catch (e) { why.push(String(e.message).slice(0, 40)); }
  }
  const res = json(204, {}); res.headers["X-NP-Why"] = why.join(" ") || "none"; res.headers["Access-Control-Expose-Headers"] = "X-NP-Why"; return res;
}

export function login(env, origin) {
  if (env.SPOTIFY_REFRESH_TOKEN) return html(404, "<p>Spotify is already connected.</p>");
  if (!env.SPOTIFY_CLIENT_ID) return html(500, "<p>Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET first.</p>");
  const q = new URLSearchParams({ client_id: env.SPOTIFY_CLIENT_ID, response_type: "code", redirect_uri: `${origin}/api/spotify-callback`, scope: SCOPES });
  return { status: 302, headers: { Location: `https://accounts.spotify.com/authorize?${q}`, "Cache-Control": "no-store" }, body: "" };
}

export async function callback(env, origin, code, error) {
  if (env.SPOTIFY_REFRESH_TOKEN) return html(404, "<p>Spotify is already connected.</p>");
  if (error || !code) return html(400, `<p>Spotify didn't connect${error ? `: ${esc(error)}` : ""}. Go back and try again.</p>`);
  const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { Authorization: basic(env), "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: `${origin}/api/spotify-callback` }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.refresh_token) return html(400, `<p>Spotify didn't give a token (${esc(d.error_description || d.error || r.status)}). Check the redirect URI in your Spotify app, then try again.</p>`);
  return html(200, `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spotify connected</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:64px auto;padding:0 20px;color:#111}textarea{width:100%;height:96px;font:13px ui-monospace,monospace;padding:12px;border-radius:10px;border:1px solid #ddd}code{background:#f2f2f2;padding:2px 6px;border-radius:6px}</style>
<h1>Spotify is connected</h1><p>Copy this token and add it as a secret named <code>SPOTIFY_REFRESH_TOKEN</code> in Cloudflare (and in Vercel, if you use it). Keep it private: it lets the site see what you're playing.</p>
<textarea readonly onclick="this.select()">${esc(d.refresh_token)}</textarea><p>Once it's saved, this page switches itself off and your music card starts showing what you're listening to.</p>`);
}
