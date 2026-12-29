// Point d'acces unique du jeu : hall of fame, replays et salles temps reel.
//   GET  /api/scores?level=alpine_easy&mode=trial        -> les 20 meilleurs
//   POST /api/scores?level=..&mode=..&name=..&value=..   -> corps = ghost JSON compresse en gzip
//   GET  /api/replays/<id>                               -> ghost gzip
//   WS   /salle/<piste>[?spec=1]                         -> positions en direct (spec : spectateur, lecture seule)
//   POST /api/register, /api/login  {name,password}      -> {name,token} ; un compte reserve le pseudo
//   WS   /presence                                       -> joueurs connectes et leur piste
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
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};
const NAME = /^[\p{L}\p{N} _.-]{2,16}$/u;
const MAX_ACCOUNTS = 500;
const MAX_FAILS = 5, LOCK_MS = 15 * 60 * 1000;
const cleanName = (s) => String(s || "").normalize("NFKC").replace(/\s+/g, " ").trim();
const keyOf = (name) => name.toLowerCase();
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sha = async (s) => b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
async function pbkdf2(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
}

const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(request.url);
    const room = url.pathname.match(/^\/salle\/([a-z0-9_]{1,40})$/i);
    if (room) return env.SALLE.get(env.SALLE.idFromName(room[1])).fetch(request);
    if (url.pathname === "/presence") return env.PRESENCE.get(env.PRESENCE.idFromName("all")).fetch(request);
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
    this.sql.exec(`CREATE TABLE IF NOT EXISTS accounts(
      key TEXT PRIMARY KEY, name TEXT, salt TEXT, hash TEXT, fails INTEGER DEFAULT 0, locked INTEGER DEFAULT 0)`);
    this.sql.exec("CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, key TEXT, date INTEGER)");
  }

  account(name) { return this.sql.exec("SELECT * FROM accounts WHERE key = ?", keyOf(name)).toArray()[0]; }

  // appele aussi par Presence : pseudo du porteur du jeton, ou null
  async whoami(token) {
    if (!token) return null;
    const row = this.sql.exec("SELECT a.name FROM sessions s JOIN accounts a ON a.key = s.key WHERE s.token = ?", await sha(String(token))).toArray()[0];
    return row ? row.name : null;
  }
  reserved(name) { return !!this.account(cleanName(name)); }

  async auth(request, register) {
    let body;
    try { body = JSON.parse((await request.text()).slice(0, 1000)); } catch { return json({ error: "requete invalide" }, 400); }
    const name = cleanName(body?.name), password = String(body?.password || "");
    if (!NAME.test(name)) return json({ error: "pseudo : 2 a 16 lettres, chiffres, espaces . _ -" }, 400);
    if (password.length < 8 || password.length > 100) return json({ error: "mot de passe : 8 caracteres minimum" }, 400);
    const key = keyOf(name);
    if (register) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const hash = await pbkdf2(password, salt);
      // verification apres le calcul : deux inscriptions simultanees ne peuvent pas passer toutes les deux
      if (this.account(name)) return json({ error: "pseudo deja reserve" }, 409);
      if (this.sql.exec("SELECT COUNT(*) AS n FROM accounts").one().n >= MAX_ACCOUNTS) return json({ error: "inscriptions fermees" }, 403);
      this.sql.exec("INSERT INTO accounts(key,name,salt,hash) VALUES(?,?,?,?)", key, name, b64(salt), hash);
    } else {
      const a = this.account(name);
      if (a && a.locked > Date.now()) return json({ error: "trop d'essais, reessayer dans 15 minutes" }, 429);
      // le compteur est incremente avant le calcul, pour que des essais en parallele soient comptes
      if (a) this.sql.exec("UPDATE accounts SET fails = fails + 1, locked = CASE WHEN fails + 1 >= ? THEN ? ELSE 0 END WHERE key = ?", MAX_FAILS, Date.now() + LOCK_MS, key);
      if (!a || (await pbkdf2(password, unb64(a.salt))) !== a.hash) return json({ error: "pseudo ou mot de passe incorrect" }, 401);
      this.sql.exec("UPDATE accounts SET fails = 0, locked = 0 WHERE key = ?", key);
    }
    const token = b64(crypto.getRandomValues(new Uint8Array(32)));
    this.sql.exec("INSERT INTO sessions VALUES(?,?,?)", await sha(token), key, Date.now());
    this.sql.exec("DELETE FROM sessions WHERE key = ? AND token NOT IN (SELECT token FROM sessions WHERE key = ? ORDER BY date DESC LIMIT 5)", key, key);
    return json({ name: this.account(name).name, token });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const replay = url.pathname.match(/^\/api\/replays\/([a-z0-9-]+)$/i);
    if (replay && request.method === "GET") {
      const row = this.sql.exec("SELECT replay FROM scores WHERE id = ?", replay[1]).toArray()[0];
      if (!row) return json({ error: "replay inconnu" }, 404);
      return new Response(row.replay, { headers: { ...CORS, "Content-Type": "application/gzip" } });
    }
    if ((url.pathname === "/api/register" || url.pathname === "/api/login") && request.method === "POST")
      return this.auth(request, url.pathname === "/api/register");
    if (url.pathname !== "/api/scores") return json({ error: "route inconnue" }, 404);

    const level = url.searchParams.get("level") || "";
    const mode = url.searchParams.get("mode") || "";
    if (!LEVEL.test(level) || !Object.hasOwn(MODES, mode)) return json({ error: "piste ou mode invalide" }, 400);
    if (request.method === "GET") return json(this.top(level, mode));
    if (request.method !== "POST") return json({ error: "methode refusee" }, 405);

    let name = cleanName((url.searchParams.get("name") || "").replace(/[\u0000-\u001f<>&"']/g, "")).slice(0, 16);
    const owner = this.account(name);
    if (owner) { // pseudo reserve : seul son proprietaire peut l'utiliser
      const who = await this.whoami((request.headers.get("Authorization") || "").replace(/^Bearer /, ""));
      if (!who || keyOf(who) !== owner.key) return json({ error: "pseudo reserve" }, 403);
      name = owner.name;
    }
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
// Spectateurs (?spec=1) : ils recoivent tout mais n'envoient rien, ne comptent pas parmi les joueurs et ne sont pas annonces aux autres
// (le lobby regarde ainsi les courses et concours en cours).
const MAX_SPECTATORS = 8;
export class Salle extends DurableObject {
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return json({ error: "websocket attendu" }, 426);
    const spec = new URL(request.url).searchParams.get("spec") === "1";
    const all = this.ctx.getWebSockets(), nSpec = all.filter((w) => w.deserializeAttachment()?.spec).length;
    if (spec ? nSpec >= MAX_SPECTATORS : all.length - nSpec >= MAX_PLAYERS) return json({ error: "salle pleine" }, 503);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), spec });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > MAX_MSG || ws.deserializeAttachment()?.spec) return;
    let data;
    try { data = JSON.parse(message); } catch { return; }
    this.broadcast(ws, { id: ws.deserializeAttachment().id, d: data });
  }

  webSocketClose(ws) { this.leave(ws); }
  webSocketError(ws) { this.leave(ws); }
  leave(ws) { if (!ws.deserializeAttachment()?.spec) this.broadcast(ws, { id: ws.deserializeAttachment().id, left: true }); }

  broadcast(from, payload) {
    const text = JSON.stringify(payload);
    for (const other of this.ctx.getWebSockets()) {
      if (other === from) continue;
      try { other.send(text); } catch { /* connexion deja fermee */ }
    }
  }
}

