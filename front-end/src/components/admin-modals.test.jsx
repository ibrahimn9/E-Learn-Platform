import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { api } from "../test/fakeHttp";
import { apiError, renderWithProviders } from "../test/render";
import * as data from "../test/data";
import admin from "../services/admin";
import AddAccountModal from "./AddAccountModal";
import AddClassModal from "./AddClassModal";
import AddCohortModal from "./AddCohortModal";
import AddModuleModal from "./AddModuleModal";

vi.mock("../services/http", () => import("../test/fakeHttp"));

const setup = (ui) => {
  const onClose = vi.fn();
  const onCreated = vi.fn();
  const view = renderWithProviders(ui({ onClose, onCreated }));
  return { ...view, onClose, onCreated, dialog: screen.getByRole("dialog") };
};

/** Opens the SelectField menu named `label` and picks `options`. */
const choose = async (user, dialog, label, options) => {
  await user.click(within(dialog).getByRole("button", { name: new RegExp(label) }));
  for (const option of options) await user.click(screen.getByRole("option", { name: option }));
  if (screen.queryByRole("listbox")) await user.keyboard("{Escape}");
};

beforeEach(() => api.reset());

describe("AddAccountModal", () => {
  const addStudent = (props) => (
    <AddAccountModal
      role="student"
      classes={data.classes}
      create={admin.insertOneStudent}
      {...props}
    />
  );

  it("checks a student's fields before sending", async () => {
    const { user, dialog } = setup(addStudent);
    await user.type(within(dialog).getByLabelText("Password (optional)"), "short");
    await user.click(within(dialog).getByRole("button", { name: "Add" }));

    expect(within(dialog).getByText("Full name is required")).toBeInTheDocument();
    expect(within(dialog).getByText("Email is required")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Password must be at least 10 characters long")
    ).toBeInTheDocument();
    // the menu keeps its placeholder; the message is under it
    expect(within(dialog).getByText("Choose the class", { selector: "p" })).toBeInTheDocument();
    expect(api.calls).toEqual([]);
  });

  it("creates a student without a password, so they are invited by email", async () => {
    api.on("POST", "/students", { message: "Student created, invitation sent" });
    const { user, dialog, onClose, onCreated } = setup(addStudent);
    await user.type(within(dialog).getByLabelText("Full name"), "Nour Bensaid");
    await user.type(within(dialog).getByLabelText("Email"), "n.bensaid@esi-sba.dz");
    await choose(user, dialog, "Class", ["2CS/ISI"]);
    await user.type(within(dialog).getByLabelText("Group number"), "3");
    await user.click(within(dialog).getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Student created, invitation sent")).toBeInTheDocument();
    expect(api.calls).toEqual([
      [
        "POST",
        "/students",
        { fullName: "Nour Bensaid", email: "n.bensaid@esi-sba.dz", classId: 1, groupNumber: 3 },
      ],
    ]);
    expect(onCreated).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("creates a teacher with a password and shows a taken email under its field", async () => {
    api.on("POST", "/teachers", () => {
      throw apiError(400, "Validation failed", [{ field: "email", message: "Email already used" }]);
    });
    const { user, dialog, onClose } = setup((props) => (
      <AddAccountModal role="teacher" create={admin.insertOneTeacher} {...props} />
    ));
    expect(screen.getByRole("dialog", { name: "Add a teacher" })).toBeVisible();
    expect(within(dialog).queryByText("Class")).not.toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Full name"), "Karim Ziani");
    await user.type(within(dialog).getByLabelText("Email"), "k.ziani@esi-sba.dz");
    await user.type(within(dialog).getByLabelText("Password (optional)"), "Welcome2024");
    await user.click(within(dialog).getByRole("button", { name: "Add" }));

    expect(await within(dialog).findByText("Email already used")).toBeInTheDocument();
    expect(api.calls[0][2]).toEqual({
      fullName: "Karim Ziani",
      email: "k.ziani@esi-sba.dz",
      password: "Welcome2024",
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("AddClassModal", () => {
  it("sends the year and the specialty", async () => {
    api.on("POST", "/classes", { message: "Specialty added successfully" });
    const { user, dialog, onCreated } = setup((props) => <AddClassModal {...props} />);
    await user.selectOptions(within(dialog).getByLabelText("Year"), "3CS");
    await user.type(within(dialog).getByLabelText("Specialty"), "SIW");
    await user.click(within(dialog).getByRole("button", { name: "Add class" }));

    expect(await screen.findByText("Specialty added successfully")).toBeInTheDocument();
    expect(api.calls[0]).toEqual(["POST", "/classes", { className: "3CS", specialty: "SIW" }]);
    expect(onCreated).toHaveBeenCalled();
  });

  it("checks the fields before sending", async () => {
    const { user, dialog } = setup((props) => <AddClassModal {...props} />);
    await user.click(within(dialog).getByRole("button", { name: "Add class" }));
    expect(within(dialog).getByText("Choose the year", { selector: "p" })).toBeInTheDocument();
    expect(within(dialog).getByText("Specialty is required")).toBeInTheDocument();
    expect(api.calls).toEqual([]);
  });
});

describe("AddCohortModal", () => {
  const addCohort = (props) => (
    <AddCohortModal classes={data.classes} teachers={data.teachers} {...props} />
  );

  it("sends the class by name and specialty, with the teachers", async () => {
    api.on("POST", "/cohorts", { message: "Cohort created" });
    const { user, dialog, onCreated } = setup(addCohort);
    await choose(user, dialog, "Class", ["3CS/SIW"]);
    await user.type(within(dialog).getByLabelText("Group number"), "4");
    await choose(user, dialog, "Teachers", ["Demo Teacher", "Invited Teacher"]);
    await user.click(within(dialog).getByRole("button", { name: "Add cohort" }));

    expect(await screen.findByText("Cohort created")).toBeInTheDocument();
    expect(api.calls[0]).toEqual([
      "POST",
      "/cohorts",
      { className: "3CS", specialty: "SIW", groupNumber: 4, teachers: [2, 4] },
    ]);
    expect(onCreated).toHaveBeenCalled();
  });

  it("shows the API's message about the class under the class menu", async () => {
    api.on("POST", "/cohorts", () => {
      throw apiError(400, "Validation failed", [
        { field: "className", message: "This class does not exist" },
      ]);
    });
    const { user, dialog } = setup(addCohort);
    await choose(user, dialog, "Class", ["2CS/ISI"]);
    await user.type(within(dialog).getByLabelText("Group number"), "4");
    await user.click(within(dialog).getByRole("button", { name: "Add cohort" }));
    expect(await within(dialog).findByText("This class does not exist")).toBeInTheDocument();
  });
});

describe("AddModuleModal", () => {
  const addModule = (props) => (
    <AddModuleModal classes={data.classes} teachers={data.teachers} {...props} />
  );

  it("asks for every field", async () => {
    const { user, dialog } = setup(addModule);
    await user.click(within(dialog).getByRole("button", { name: "Add module" }));
    for (const message of [
      "Module name is required",
      "Choose the semester",
      "Choose at least one class",
      "Choose the editor",
      "Choose at least one teacher",
    ]) {
      expect(within(dialog).getByText(message, { selector: "p" })).toBeInTheDocument();
    }
    expect(within(dialog).getByRole("button", { name: /Classes/ })).toHaveAccessibleDescription(
      "Choose at least one class"
    );
    expect(api.calls).toEqual([]);
  });

  it("creates a module for its classes, editor and teachers", async () => {
    api.on("POST", "/modules", { message: "Module created" });
    const { user, dialog, onClose } = setup(addModule);
    await user.type(within(dialog).getByLabelText("Name"), "Compilers");
    await user.type(within(dialog).getByLabelText("Description"), "Lexing, parsing, codegen");
    await user.selectOptions(within(dialog).getByLabelText("Semester"), "S2");
    await choose(user, dialog, "Classes", ["3CS/SIW"]);
    await choose(user, dialog, "Editor", ["Demo Teacher"]);
    await choose(user, dialog, "Teachers", ["Demo Teacher", "Invited Teacher"]);
    await user.click(within(dialog).getByRole("button", { name: "Add module" }));

    expect(await screen.findByText("Module created")).toBeInTheDocument();
    expect(api.calls[0][2]).toEqual({
      name: "Compilers",
      description: "Lexing, parsing, codegen",
      semester: "S2",
      classes: [2],
      editor: 2,
      teachers: [2, 4],
    });
    expect(onClose).toHaveBeenCalled();
  });
});
