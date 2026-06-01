import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { initDb, getDb } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = parseInt(process.env.PORT ?? "3001", 10);
const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "change-this-secret-in-production"
);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin1234";
const MEMBER_PASSWORD = process.env.MEMBER_PASSWORD ?? "capoeira2024";
const COOKIE_NAME = "capoeira_session";
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

// ─── Auth helpers ────────────────────────────────────────────────────────────

type SessionPayload = { role: "admin" | "member"; memberId?: number; name?: string };

async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("365d")
    .sign(SESSION_SECRET);
}

async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

function requireAuth(role?: "admin" | "member") {
  return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = req.cookies[COOKIE_NAME];
    const session = await verifySession(token);
    if (!session) {
      res.status(401).json({ error: "ログインが必要です" });
      return;
    }
    if (role && session.role !== role) {
      res.status(403).json({ error: "権限がありません" });
      return;
    }
    (req as any).session = session;
    next();
  };
}

// ─── Auth routes ─────────────────────────────────────────────────────────────

// POST /api/auth/login/admin
app.post("/api/auth/login/admin", async (req, res) => {
  const { password } = req.body ?? {};
  if (!password || password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "パスワードが正しくありません" });
    return;
  }
  const token = await signSession({ role: "admin" });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ONE_YEAR_MS,
    path: "/",
  });
  res.json({ role: "admin" });
});

// POST /api/auth/login/member
app.post("/api/auth/login/member", async (req, res) => {
  const { name, password } = req.body ?? {};
  if (!name || !password) {
    res.status(400).json({ error: "名前とパスワードを入力してください" });
    return;
  }
  if (password !== MEMBER_PASSWORD) {
    res.status(401).json({ error: "パスワードが正しくありません" });
    return;
  }
  const db = getDb();
  const member = db.prepare("SELECT * FROM members WHERE name = ?").get(name) as any;
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません。管理者に登録を依頼してください。" });
    return;
  }
  const token = await signSession({ role: "member", memberId: member.id, name: member.name });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ONE_YEAR_MS,
    path: "/",
  });
  res.json({ role: "member", memberId: member.id, name: member.name });
});

// POST /api/auth/logout
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ success: true });
});

// GET /api/auth/me
app.get("/api/auth/me", async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  const session = await verifySession(token);
  if (!session) {
    res.json({ authenticated: false });
    return;
  }
  res.json({ authenticated: true, ...session });
});

// ─── Admin routes ─────────────────────────────────────────────────────────────

// GET /api/admin/members
app.get("/api/admin/members", requireAuth("admin"), (req, res) => {
  const db = getDb();
  const members = db.prepare("SELECT * FROM members ORDER BY name ASC").all();
  res.json(members);
});

// POST /api/admin/members
app.post("/api/admin/members", requireAuth("admin"), (req, res) => {
  const { name } = req.body ?? {};
  if (!name || typeof name !== "string" || !name.trim()) {
    res.status(400).json({ error: "名前を入力してください" });
    return;
  }
  const db = getDb();
  const existing = db.prepare("SELECT id FROM members WHERE name = ?").get(name.trim());
  if (existing) {
    res.status(409).json({ error: "同じ名前のメンバーが既に存在します" });
    return;
  }
  const result = db.prepare("INSERT INTO members (name) VALUES (?)").run(name.trim());
  res.json({ id: result.lastInsertRowid, name: name.trim() });
});

// DELETE /api/admin/members/:id
app.delete("/api/admin/members/:id", requireAuth("admin"), (req, res) => {
  const id = parseInt(req.params.id, 10);
  const db = getDb();
  const member = db.prepare("SELECT id FROM members WHERE id = ?").get(id);
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません" });
    return;
  }
  db.prepare("DELETE FROM payments WHERE member_id = ?").run(id);
  db.prepare("DELETE FROM members WHERE id = ?").run(id);
  res.json({ success: true });
});

// GET /api/admin/payments?yearMonth=YYYY-MM
app.get("/api/admin/payments", requireAuth("admin"), (req, res) => {
  const { yearMonth } = req.query;
  if (!yearMonth || typeof yearMonth !== "string") {
    res.status(400).json({ error: "yearMonth パラメータが必要です" });
    return;
  }
  const db = getDb();
  const payments = db
    .prepare("SELECT * FROM payments WHERE year_month = ?")
    .all(yearMonth);
  res.json(payments);
});

// POST /api/admin/payments/toggle
app.post("/api/admin/payments/toggle", requireAuth("admin"), (req, res) => {
  const { memberId, yearMonth, paid } = req.body ?? {};
  if (!memberId || !yearMonth || paid === undefined) {
    res.status(400).json({ error: "memberId, yearMonth, paid が必要です" });
    return;
  }
  const db = getDb();
  const member = db.prepare("SELECT id FROM members WHERE id = ?").get(memberId);
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません" });
    return;
  }
  const paidInt = paid ? 1 : 0;
  const existing = db
    .prepare("SELECT id FROM payments WHERE member_id = ? AND year_month = ?")
    .get(memberId, yearMonth);
  if (existing) {
    db.prepare("UPDATE payments SET paid = ?, updated_at = CURRENT_TIMESTAMP WHERE member_id = ? AND year_month = ?")
      .run(paidInt, memberId, yearMonth);
  } else {
    db.prepare("INSERT INTO payments (member_id, year_month, paid) VALUES (?, ?, ?)")
      .run(memberId, yearMonth, paidInt);
  }
  res.json({ success: true });
});

// ─── Member routes ─────────────────────────────────────────────────────────────

// GET /api/member/payments
app.get("/api/member/payments", requireAuth("member"), (req, res) => {
  const session = (req as any).session as SessionPayload;
  const db = getDb();
  const member = db.prepare("SELECT * FROM members WHERE id = ?").get(session.memberId) as any;
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません" });
    return;
  }
  const payments = db
    .prepare("SELECT * FROM payments WHERE member_id = ? ORDER BY year_month DESC LIMIT 12")
    .all(session.memberId);
  res.json({ member, payments });
});

// ─── Serve frontend ───────────────────────────────────────────────────────────

const distPath = path.join(__dirname, "../public");
app.use(express.static(distPath));
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

// ─── Start ────────────────────────────────────────────────────────────────────

initDb();
app.listen(PORT, () => {
  console.log(`✅ カポエイラ月謝管理サーバー起動: http://localhost:${PORT}`);
  console.log(`   管理者パスワード: ${ADMIN_PASSWORD}`);
  console.log(`   メンバーパスワード: ${MEMBER_PASSWORD}`);
});
