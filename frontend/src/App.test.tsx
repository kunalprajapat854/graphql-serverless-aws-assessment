import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

const { graphqlMock, subscribeMock } = vi.hoisted(() => ({
  graphqlMock: vi.fn(),
  subscribeMock: vi.fn(),
}));

vi.mock("aws-amplify/api", () => ({
  generateClient: () => ({
    graphql: graphqlMock,
  }),
}));

describe("GraphQL User Manager", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    subscribeMock.mockReturnValue({
      unsubscribe: vi.fn(),
    });

    graphqlMock.mockImplementation(({ query }: { query: string }) => {
      if (query.includes("GetUsers")) {
        return Promise.resolve({
          data: {
            getUsers: [
              {
                id: "1",
                name: "Kunal",
                email: "kunal@example.com",
                createdAt: "2026-12-03T10:00:00Z",
              },
            ],
          },
        });
      }

      if (query.includes("OnUserCreated")) {
        return {
          subscribe: subscribeMock,
        };
      }

      if (query.includes("CreateUser")) {
        return Promise.resolve({
          data: {
            createUser: {
              id: "2",
              name: "Rahul",
              email: "rahul@example.com",
              createdAt: "2026-12-03T11:00:00Z",
            },
          },
        });
      }

      if (query.includes("GetServerStats")) {
        return Promise.resolve({
          data: {
            getServerStats: {
              userCount: 10,
              servedBy: "ecs-task-123",
              serverTime: "2026-12-03 12:00:00",
            },
          },
        });
      }

      return Promise.resolve({ data: {} });
    });
  });

  it("loads and displays users", async () => {
    render(<App />);

    expect(await screen.findByText("Kunal")).toBeInTheDocument();
    expect(screen.getByText("kunal@example.com")).toBeInTheDocument();
  });

  it("creates a new user", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Kunal");

    await user.type(screen.getByLabelText("Full name"), "Rahul");
    await user.type(screen.getByLabelText("Email address"), "rahul@example.com");
    await user.click(screen.getByRole("button", { name: "Create user" }));

    expect(await screen.findByText("User created successfully.")).toBeInTheDocument();
    expect(screen.getByText("Rahul")).toBeInTheDocument();

    expect(graphqlMock).toHaveBeenCalledWith(
      expect.objectContaining({
        query: expect.stringContaining("CreateUser"),
        variables: {
          input: {
            name: "Rahul",
            email: "rahul@example.com",
          },
        },
      }),
    );
  });

  it("loads private ECS server statistics", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Check server" }));

    expect(await screen.findByText("ecs-task-123")).toBeInTheDocument();
    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
  });

  it("subscribes to new user events", async () => {
    render(<App />);

    await waitFor(() => {
      expect(subscribeMock).toHaveBeenCalledOnce();
    });

    const observer = subscribeMock.mock.calls[0][0];

    observer.next({
      data: {
        onUserCreated: {
          id: "3",
          name: "Amit",
          email: "amit@example.com",
          createdAt: "2026-12-03T12:00:00Z",
        },
      },
    });

    expect(await screen.findByText("Amit")).toBeInTheDocument();
  });
});
