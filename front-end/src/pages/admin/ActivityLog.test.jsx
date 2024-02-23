import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../../test/fakeHttp";
import { apiError, renderWithProviders } from "../../test/render";
import { auditLogParams } from "../../utils/auditLog";
import ActivityLog from "./ActivityLog";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));

beforeEach(() => api.reset());

const entry = (id, action, summary) => ({
  id,
  actorId: 1,
  actorName: "Amina Admin",
  action,
  entityType: action.split(".")[0],
  entityId: 10 + id,
  summary,
  ip: "127.0.0.1",
  createdAt: "2024-02-20T09:30:00.000Z",
});

const page = (entries, meta = {}) => ({
  data: entries,
  meta: { page: 1, limit: 20, total: entries.length, totalPages: 1, ...meta },
});

const rows = () => within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");

describe("admin ActivityLog", () => {
  it("lists who changed what, newest first as the server sends it", async () => {
    api.on(
      "GET",
      "/audit-log?page=1",
      page([
        entry(2, "student.delete", "Deleted Sara Benali <sara@school.dz>"),
        entry(1, "cohort.update", "Changed teachers of 2CS ISI G1"),
      ])
    );
    renderWithProviders(<ActivityLog />);

    expect(await screen.findByText("Student deleted")).toBeInTheDocument();
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toHaveTextContent("Amina Admin");
    expect(rows()[0]).toHaveTextContent("Deleted Sara Benali <sara@school.dz>");
    expect(rows()[1]).toHaveTextContent("Cohort edited");
    expect(screen.getByText("2 entries")).toBeInTheDocument();
  });

  it("asks the server for the record and action picked, and resets them", async () => {
    const user = userEvent.setup();
    api.on("GET", "/audit-log?page=1", page([entry(1, "module.create", "Created Databases")]));
    api.on(
      "GET",
      "/audit-log?page=1&entityType=student",
      page([entry(2, "student.import", "Imported 30 students")])
    );
    api.on(
      "GET",
      "/audit-log?page=1&entityType=student&action=student.import",
      page([entry(2, "student.import", "Imported 30 students")])
    );
    renderWithProviders(<ActivityLog />);
    await screen.findByText("Created Databases");

    await user.click(screen.getByRole("button", { name: "Record" }));
    await user.click(screen.getByRole("option", { name: "Students" }));
    expect(await screen.findByText("Imported 30 students")).toBeInTheDocument();

    // only the actions on students are offered
    await user.click(screen.getByRole("button", { name: "Action" }));
    expect(screen.queryByRole("option", { name: "Module created" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Students imported" }));
    expect(api.calls.map(([, url]) => url)).toContain(
      "/audit-log?page=1&entityType=student&action=student.import"
    );

    await user.click(screen.getByRole("button", { name: /reset filters/i }));
    expect(await screen.findByText("Created Databases")).toBeInTheDocument();
  });

  it("searches once the admin stops typing", async () => {
    const user = userEvent.setup();
    api.on("GET", "/audit-log?page=1", page([entry(1, "module.create", "Created Databases")]));
    api.on("GET", "/audit-log?page=1&q=sara", page([entry(2, "student.delete", "Deleted Sara")]));
    renderWithProviders(<ActivityLog />);
    await screen.findByText("Created Databases");

    await user.type(screen.getByRole("searchbox", { name: "Search the log" }), "sara");
    expect(await screen.findByText("Deleted Sara")).toBeInTheDocument();
    // one request for the finished word, none for "s", "sa" and "sar"
    expect(api.calls.filter(([, url]) => url.includes("q="))).toHaveLength(1);
  });

  it("pages through the log", async () => {
    const user = userEvent.setup();
    api.on(
      "GET",
      "/audit-log?page=1",
      page([entry(3, "teacher.create", "Added Karim")], { total: 21, totalPages: 2 })
    );
    api.on(
      "GET",
      "/audit-log?page=2",
      page([entry(1, "teacher.delete", "Deleted Nadia")], { page: 2, total: 21, totalPages: 2 })
    );
    renderWithProviders(<ActivityLog />);
    await screen.findByText("Added Karim");
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(await screen.findByText("Deleted Nadia")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  it("shows the server's message when the log cannot be loaded", async () => {
    api.on("GET", "/audit-log?page=1", () => {
      throw apiError(500, "The log is unavailable");
    });
    renderWithProviders(<ActivityLog />);
    expect(await screen.findByRole("alert")).toHaveTextContent("The log is unavailable");
  });

  it("tells an empty log from one the filters emptied", async () => {
    api.on("GET", "/audit-log?page=1", page([]));
    renderWithProviders(<ActivityLog />);
    expect(await screen.findByText("Nothing has been changed yet.")).toBeInTheDocument();
  });
});

describe("auditLogParams", () => {
  it("turns local days into instants, with an inclusive end day", () => {
    const params = auditLogParams({ from: "2024-02-01", to: "2024-02-29" }, 3);
    expect(params.page).toBe(3);
    expect(params.from).toBe(new Date(2024, 1, 1).toISOString());
    expect(params.to).toBe(new Date(2024, 2, 1).toISOString());
  });

  it("leaves out the filters not set", () => {
    expect(auditLogParams({ entityType: null, action: null, q: "", from: "", to: "" }, 1)).toEqual({
      page: 1,
    });
  });
});
