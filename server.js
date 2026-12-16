import express from "express";
import { TikTokLiveConnection, isStreakEnd } from "@tokioapp/connector";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 10000;
const TIKTOK_USERNAME = (process.env.TIKTOK_USERNAME || "").trim().replace(/^@/, "");

app.use(express.json({ limit: "32kb" }));
// Allow the Netlify-hosted screen to read live events from this Render service.
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.static(path.join(__dirname, "public")));

const teams = [
  { id: "bjk", name: "BEŞİKTAŞ", short: "BJK", gift: "GG", score: 0 },
  { id: "fb", name: "FENERBAHÇE", short: "FB", gift: "Gül", score: 0 },
  { id: "ts", name: "TRABZONSPOR", short: "TS", gift: "Dondurma Külahı", score: 0 },
  { id: "gs", name: "GALATASARAY", short: "GS", gift: "Parlıyorsun", score: 0 },
  { id: "amed", name: "AMEDSPOR", short: "AMED", gift: "TikTok", score: 0 }
];

let status = TIKTOK_USERNAME ? "TikTok LIVE bağlantısı hazırlanıyor…" : "Render ayarlarına TikTok kullanıcı adı girilmeli.";
let lastGift = null;
let connection = null;
const clients = new Set();
const recent = new Set();

function leaderId() {
  const max = Math.max(...teams.map(t => t.score));
  if (max <= 0) return null;
  const leaders = teams.filter(t => t.score === max);
  return leaders.length === 1 ? leaders[0].id : null;
}
function snapshot() {
  return { teams, leaderId: leaderId(), status, lastGift, username: TIKTOK_USERNAME };
}
function publish() {
  const payload = `data: ${JSON.stringify(snapshot())}\n\n`;
  for (const res of clients) res.write(payload);
}
function setStatus(value) { status = value; publish(); }

function normalize(s) {
  return String(s || "").normalize("NFKC").toLocaleLowerCase("tr-TR").trim();
}
const giftAliases = new Map([
  ["gg", "bjk"], ["gg1", "bjk"],
  ["gül", "fb"], ["gul", "fb"], ["rose", "fb"],
  ["dondurma külahı", "ts"], ["dondurma kulahi", "ts"], ["ice cream cone", "ts"],
  ["parlıyorsun", "gs"], ["parliyorsun", "gs"], ["you're shining", "gs"],
  ["tiktok", "amed"]
]);

function handleGift(gift) {
  // Streak gifts are scored only once, at the final repeat update.
  if (isStreakEnd(gift) === false) return;
  const giftName = gift.gift?.name || "";
  const teamId = giftAliases.get(normalize(giftName));
  if (!teamId) {
    lastGift = { text: `Eşleşmeyen hediye: ${giftName || "Bilinmeyen"}`, matched: false };
    publish();
    return;
  }
  const count = Math.max(1, Number(gift.repeatCount) || 1);
  const eventId = String(gift.common?.msgId || `${gift.user?.userId || "u"}-${giftName}-${Date.now()}`);
  if (recent.has(eventId)) return;
  recent.add(eventId);
  if (recent.size > 500) recent.delete(recent.values().next().value);

  const team = teams.find(t => t.id === teamId);
  team.score += count;
  lastGift = {
    text: `${gift.user?.nickname || "Bir izleyici"} · ${giftName} ×${count} → ${team.short} +${count}`,
    matched: true,
    teamId
  };
  publish();
}

async function startTikTok() {
  if (!TIKTOK_USERNAME) return;
  try {
    connection = new TikTokLiveConnection(TIKTOK_USERNAME);
    connection.on("gift", handleGift);
    connection.on("connected", () => setStatus(`@${TIKTOK_USERNAME} LIVE bağlantısı kuruldu ✓`));
    connection.on("reconnecting", ({ attempt }) => setStatus(`Bağlantı yenileniyor… (${attempt})`));
    connection.on("disconnected", ({ reason, willReconnect }) =>
      setStatus(willReconnect ? `Bağlantı koptu, yeniden bağlanıyor…` : `Bağlantı kapandı: ${reason || ""}`));
    connection.on("streamEnd", () => setStatus("Yayın sona erdi."));
    connection.on("error", (err) => setStatus(`Bağlantı uyarısı: ${err.message || "bilinmeyen hata"}`));
    await connection.connect();
    setStatus(`@${TIKTOK_USERNAME} LIVE bağlantısı kuruldu ✓`);
  } catch (err) {
    setStatus(`İlk bağlantı kurulamadı: ${err.message || err}. Yayın açıkken tekrar deneyin.`);
  }
}

app.get("/api/state", (_req, res) => res.json(snapshot()));
app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  clients.add(res);
  res.write(`data: ${JSON.stringify(snapshot())}\n\n`);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), 20000);
  req.on("close", () => { clearInterval(heartbeat); clients.delete(res); });
});
app.get("/health", (_req, res) => res.json({ ok: true, status, clients: clients.size }));
app.post("/api/reset", (_req, res) => {
  for (const t of teams) t.score = 0;
  lastGift = { text: "Puanlar sıfırlandı.", matched: false };
  publish();
  res.json(snapshot());
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`5 Takım Arena listening on ${PORT}`);
  startTikTok();
});
