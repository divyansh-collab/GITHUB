import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../authContext";
import ProjectRoutes from "../Routes";
import { apiClient } from "../api/client";

vi.mock("../api/client", async () => {
  const actual = await vi.importActual("../api/client");
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

function renderAt(initialEntries = ["/"]) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <ProjectRoutes />
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("GitForge Frontend", () => {
  it("redirects unauthenticated users to Sign in and toggles password visibility", async () => {
    const user = userEvent.setup();
    renderAt(["/"]);

    expect(await screen.findByRole("heading", { name: /sign in to gitforge/i })).toBeInTheDocument();
    const pwdInput = screen.getByLabelText(/^password$/i);
    expect(pwdInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(pwdInput).toHaveAttribute("type", "text");
  });

  it("shows server error banner on failed login instead of browser alert", async () => {
    const user = userEvent.setup();
    apiClient.post.mockRejectedValueOnce({
      response: { data: { error: "Invalid email or password." } },
    });

    renderAt(["/auth"]);
    await user.type(screen.getByLabelText(/email address/i), "alice@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
  });

  it("renders Dashboard cleanly when the user has zero repositories", async () => {
    localStorage.setItem("token", "valid-token");
    localStorage.setItem("userId", "u1");
    apiClient.get.mockImplementation((url) => {
      if (url === "/me") {
        return Promise.resolve({ data: { _id: "u1", username: "alice", starRepos: [] } });
      }
      if (url === "/repo/user/u1") {
        return Promise.resolve({ data: { repositories: [] } });
      }
      if (url === "/repo/all") {
        return Promise.resolve({ data: [] });
      }
      if (url === "/activity/feed") {
        return Promise.resolve({ data: { activities: [] } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt(["/"]);
    expect(await screen.findByText(/you have not created a repository yet/i)).toBeInTheDocument();
    expect(screen.getByText(/explore repositories/i)).toBeInTheDocument();
  });

  it("creates an issue on RepoDetail and toggles its status", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", "valid-token");
    localStorage.setItem("userId", "u1");

    const sampleRepo = {
      _id: "r1",
      name: "demo-api",
      description: "Sample repo",
      readme: "# Hello",
      visibility: true,
      starsCount: 2,
      owner: { _id: "u1", username: "alice" },
      content: [],
      issues: [],
    };

    apiClient.get.mockImplementation((url) => {
      if (url === "/me") return Promise.resolve({ data: { _id: "u1", username: "alice", starRepos: [] } });
      if (url === "/repo/r1") return Promise.resolve({ data: sampleRepo });
      if (url === "/issue/all/r1") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: {} });
    });

    apiClient.post.mockResolvedValueOnce({
      data: {
        _id: "i1",
        title: "Fix login redirect",
        description: "Redirect to previous route",
        status: "open",
        author: { _id: "u1", username: "alice" },
        createdAt: new Date().toISOString(),
      },
    });

    apiClient.put.mockResolvedValueOnce({
      data: {
        issue: {
          _id: "i1",
          title: "Fix login redirect",
          description: "Redirect to previous route",
          status: "closed",
          author: { _id: "u1", username: "alice" },
          createdAt: new Date().toISOString(),
        },
      },
    });

    renderAt(["/repo/r1"]);
    expect(await screen.findByRole("heading", { name: "demo-api" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /issues/i }));
    await user.type(screen.getByLabelText(/title/i), "Fix login redirect");
    await user.type(screen.getByLabelText(/description/i), "Redirect to previous route");
    await user.click(screen.getByRole("button", { name: /submit new issue/i }));

    expect(await screen.findByText("Fix login redirect")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^close$/i }));
    await waitFor(() => {
      expect(screen.getByText("closed")).toBeInTheDocument();
    });
  });

  it("renders Profile with real 0-contribution heatmap empty state", async () => {
    localStorage.setItem("token", "valid-token");
    localStorage.setItem("userId", "u1");

    apiClient.get.mockImplementation((url) => {
      if (url === "/me" || url === "/userProfile/u1") {
        return Promise.resolve({
          data: {
            _id: "u1",
            username: "alice",
            bio: "Full-stack dev",
            followers: ["u2"],
            followedUsers: [],
            starRepos: [],
          },
        });
      }
      if (url === "/repo/user/u1") return Promise.resolve({ data: { repositories: [] } });
      if (url === "/users/u1/starred") return Promise.resolve({ data: { repositories: [] } });
      if (url === "/userProfile/u1/contributions") {
        return Promise.resolve({
          data: {
            startDate: "2025-12-26",
            endDate: "2026-12-25",
            total: 0,
            days: [{ date: "2026-12-25", count: 0 }],
            recentActivity: [],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt(["/profile"]);
    expect(await screen.findByRole("heading", { name: "alice" })).toBeInTheDocument();
    expect(await screen.findByText(/0 contributions in the last 365 days/i)).toBeInTheDocument();
    expect(screen.getByText(/full-stack dev/i)).toBeInTheDocument();
  });

  it("renders 404 page for unknown routes", async () => {
    renderAt(["/nonexistent-route"]);
    expect(await screen.findByRole("heading", { name: "404" })).toBeInTheDocument();
  });
});
