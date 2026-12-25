import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
mkdirSync("data", { recursive: true });
const db = new DatabaseSync("data/clap.db");
db.exec(
  "CREATE TABLE IF NOT EXISTS profiles(id INTEGER PRIMARY KEY,name TEXT UNIQUE); CREATE TABLE IF NOT EXISTS films(profile INTEGER,id TEXT,record TEXT,PRIMARY KEY(profile,id)); CREATE TABLE IF NOT EXISTS config(token TEXT)",
);
if (!db.prepare("SELECT * FROM config").get())
  db.prepare("INSERT INTO config VALUES (?)").run(
    randomBytes(18).toString("hex"),
  );
const { token } = db.prepare("SELECT * FROM config").get();
const port = Number(process.env.PORT || 5180);
http
  .createServer(async (req, res) => {
    const send = (data, status = 200) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    try {
      const { pathname: p, searchParams: s } = new URL(
        req.url,
        "http://localhost",
      );
      const mime = new Map([
        ["/", "text/html"],
        ["/app.js", "text/javascript"],
        ["/style.css", "text/css"],
        ["/icon.svg", "image/svg+xml"],
        ["/manifest.json", "application/manifest+json"],
      ]);
      if (mime.has(p)) {
        res.setHeader("Content-Type", mime.get(p) + "; charset=utf-8");
        return res.end(
          readFileSync(
            new URL(p === "/" ? "index.html" : p.slice(1), import.meta.url),
          ),
        );
      }
      if (req.headers.authorization !== "Bearer " + token)
        return send(null, 401);
      if (p === "/catalog") {
        const id = s.get("id");
        const path =
          id && /^tt\d+$/.test(id)
            ? "meta/movie/" + id
            : "catalog/movie/top/search=" +
              encodeURIComponent((s.get("q") || "").slice(0, 100));
        const r = await fetch(
          "https://v3-cinemeta.strem.io/" + path + ".json",
          { signal: AbortSignal.timeout(9000) },
        );
        if (!r.ok) throw Error();
        const x = await r.json();
        return send(x.meta || x.metas || []);
      }
      const profile = Number(s.get("profile"));
      if (req.method === "POST") {
        let raw = "";
        req.setEncoding("utf8");
        for await (const part of req) {
          raw += part;
          if (raw.length > 16000) return send(null, 413);
        }
        const b = JSON.parse(raw);
        if (p === "/profiles" && typeof b.name === "string" && b.name.trim())
          return send(
            db
              .prepare(
                "INSERT INTO profiles(name) VALUES (?) ON CONFLICT(name) DO NOTHING RETURNING *",
              )
              .get(b.name.trim().slice(0, 30)) || null,
          );
        if (
          p !== "/films" ||
          !/^tt\d+$/.test(b.id) ||
          !db.prepare("SELECT id FROM profiles WHERE id=?").get(profile)
        )
          return send(null, 400);
        if (b.seen || b.later || b.like)
          db.prepare("INSERT OR REPLACE INTO films VALUES(?,?,?)").run(
            profile,
            b.id,
            raw,
          );
        else
          db.prepare("DELETE FROM films WHERE profile=? AND id=?").run(
            profile,
            b.id,
          );
        return send(true);
      }
      if (p === "/profiles")
        return send(db.prepare("SELECT * FROM profiles").all());
      if (p === "/films")
        return send(
          db
            .prepare("SELECT record FROM films WHERE profile=?")
            .all(profile)
            .map((x) => JSON.parse(x.record)),
        );
      send(null, 404);
    } catch {
      send(null, 502);
    }
  })
  .listen(port, process.env.HOST || "0.0.0.0", () => {
    for (const a of Object.values(networkInterfaces()).flat())
      if (a.family === "IPv4")
        console.log("http://" + a.address + ":" + port + "/#" + token);
  });
