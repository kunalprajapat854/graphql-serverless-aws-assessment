interface ServerStats {
  userCount: number;
  servedBy: string;
  serverTime: string;
}

interface GraphQLResponse {
  data?: {
    stats?: ServerStats;
  };
  errors?: Array<{
    message: string;
  }>;
}

export const handler = async (): Promise<ServerStats> => {
  const host = process.env.GRAPHQL_SERVER_HOST;

  if (!host) {
    throw new Error("GRAPHQL_SERVER_HOST is not configured");
  }

  const response = await fetch(`http://${host}/graphql`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      query: "{ stats { userCount servedBy serverTime } }",
    }),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`GraphQL server returned HTTP ${response.status}`);
  }

  const body = (await response.json()) as GraphQLResponse;

  if (body.errors?.length) {
    throw new Error(body.errors[0].message);
  }

  if (!body.data?.stats) {
    throw new Error("GraphQL server returned no stats");
  }

  return body.data.stats;
};
