import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { api } from "../../test/fakeHttp";
import { apiError, renderWithProviders } from "../../test/render";
import NotificationBell from "./NotificationBell";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));

beforeEach(() => api.reset());

const student = { id: 21, fullName: "Sam Student" };
const quiz = {
  id: 1,
  type: "quiz",
  title: "New quiz in Databases: Joins",
  body: "15 minutes, to take before Mon 26 Feb, 10:00 UTC.",
  link: "modules/4/quiz",
  readAt: null,
  createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
};
const grade = {
  id: 2,
  type: "grade",
  title: "Your work was graded: ER model",
  body: "Grade: 14 / 20.",
  link: "history",
  readAt: "2024-02-20T10:00:00.000Z",
  createdAt: "2024-02-20T09:00:00.000Z",
};

const render = () =>
  renderWithProviders(<NotificationBell user={student} role="student" />, { url: "/student/21" });

describe("NotificationBell", () => {
  it("shows how many are unread", async () => {
    api.on("GET", "/notifications?limit=20", { data: [quiz, grade], meta: { unread: 1 } });
    render();
    expect(await screen.findByRole("button", { name: "Notifications, 1 unread" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("opens the list; a notification marks itself read and leads to its page", async () => {
    let unread = 1;
    api.on("GET", "/notifications?limit=20", () => ({
      data: [{ ...quiz, readAt: unread ? null : "2024-02-22T10:00:00.000Z" }, grade],
      meta: { unread },
    }));
    api.on("PATCH", "/notifications/1/read", () => {
      unread = 0;
      return { meta: { unread: 0 } };
    });
    const { user } = render();
    await user.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));

    const panel = screen.getByRole("region", { name: "Notifications" });
    const links = within(panel).getAllByRole("link");
    expect(links[0]).toHaveTextContent("Unread: New quiz in Databases: Joins");
    expect(links[0]).toHaveTextContent("5 minutes ago");
    expect(links[1]).toHaveAttribute("href", "/student/21/history");
    expect(links[1]).not.toHaveTextContent("Unread");

    await user.click(links[0]);
    expect(screen.getByTestId("location")).toHaveTextContent("/student/21/modules/4/quiz");
    expect(screen.queryByRole("region", { name: "Notifications" })).not.toBeInTheDocument();
    expect(api.calls).toContainEqual(["PATCH", "/notifications/1/read", null]);
    expect(await screen.findByRole("button", { name: "Notifications" })).toBeInTheDocument();
  });

  it("marks everything read at once", async () => {
    let unread = 2;
    api.on("GET", "/notifications?limit=20", () => ({ data: [quiz], meta: { unread } }));
    api.on("POST", "/notifications/read-all", () => {
      unread = 0;
      return { meta: { unread: 0 } };
    });
    const { user } = render();
    await user.click(await screen.findByRole("button", { name: "Notifications, 2 unread" }));
    await user.click(screen.getByRole("button", { name: "Mark all as read" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument()
    );
    expect(screen.queryByRole("button", { name: "Mark all as read" })).not.toBeInTheDocument();
  });

  it("says when there is nothing, and closes with Escape", async () => {
    api.on("GET", "/notifications?limit=20", { data: [], meta: { unread: 0 } });
    const { user } = render();
    await user.click(await screen.findByRole("button", { name: "Notifications" }));
    expect(screen.getByText(/Nothing yet/)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Notifications" })).not.toBeInTheDocument();
  });

  it("offers to try again when the list cannot be loaded", async () => {
    api.on("GET", "/notifications?limit=20", () => {
      throw apiError(500, "Database unavailable");
    });
    const { user } = render();
    await user.click(await screen.findByRole("button", { name: "Notifications" }));
    expect(await screen.findByText("The notifications could not be loaded.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
