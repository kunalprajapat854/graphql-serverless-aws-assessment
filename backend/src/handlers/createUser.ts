import { AppSyncResolverEvent } from "aws-lambda";
import { query } from "../lib/db";
import { validateName } from "../lib/validate";

type Args = {
  input: {
    name: string;
    email: string;
  };
};

export const handler = async (
  event: AppSyncResolverEvent<Args>
) => {
  const { name, email } = event.arguments.input;

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Invalid email address");
  }

  const rows = await query(
    `INSERT INTO users (name, email)
     VALUES ($1, $2)
     RETURNING id, name, email, created_at AS "createdAt"`,
    [validateName(name), normalizedEmail]
  );

  return rows[0];
};
