import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { SignJWT, jwtVerify } from "jose";
import { initDb, getDb, saveDb } from "./db.js";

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

// ─── Helper: sql.js query wrappers ──────────────────────────────────────────

function queryAll(sql: string, params: any[] = []): any[] {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results: any[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function queryOne(sql: string, params: any[] = []): any | undefined {
  const results = queryAll(sql, params);
  return results[0];
}

function runSql(sql: string, params: any[] = []): void {
  const db = getDb();
  db.run(sql, params);
  saveDb();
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
  const member = queryOne("SELECT * FROM members WHERE name = ?", [name]);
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
  const members = queryAll("SELECT * FROM members ORDER BY name ASC");
  res.json(members);
});

// POST /api/admin/members
app.post("/api/admin/members", requireAuth("admin"), (req, res) => {
  const { name } = req.body ?? {};
  if (!name || typeof name !== "string" || !name.trim()) {
    res.status(400).json({ error: "名前を入力してください" });
    return;
  }
  const existing = queryOne("SELECT id FROM members WHERE name = ?", [name.trim()]);
  if (existing) {
    res.status(409).json({ error: "同じ名前のメンバーが既に存在します" });
    return;
  }
  runSql("INSERT INTO members (name) VALUES (?)", [name.trim()]);
  const inserted = queryOne("SELECT * FROM members WHERE name = ?", [name.trim()]);
  res.json({ id: inserted.id, name: inserted.name });
});

// DELETE /api/admin/members/:id
app.delete("/api/admin/members/:id", requireAuth("admin"), (req, res) => {
  const id = parseInt(req.params.id, 10);
  const member = queryOne("SELECT id FROM members WHERE id = ?", [id]);
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません" });
    return;
  }
  runSql("DELETE FROM payments WHERE member_id = ?", [id]);
  runSql("DELETE FROM members WHERE id = ?", [id]);
  res.json({ success: true });
});

// GET /api/admin/payments?yearMonth=YYYY-MM
app.get("/api/admin/payments", requireAuth("admin"), (req, res) => {
  const { yearMonth } = req.query;
  if (!yearMonth || typeof yearMonth !== "string") {
    res.status(400).json({ error: "yearMonth パラメータが必要です" });
    return;
  }
  const payments = queryAll("SELECT * FROM payments WHERE year_month = ?", [yearMonth]);
  res.json(payments);
});

// POST /api/admin/payments/toggle
app.post("/api/admin/payments/toggle", requireAuth("admin"), (req, res) => {
  const { memberId, yearMonth, paid } = req.body ?? {};
  if (!memberId || !yearMonth || paid === undefined) {
    res.status(400).json({ error: "memberId, yearMonth, paid が必要です" });
    return;
  }
  const member = queryOne("SELECT id FROM members WHERE id = ?", [memberId]);
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません" });
    return;
  }
  const paidInt = paid ? 1 : 0;
  const existing = queryOne(
    "SELECT id FROM payments WHERE member_id = ? AND year_month = ?",
    [memberId, yearMonth]
  );
  if (existing) {
    runSql(
      "UPDATE payments SET paid = ?, updated_at = CURRENT_TIMESTAMP WHERE member_id = ? AND year_month = ?",
      [paidInt, memberId, yearMonth]
    );
  } else {
    runSql(
      "INSERT INTO payments (member_id, year_month, paid) VALUES (?, ?, ?)",
      [memberId, yearMonth, paidInt]
    );
  }
  res.json({ success: true });
});

// ─── Member routes ─────────────────────────────────────────────────────────────

// GET /api/member/payments
app.get("/api/member/payments", requireAuth("member"), (req, res) => {
  const session = (req as any).session as SessionPayload;
  const member = queryOne("SELECT * FROM members WHERE id = ?", [session.memberId!]);
  if (!member) {
    res.status(404).json({ error: "メンバーが見つかりません" });
    return;
  }
  const payments = queryAll(
    "SELECT * FROM payments WHERE member_id = ? ORDER BY year_month DESC LIMIT 12",
    [session.memberId!]
  );
  res.json({ member, payments });
});

// ─── Serve frontend ───────────────────────────────────────────────────────────

const distPath = path.join(__dirname, "../public");
app.use(express.static(distPath));
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

// ─── Start ────────────────────────────────────────────────────────────────────

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ カポエイラ月謝管理サーバー起動: http://localhost:${PORT}`);
    console.log(`   管理者パスワード: ${ADMIN_PASSWORD}`);
    console.log(`   メンバーパスワード: ${MEMBER_PASSWORD}`);
  });
});
