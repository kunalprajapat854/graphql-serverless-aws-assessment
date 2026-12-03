import express from "express";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { typeDefs, resolvers } from "./schema.js";

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 4000);

  const server = new ApolloServer({
    typeDefs,
    resolvers,
  });

  await server.start();

  // ECS Application Load Balancer health check
  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "healthy",
      service: "graphql-server",
    });
  });

  // Apollo GraphQL endpoint
  app.use(
    "/graphql",
    express.json(),
    expressMiddleware(server)
  );

  app.listen(port, "0.0.0.0", () => {
    console.log(`Apollo GraphQL server running on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start GraphQL server:", error);
  process.exit(1);
});
