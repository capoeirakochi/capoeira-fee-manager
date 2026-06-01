import pg from "pg";

const { Pool } = pg;

let pool: pg.Pool | null = null;

export async function initDb(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  // Create tables
  await pool.query(`
    CREATE TABLE IF NOT EXISTS members (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES members(id),
      year_month TEXT NOT NULL,
      paid INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(member_id, year_month)
    );
  `);

  await pool.query("CREATE INDEX IF NOT EXISTS idx_payments_year_month ON payments(year_month);");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_payments_member_id ON payments(member_id);");

  console.log("✅ PostgreSQLデータベース初期化完了");
}

export function getPool(): pg.Pool {
  if (!pool) {
    throw new Error("Database not initialized. Call initDb() first.");
  }
  return pool;
}
