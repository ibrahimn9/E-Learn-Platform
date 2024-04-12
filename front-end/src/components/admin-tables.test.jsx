import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { api } from "../test/fakeHttp";
import { apiError, renderWithProviders } from "../test/render";
import * as data from "../test/data";
import CohortTable from "./CohortTable";
import ModuleTable from "./ModuleTable";
import StudentTable from "./StudentTable";
import TeacherTable from "./TeacherTable";

vi.mock("../services/http", () => import("../test/fakeHttp"));

const names = (table) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);

/** Opens a filter menu of the bar and picks options in it. */
const filter = async (user, menu, options) => {
  await user.click(screen.getByRole("button", { name: menu }));
  for (const option of options) await user.click(screen.getByRole("option", { name: option }));
  await user.keyboard("{Escape}");
};

beforeEach(() => {
  api.reset();
  api
    .on("GET", "/classes", { data: data.classes })
    .on("GET", "/cohorts", { data: data.cohorts })
    .on("GET", "/users?role=student", { data: data.students })
    .on("GET", "/users?role=teacher", { data: data.teachers })
    .on("GET", "/users?role=editor", { data: data.editors })
    .on("GET", "/modules", { data: data.modules });
});

describe("StudentTable", () => {
  it("lists the students with their status, class and group", async () => {
    renderWithProviders(<StudentTable />);
    const row = await screen.findByRole("row", { name: /Amine Kaci/ });
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
    ).toEqual(["Amine Kaci", "amine.kaci@esi-sba.dz", "Inactive", "2CS", "2", ""]);
  });

  it("filters by name, status, class and group", async () => {
    const { user } = renderWithProviders(<StudentTable />);
    const table = await screen.findByRole("table");
    await screen.findByText("Lina Haddad");

    await user.type(screen.getByRole("searchbox", { name: "Search student name" }), "sara");
    expect(names(table)).toEqual(["Sara Mansouri"]);
    await user.clear(screen.getByRole("searchbox", { name: "Search student name" }));

    await filter(user, "Status", ["Inactive"]);
    expect(names(table)).toEqual(["Amine Kaci"]);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));

    await filter(user, "Class", ["3CS/SIW"]);
    expect(names(table)).toEqual(["Sara Mansouri"]);
    // the group menu now offers the groups of 3CS only
    await user.click(screen.getByRole("button", { name: "Group" }));
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "3CS/SIW - G1",
    ]);
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Reset filters" }));

    await filter(user, "Group", ["2CS/ISI - G1"]);
    expect(names(table)).toEqual(["Lina Haddad"]);
  });

  it("says when no student matches", async () => {
    const { user } = renderWithProviders(<StudentTable />);
    await screen.findByText("Lina Haddad");
    await user.type(screen.getByRole("searchbox", { name: "Search student name" }), "zzz");
    expect(screen.getByText("No student matches the current filters.")).toBeInTheDocument();
  });

  it("deletes a student once confirmed, and reloads the list", async () => {
    api.on("DELETE", "/students/6", { message: "Student removed successfully" });
    const { user } = renderWithProviders(<StudentTable />);
    await user.click(await screen.findByRole("button", { name: "Delete Amine Kaci" }));
    const dialog = screen.getByRole("dialog", { name: "Delete Amine Kaci?" });

    api.on("GET", "/users?role=student", { data: data.students.filter((s) => s.id !== 6) });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Student removed successfully")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Amine Kaci")).not.toBeInTheDocument());
  });

  it("keeps the student when the delete is cancelled or refused", async () => {
    api.on("DELETE", "/students/5", () => {
      throw apiError(409, "This student has submissions");
    });
    const { user } = renderWithProviders(<StudentTable />);
    await user.click(await screen.findByRole("button", { name: "Delete Lina Haddad" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(api.calls.some(([method]) => method === "DELETE")).toBe(false);

    await user.click(screen.getByRole("button", { name: "Delete Lina Haddad" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("This student has submissions")).toBeInTheDocument();
    expect(screen.getByText("Lina Haddad")).toBeInTheDocument();
  });

  it("edits a student in a dialog", async () => {
    api.on("PATCH", "/students/5", { message: "Student updated successfully" });
    const { user } = renderWithProviders(<StudentTable />);
    await user.click(await screen.findByRole("button", { name: "Edit Lina Haddad" }));
    const dialog = screen.getByRole("dialog", { name: "Edit student" });
    expect(within(dialog).getByLabelText("Full name")).toHaveValue("Lina Haddad");

    await user.clear(within(dialog).getByLabelText("Full name"));
    await user.type(within(dialog).getByLabelText("Full name"), "Lina Haddad-Kaci");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    const [, , body] = api.calls.find(([method]) => method === "PATCH");
    expect(body).toMatchObject({ fullName: "Lina Haddad-Kaci", email: "lina.haddad@esi-sba.dz" });
  });

  it("pages a long list seven at a time", async () => {
    const many = Array.from({ length: 9 }, (_, index) => ({
      ...data.students[0],
      id: 100 + index,
      fullName: `Student ${index + 1}`,
    }));
    api.on("GET", "/users?role=student", { data: many });
    const { user } = renderWithProviders(<StudentTable />);
    const table = await screen.findByRole("table");
    await screen.findByText("Student 1");
    expect(names(table)).toHaveLength(7);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(names(table)).toEqual(["Student 8", "Student 9"]);
  });

  it("shows a failed load across the table", async () => {
    api.on("GET", "/users?role=student", () => {
      throw apiError(500, "The database is down");
    });
    renderWithProviders(<StudentTable />);
    expect(await screen.findByRole("alert")).toHaveTextContent("The database is down");
  });
});

describe("TeacherTable", () => {
  it("lists the teachers with their modules and filters them", async () => {
    const { user } = renderWithProviders(<TeacherTable />);
    const table = await screen.findByRole("table");
    const row = await screen.findByRole("row", { name: /Demo Teacher/ });
    expect(row).toHaveTextContent("Software Engineering");
    expect(row).toHaveTextContent("Editor");
    expect(screen.getByRole("row", { name: /Invited Teacher/ })).toHaveTextContent("Inactive");

    await filter(user, "Type", ["Not an editor"]);
    expect(names(table)).toEqual(["Invited Teacher"]);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await filter(user, "Module", ["Software Engineering"]);
    expect(names(table)).toEqual(["Demo Teacher"]);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await filter(user, "Status", ["Active"]);
    expect(names(table)).toEqual(["Demo Teacher"]);
  });

  it("deletes a teacher once confirmed", async () => {
    api.on("DELETE", "/teachers/4", { message: "Teacher removed successfully" });
    const { user } = renderWithProviders(<TeacherTable />);
    await user.click(await screen.findByRole("button", { name: "Delete Invited Teacher" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("Teacher removed successfully")).toBeInTheDocument();
  });
});

describe("CohortTable", () => {
  it("lists the cohorts with their teachers and filters them", async () => {
    const { user } = renderWithProviders(<CohortTable allTeachers={data.teachers} />);
    const table = await screen.findByRole("table");
    await waitFor(() => expect(names(table)).toHaveLength(3));
    expect(screen.getAllByRole("row")[3]).toHaveTextContent("Demo Teacher, Invited Teacher");

    await user.type(screen.getByRole("searchbox", { name: "Search group number" }), "2");
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    await user.clear(screen.getByRole("searchbox", { name: "Search group number" }));

    await filter(user, "Class", ["3CS"]);
    expect(names(table)).toEqual(["3CS"]);
  });

  it("changes a cohort's group number", async () => {
    api.on("PUT", "/cohorts/2", { message: "Cohort updated" });
    const { user } = renderWithProviders(<CohortTable allTeachers={data.teachers} />);
    await user.click(await screen.findByRole("button", { name: "Edit 2CS group 2" }));
    const dialog = screen.getByRole("dialog", { name: "Edit 2CS group 2" });
    await user.clear(within(dialog).getByLabelText("Group number"));
    await user.type(within(dialog).getByLabelText("Group number"), "5");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(api.calls.find(([method]) => method === "PUT")[2]).toMatchObject({ groupNumber: 5 });
  });

  it("shows the API's refusal under the group number", async () => {
    api.on("PUT", "/cohorts/2", () => {
      throw apiError(400, "Validation failed", [
        { field: "groupNumber", message: "2CS already has a group 1" },
      ]);
    });
    const { user } = renderWithProviders(<CohortTable allTeachers={data.teachers} />);
    await user.click(await screen.findByRole("button", { name: "Edit 2CS group 2" }));
    const dialog = screen.getByRole("dialog");
    await user.clear(within(dialog).getByLabelText("Group number"));
    await user.type(within(dialog).getByLabelText("Group number"), "1");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(await within(dialog).findByText("2CS already has a group 1")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Group number")).toHaveFocus();
  });

  it("deletes a cohort once confirmed", async () => {
    api.on("DELETE", "/cohorts/3", { message: "Cohort deleted" });
    const { user } = renderWithProviders(<CohortTable allTeachers={data.teachers} />);
    await user.click(await screen.findByRole("button", { name: "Delete 3CS group 1" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("Cohort deleted")).toBeInTheDocument();
  });
});

describe("ModuleTable", () => {
  const renderModules = () =>
    renderWithProviders(<ModuleTable allTeachers={data.teachers} classes={data.classes} />);

  it("lists the modules with their classes, editor and teachers", async () => {
    renderModules();
    const row = await screen.findByRole("row", { name: /Networks/ });
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
    ).toEqual(["Networks", "3CS/SIW", "Invited Teacher", "Invited Teacher", ""]);
  });

  it("filters by name, class, editor and teacher", async () => {
    const { user } = renderModules();
    const table = await screen.findByRole("table");
    await screen.findByText("Networks");
    await user.type(screen.getByRole("searchbox", { name: "Search module" }), "soft");
    expect(names(table)).toEqual(["Software Engineering"]);
    await user.clear(screen.getByRole("searchbox", { name: "Search module" }));

    await filter(user, "Class", ["3CS/SIW"]);
    expect(names(table)).toEqual(["Networks"]);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await filter(user, "Editor", ["Demo Teacher"]);
    expect(names(table)).toEqual(["Software Engineering"]);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await filter(user, "Teacher", ["Invited Teacher"]);
    expect(names(table)).toEqual(["Networks"]);
  });

  it("edits a module's name and semester", async () => {
    api.on("PUT", "/modules/2", { message: "Module updated" });
    const { user } = renderModules();
    await user.click(await screen.findByRole("button", { name: "Edit Networks" }));
    const dialog = screen.getByRole("dialog", { name: "Edit module" });
    await user.clear(within(dialog).getByLabelText("Name"));
    await user.type(within(dialog).getByLabelText("Name"), "Computer Networks");
    await user.selectOptions(within(dialog).getByLabelText("Semester"), "S1");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(api.calls.find(([method]) => method === "PUT")[2]).toMatchObject({
      name: "Computer Networks",
      semester: "S1",
    });
  });

  it("deletes a module once confirmed", async () => {
    api.on("DELETE", "/modules/1", { message: "Module deleted" });
    const { user } = renderModules();
    await user.click(await screen.findByRole("button", { name: "Delete Software Engineering" }));
    expect(screen.getByRole("dialog", { name: "Delete Software Engineering?" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("Module deleted")).toBeInTheDocument();
  });
});
