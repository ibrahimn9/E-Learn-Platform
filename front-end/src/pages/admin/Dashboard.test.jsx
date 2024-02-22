import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { api } from "../../test/fakeHttp";
import { renderWithProviders } from "../../test/render";
import Dashboard from "./Dashboard";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));
// jsdom has no canvas: the charts are drawn as a plain element
vi.mock("react-chartjs-2", () => ({
  Bar: (props) => <div role={props.role} aria-label={props["aria-label"]} />,
  Line: (props) => <div role={props.role} aria-label={props["aria-label"]} />,
}));

beforeEach(() => api.reset());

const stats = {
  accounts: { students: 120, teachers: 8, admins: 2, pending: 13 },
  content: {
    classes: 3,
    cohorts: 9,
    modules: 14,
    chapters: 40,
    documents: 95,
    resources: 31,
    quizzes: 22,
    assignments: 18,
    videos: { ready: 12, processing: 1, failed: 0 },
  },
  classes: [
    { id: 1, name: "1CS", specialty: "Common core", students: 70, verified: 65 },
    { id: 2, name: "2CS", specialty: "ISI", students: 50, verified: 45 },
  ],
  activity: [
    { week: "2024-02-12", quizzes: 4, submissions: 2 },
    { week: "2024-02-19", quizzes: 9, submissions: 6 },
  ],
};

const figure = (label) => screen.getByText(label, { selector: "dt" }).nextElementSibling;

describe("admin Dashboard", () => {
  it("shows the figures counted by the server", async () => {
    api.on("GET", "/stats", { data: stats });
    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("Students", { selector: "dt" })).toBeInTheDocument();
    expect(figure("Students")).toHaveTextContent("120");
    expect(figure("Teachers")).toHaveTextContent("8");
    expect(figure("Modules")).toHaveTextContent("14");
    expect(screen.getByText("3 classes, 9 cohorts")).toBeInTheDocument();
    expect(figure("Accounts not activated")).toHaveTextContent("13");
    expect(figure("Videos")).toHaveTextContent("12");
    expect(screen.getByText("1 processing")).toBeInTheDocument();
    expect(screen.getByText("117 of 130 accounts")).toBeInTheDocument();
  });

  it("gives the numbers of each chart in a table", async () => {
    api.on("GET", "/stats", { data: stats });
    renderWithProviders(<Dashboard />);

    const byClass = await screen.findByRole("table", { name: "Student accounts by class" });
    expect(within(byClass).getByRole("row", { name: "2CS ISI 45 5" })).toBeInTheDocument();
    const activity = screen.getByRole("table", { name: "Activity of the last weeks" });
    expect(within(activity).getByRole("row", { name: "19 Feb 9 6" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Student accounts by class/ })).toBeInTheDocument();
  });

  it("offers to try again when the figures cannot be loaded", async () => {
    api.on("GET", "/stats", () => {
      throw Object.assign(new Error("Server error"), {
        response: { status: 500, data: { message: "Database unavailable" } },
      });
    });
    renderWithProviders(<Dashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
