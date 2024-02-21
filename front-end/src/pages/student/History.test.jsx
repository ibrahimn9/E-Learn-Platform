import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { api } from "../../test/fakeHttp";
import { renderWithProviders } from "../../test/render";
import History from "./History";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));
vi.mock("../../hooks/useCurrentUser", () => ({
  default: () => ({ user: { id: 5, fullName: "Sam Student" }, role: "student" }),
}));

beforeEach(() => api.reset());

const items = [
  {
    type: "assignment",
    id: 9,
    name: "ER model",
    moduleId: 4,
    moduleName: "Databases",
    date: "2024-03-05T09:00:00.000Z",
    grade: 15,
    maxGrade: 20,
    feedback: "Name the relations.",
  },
  {
    type: "assignment",
    id: 10,
    name: "Normal forms",
    moduleId: 4,
    moduleName: "Databases",
    date: "2024-03-02T09:00:00.000Z",
    grade: null,
    maxGrade: 20,
  },
  {
    type: "quiz",
    id: 7,
    name: "SQL basics",
    moduleId: 4,
    moduleName: "Databases",
    date: "2024-02-01T10:00:00.000Z",
    score: 6,
    total: 10,
  },
];

describe("History", () => {
  it("sums up the marks and lists the work by month", async () => {
    api.on("GET", "/students/5/history", { data: items });
    renderWithProviders(<History />);

    expect(await screen.findByText("60% of the points on average")).toBeInTheDocument();
    expect(screen.getByText("1 graded, 75% of the maximum on average")).toBeInTheDocument();

    const months = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(months).toHaveLength(2);

    const work = screen.getByRole("heading", { name: "Assignment: ER model" }).closest("li");
    expect(work).toHaveTextContent("15 / 20");
    expect(work).toHaveTextContent("Name the relations.");
    expect(within(work).getByRole("link", { name: "Databases" })).toHaveAttribute(
      "href",
      "/student/5/modules/4/assignments"
    );
    const pending = screen.getByRole("heading", { name: "Assignment: Normal forms" }).closest("li");
    expect(pending).toHaveTextContent("Not graded yet");
    const quiz = screen.getByRole("heading", { name: "Quiz: SQL basics" }).closest("li");
    expect(quiz).toHaveTextContent("6 / 10");
  });

  it("explains what will appear when there is nothing yet", async () => {
    api.on("GET", "/students/5/history", { data: [] });
    renderWithProviders(<History />);
    expect(await screen.findByText("Nothing here yet")).toBeInTheDocument();
  });
});
