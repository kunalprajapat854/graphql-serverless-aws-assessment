import { Pool } from "pg";
import { readFileSync } from "node:fs";
import path from "node:path";

const rdsCa = readFileSync(
  path.resolve(__dirname, "../certs/global-bundle.pem"),
  "utf8"
);

let pool: Pool | undefined;

export function getPool(): Pool {
  if (pool) return pool;

  const host = process.env.DB_HOST;
  const database = process.env.DB_NAME;
  const username = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;

  if (!host || !database || !username || !password) {
    throw new Error("Missing database environment configuration");
  }

  pool = new Pool({
    host,
    port: 5432,
    database,
    user: username,
    password,
    ssl: {
      ca: rdsCa,
      rejectUnauthorized: true,
    },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  return pool;
}
