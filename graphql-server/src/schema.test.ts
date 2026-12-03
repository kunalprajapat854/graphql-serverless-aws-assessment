import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./db.js", () => ({
  getPool: vi.fn(),
}));

import { getPool } from "./db.js";
import { resolvers } from "./schema.js";

describe("GraphQL stats resolver", () => {
  const queryMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    queryMock.mockResolvedValue({
      rows: [
        {
          userCount: 5,
          serverTime: "2026-12-03 12:00:00",
        },
      ],
    });

    vi.mocked(getPool).mockReturnValue({
      query: queryMock,
    } as unknown as ReturnType<typeof getPool>);
  });

  it("returns database statistics and server hostname", async () => {
    const result = await resolvers.Query.stats();

    expect(result.userCount).toBe(5);
    expect(result.serverTime).toBe("2026-12-03 12:00:00");
    expect(typeof result.servedBy).toBe("string");
    expect(result.servedBy.length).toBeGreaterThan(0);
  });

  it("executes the user count query", async () => {
    await resolvers.Query.stats();

    expect(queryMock).toHaveBeenCalledOnce();
    expect(queryMock.mock.calls[0][0]).toContain("COUNT(*)");
    expect(queryMock.mock.calls[0][0]).toContain("FROM users");
  });
});