// Qui est en ligne, et sur quelle piste. Le client envoie {token?, name?, level} a la connexion puis a chaque changement.
export class Presence extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); // sans reveiller l'objet
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return json({ error: "websocket attendu" }, 426);
    if (this.ctx.getWebSockets().length >= 100) return json({ error: "complet" }, 503);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > MAX_MSG) return;
    let d;
    try { d = JSON.parse(message); } catch { return; }
    if (!d || !LEVEL.test(d.level || "")) return;
    let me = ws.deserializeAttachment();
    if (!me || d.token !== undefined || d.name !== undefined) {
      const hall = this.env.HALL.get(this.env.HALL.idFromName("hall"));
      let name = d.token ? await hall.whoami(d.token) : null;
      const account = !!name;
      if (!name) { // invite : ne peut pas emprunter un pseudo reserve
        name = cleanName(d.name);
        if (!NAME.test(name) || (await hall.reserved(name))) name = "Invite";
      }
      me = { name, account };
    }
    const live = typeof d.live === "string" && /^[ck]_[a-z0-9]{4,40}$/i.test(d.live) ? d.live : ""; // salle de la partie en cours : le lobby peut la regarder
    ws.serializeAttachment({ name: me.name, account: me.account, level: d.level, live });
    this.publish();
  }

  webSocketClose(ws) { this.publish(ws); }
  webSocketError(ws) { this.publish(ws); }

  publish(gone) {
    const open = this.ctx.getWebSockets().filter((w) => w !== gone && w.deserializeAttachment());
    const players = open.map((w) => w.deserializeAttachment());
    for (let i = 0; i < open.length; i++) {
      try { open[i].send(JSON.stringify({ you: i, players })); } catch { /* connexion fermee */ }
    }
  }
}
