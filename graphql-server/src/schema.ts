import os from "node:os";
import { getPool } from "./db.js";

export const typeDefs = `#graphql
  type ServerStats {
    userCount: Int!
    servedBy: String!
    serverTime: String!
  }

  type Query {
    stats: ServerStats!
  }
`;

export const resolvers = {
  Query: {
    stats: async () => {
      const db = await getPool();

      const result = await db.query(`
        SELECT
          COUNT(*)::int AS "userCount",
          NOW()::text AS "serverTime"
        FROM users
      `);

      return {
        userCount: result.rows[0].userCount,
        servedBy: os.hostname(),
        serverTime: result.rows[0].serverTime,
      };
    },
  },
};
