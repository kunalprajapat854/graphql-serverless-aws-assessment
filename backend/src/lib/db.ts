import { rdsCa } from "./rds-ca.js";
import { Pool } from "pg";
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

const secretsManager = new SecretsManagerClient({});

let pool: Pool | undefined;
let poolPromise: Promise<Pool> | undefined;

interface DatabaseSecret {
  username: string;
  password: string;
}

export async function getPool(): Promise<Pool> {
  if (pool) return pool;

  if (!poolPromise) {
    poolPromise = (async () => {
      const secretArn = process.env.DB_SECRET_ARN;
      const host = process.env.DB_HOST;
      const database = process.env.DB_NAME;

      if (!secretArn || !host || !database) {
        throw new Error("Missing database environment configuration");
      }

      const response = await secretsManager.send(
        new GetSecretValueCommand({ SecretId: secretArn })
      );

      if (!response.SecretString) {
        throw new Error("Database secret has no SecretString");
      }

      const secret = JSON.parse(response.SecretString) as DatabaseSecret;

      if (!secret.username || !secret.password) {
        throw new Error("Database secret is missing credentials");
      }

      return new Pool({
        host,
        database,
        port: 5432,
        user: secret.username,
        password: secret.password,
        ssl: { ca: rdsCa, rejectUnauthorized: true },
        max: 1,
        idleTimeoutMillis: 60_000,
        connectionTimeoutMillis: 5_000,
      });
    })();
  }

  try {
    pool = await poolPromise;
    return pool;
  } finally {
    poolPromise = undefined;
  }
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  try {
    const db = await getPool();
    const result = await db.query(sql, params);
    return result.rows as T[];
  } catch (error: unknown) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? (error as { code?: string }).code
        : undefined;

    if (code === "28P01") {
      await pool?.end().catch(() => undefined);
      pool = undefined;

      const db = await getPool();
      const result = await db.query(sql, params);
      return result.rows as T[];
    }

    throw error;
  }
}
