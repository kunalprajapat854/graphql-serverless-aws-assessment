import { AppSyncResolverEvent } from "aws-lambda";
import { query } from "../lib/db";

export const handler = async (
  event: AppSyncResolverEvent<{ id: string }>
) => {
  const rows = await query(
    `SELECT id, name, email, created_at AS "createdAt"
     FROM users
     WHERE id = $1`,
    [event.arguments.id]
  );

  return rows[0] ?? null;
};
