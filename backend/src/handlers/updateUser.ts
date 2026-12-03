import { AppSyncResolverEvent } from "aws-lambda";
import { query } from "../lib/db";
import { validateName } from "../lib/validate";

type Args = {
  input: {
    id: string;
    name?: string;
    email?: string;
  };
};

export const handler = async (
  event: AppSyncResolverEvent<Args>
) => {
  const { id, name, email } = event.arguments.input;

  if (!id) throw new Error("User ID is required");

  if (name === undefined && email === undefined) {
    throw new Error("Provide a name or email to update");
  }

  const normalizedName =
    name === undefined ? null : validateName(name);

  const normalizedEmail =
    email === undefined ? null : email.trim().toLowerCase();

  if (
    normalizedEmail !== null &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new Error("Invalid email address");
  }

  const rows = await query(
    `UPDATE users
     SET name = COALESCE($2, name),
         email = COALESCE($3, email)
     WHERE id = $1
     RETURNING id, name, email, created_at AS "createdAt"`,
    [id, normalizedName, normalizedEmail]
  );

  return rows[0] ?? null;
};
