import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { API_URL, api } from "../../test/fakeHttp";
import { renderWithProviders } from "../../test/render";
import Gradebook from "./Gradebook";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));
vi.mock("../../hooks/useCurrentUser", () => ({
  default: () => ({ user: { id: 3, fullName: "Tess Teacher" }, role: "teacher" }),
}));

beforeEach(() => api.reset());

const route = { path: "/teacher/:id/gradebook/:moduleId?" };

const book = {
  module: { id: 4, name: "Databases" },
  quizzes: [{ id: 7, name: "SQL basics", total: 10 }],
  assignments: [{ id: 9, name: "ER model", maxGrade: 20 }],
  students: [
    {
      id: 21,
      fullName: "Sam Student",
      email: "sam@test.local",
      groupNumber: 1,
      quizzes: { 7: 8 },
      assignments: { 9: null },
      average: 16,
    },
  ],
};

describe("Gradebook", () => {
  it("opens the first module and shows each student's marks", async () => {
    api.on("GET", "/teachers/3/modules", {
      data: [
        { id: 4, name: "Databases" },
        { id: 5, name: "Networks" },
      ],
    });
    api.on("GET", "/modules/4/gradebook", { data: book });
    renderWithProviders(<Gradebook />, { url: "/teacher/3/gradebook", ...route });

    const table = await screen.findByRole("table", { name: "Gradebook of Databases" });
    expect(screen.getByTestId("location")).toHaveTextContent("/teacher/3/gradebook/4");
    expect(within(table).getByRole("columnheader", { name: /SQL basics/ })).toHaveTextContent(
      "Quiz, /10"
    );
    const row = within(table).getByRole("row", { name: /Sam Student/ });
    const cells = within(row).getAllByRole("cell");
    expect(cells.map((c) => c.textContent)).toEqual(["1", "8", "–", "16"]);
    expect(within(cells[2]).getByLabelText("No mark")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download CSV" })).toHaveAttribute(
      "href",
      `${API_URL}/api/v1/modules/4/gradebook?format=csv`
    );
  });

  it("switches module from the menu", async () => {
    api.on("GET", "/teachers/3/modules", {
      data: [
        { id: 4, name: "Databases" },
        { id: 5, name: "Networks" },
      ],
    });
    api.on("GET", "/modules/4/gradebook", { data: book });
    api.on("GET", "/modules/5/gradebook", {
      data: { ...book, module: { id: 5, name: "Networks" }, students: [] },
    });
    const { user } = renderWithProviders(<Gradebook />, {
      url: "/teacher/3/gradebook/4",
      ...route,
    });
    await user.selectOptions(await screen.findByLabelText("Module"), "5");
    expect(screen.getByTestId("location")).toHaveTextContent("/teacher/3/gradebook/5");
    expect(await screen.findByText("No cohort takes this module yet.")).toBeInTheDocument();
  });
});
