// Point d'acces unique du jeu : hall of fame, replays et salles temps reel.
//   GET  /api/scores?level=alpine_easy&mode=trial        -> les 20 meilleurs
//   POST /api/scores?level=..&mode=..&name=..&value=..   -> corps = ghost JSON compresse en gzip
//   GET  /api/replays/<id>                               -> ghost gzip
//   WS   /salle/<piste>                                  -> positions en direct
import { DurableObject } from "cloudflare:workers";

const MODES = { race: "ASC", trial: "ASC", free: "DESC", comp: "DESC" }; // temps : petit = mieux ; score : grand = mieux
const KEEP = 20;                  // entrees conservees par piste et par mode : le stockage reste borne
const MAX_REPLAY = 500 * 1024;    // octets, apres compression
const MAX_PLAYERS = 16;
const MAX_MSG = 1024;
const LEVEL = /^[a-z0-9_]{1,40}$/i;

const CORS = {
  "Access-Control-Allow-Origin": "*", // GitHub Pages et double-clic (origine "null")
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(request.url);
    const room = url.pathname.match(/^\/salle\/([a-z0-9_]{1,40})$/i);
    if (room) return env.SALLE.get(env.SALLE.idFromName(room[1])).fetch(request);
    if (url.pathname.startsWith("/api/")) return env.HALL.get(env.HALL.idFromName("hall")).fetch(request);
    return json({ ok: true, service: "supreme-snowboarding" });
  },
};

export class Hall extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scores(
      id TEXT PRIMARY KEY, level TEXT, mode TEXT, name TEXT, value REAL, date INTEGER, replay BLOB,
      UNIQUE(level, mode, name))`);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const replay = url.pathname.match(/^\/api\/replays\/([a-z0-9-]+)$/i);
    if (replay && request.method === "GET") {
      const row = this.sql.exec("SELECT replay FROM scores WHERE id = ?", replay[1]).toArray()[0];
      if (!row) return json({ error: "replay inconnu" }, 404);
      return new Response(row.replay, { headers: { ...CORS, "Content-Type": "application/gzip" } });
    }
    if (url.pathname !== "/api/scores") return json({ error: "route inconnue" }, 404);

    const level = url.searchParams.get("level") || "";
    const mode = url.searchParams.get("mode") || "";
    if (!LEVEL.test(level) || !Object.hasOwn(MODES, mode)) return json({ error: "piste ou mode invalide" }, 400);
    if (request.method === "GET") return json(this.top(level, mode));
    if (request.method !== "POST") return json({ error: "methode refusee" }, 405);

    const name = (url.searchParams.get("name") || "").replace(/[\u0000-\u001f<>&"']/g, "").trim().slice(0, 16);
    const value = Number(url.searchParams.get("value"));
    const time = MODES[mode] === "ASC";
    // controles de plausibilite (ne remplacent pas un anti-triche)
    if (!name || !Number.isFinite(value) || value < (time ? 10 : 1) || value > (time ? 3600 : 1e7))
      return json({ error: "nom ou valeur invalide" }, 400);
    if (Number(request.headers.get("Content-Length")) > MAX_REPLAY) return json({ error: "replay trop gros" }, 413);
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX_REPLAY) return json({ error: "replay trop gros" }, 413);
    const head = new Uint8Array(body, 0, Math.min(2, body.byteLength));
    if (head[0] !== 0x1f || head[1] !== 0x8b) return json({ error: "replay gzip obligatoire" }, 400);

    const old = this.sql.exec("SELECT value FROM scores WHERE level=? AND mode=? AND name=?", level, mode, name).toArray()[0];
    if (old && (time ? value >= old.value : value <= old.value)) return json({ kept: false, top: this.top(level, mode) });

    const id = crypto.randomUUID();
    this.sql.exec("INSERT OR REPLACE INTO scores VALUES(?,?,?,?,?,?,?)", id, level, mode, name, value, Date.now(), body);
    this.sql.exec(`DELETE FROM scores WHERE level=? AND mode=? AND id NOT IN
      (SELECT id FROM scores WHERE level=? AND mode=? ORDER BY value ${MODES[mode]}, date LIMIT ${KEEP})`, level, mode, level, mode);
    const top = this.top(level, mode);
    return json({ kept: top.some((s) => s.id === id), id, top });
  }

  top(level, mode) {
    return this.sql.exec(
      `SELECT id, name, value, date FROM scores WHERE level=? AND mode=? ORDER BY value ${MODES[mode]}, date LIMIT ${KEEP}`,
      level, mode).toArray();
  }
}

// Une salle par piste : relaie chaque message aux autres joueurs. Hibernation : pas de cout quand personne n'envoie.
export class Salle extends DurableObject {
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return json({ error: "websocket attendu" }, 426);
    if (this.ctx.getWebSockets().length >= MAX_PLAYERS) return json({ error: "salle pleine" }, 503);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8) });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > MAX_MSG) return;
    let data;
    try { data = JSON.parse(message); } catch { return; }
    this.broadcast(ws, { id: ws.deserializeAttachment().id, d: data });
  }

  webSocketClose(ws) { this.leave(ws); }
  webSocketError(ws) { this.leave(ws); }
  leave(ws) { this.broadcast(ws, { id: ws.deserializeAttachment().id, left: true }); }

  broadcast(from, payload) {
    const text = JSON.stringify(payload);
    for (const other of this.ctx.getWebSockets()) {
      if (other === from) continue;
      try { other.send(text); } catch { /* connexion deja fermee */ }
    }
  }
}
