import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { api } from "../../test/fakeHttp";
import { renderWithProviders } from "../../test/render";
import Home from "./Home";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));
vi.mock("../../hooks/useCurrentUser", () => ({
  default: () => ({ user: { id: 3, fullName: "Tess Teacher" }, role: "teacher" }),
}));

beforeEach(() => api.reset());

const dashboard = {
  modules: [
    {
      id: 4,
      name: "Databases",
      students: 30,
      assignments: 2,
      quizzes: 3,
      submissionRate: 75,
      quizAverage: 62,
    },
    {
      id: 5,
      name: "Networks",
      students: 0,
      assignments: 0,
      quizzes: 0,
      submissionRate: null,
      quizAverage: null,
    },
  ],
  toGrade: [{ id: 9, name: "ER model", moduleId: 4, moduleName: "Databases", waiting: 4 }],
  upcoming: [
    {
      type: "quiz",
      id: 7,
      name: "Joins",
      moduleId: 4,
      moduleName: "Databases",
      timeEnd: "2024-02-26T10:00:00.000Z",
    },
  ],
};

const render = () => renderWithProviders(<Home />, { url: "/teacher/3", path: "/teacher/:id" });

describe("teacher Home", () => {
  it("shows the rates of each module", async () => {
    api.on("GET", "/teachers/3/dashboard", { data: dashboard });
    render();

    const databases = (await screen.findByRole("heading", { name: "Databases" })).closest("li");
    expect(within(databases).getByRole("progressbar", { name: "Work handed in" })).toHaveAttribute(
      "aria-valuenow",
      "75"
    );
    expect(databases).toHaveTextContent("Quiz average62%");
    expect(within(databases).getByRole("link", { name: "Gradebook of Databases" })).toHaveAttribute(
      "href",
      "/teacher/3/gradebook/4"
    );
    const networks = screen.getByRole("heading", { name: "Networks" }).closest("li");
    expect(networks).toHaveTextContent("Work handed in: no data yet");
    expect(networks).toHaveTextContent("Quiz averageNo data yet");
  });

  it("links to the work to grade and the deadlines coming up", async () => {
    api.on("GET", "/teachers/3/dashboard", { data: dashboard });
    render();

    expect(await screen.findByText("Work to grade", { selector: "dt" })).toBeInTheDocument();
    expect(
      screen.getByText("Work to grade", { selector: "dt" }).nextElementSibling
    ).toHaveTextContent("4");
    expect(screen.getByRole("link", { name: /ER model.*4 to grade/ })).toHaveAttribute(
      "href",
      "/teacher/3/assignment-management/9"
    );
    expect(screen.getByRole("link", { name: /Joins.*Quiz · Databases/ })).toHaveAttribute(
      "href",
      "/teacher/3/quiz-management/7"
    );
  });

  it("says when there is nothing to do", async () => {
    api.on("GET", "/teachers/3/dashboard", { data: { modules: [], toGrade: [], upcoming: [] } });
    render();

    expect(await screen.findByText("Nothing to grade.")).toBeInTheDocument();
    expect(screen.getByText("No deadline in the next two weeks.")).toBeInTheDocument();
    expect(screen.getByText("All caught up")).toBeInTheDocument();
    // the shortcuts are still there
    expect(screen.getByRole("link", { name: /Add a quiz/ })).toBeInTheDocument();
  });
});
