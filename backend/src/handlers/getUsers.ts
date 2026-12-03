import { query } from "../lib/db";

export const handler = async () => {
  return query(
    `SELECT id, name, email, created_at AS "createdAt"
     FROM users
     ORDER BY id`
  );
};
