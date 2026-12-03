import { AppSyncResolverEvent } from "aws-lambda";
import { query } from "../lib/db";

export const handler = async (
  event: AppSyncResolverEvent<{ id: string }>
) => {
  const rows = await query(
    `DELETE FROM users
     WHERE id = $1
     RETURNING id, name, email, created_at AS "createdAt"`,
    [event.arguments.id]
  );

  return rows[0] ?? null;
};
