import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { API_URL, api } from "../test/fakeHttp";
import { apiError, renderWithProviders } from "../test/render";
import AssignmentDetail from "./AssignmentDetail";
import DocumentDetails from "./DocumentDetails";

vi.mock("../services/http", () => import("../test/fakeHttp"));

beforeEach(() => api.reset());

const inModule = { url: "/student/5/modules/4", path: "/student/:id/modules/:moduleId" };

describe("DocumentDetails", () => {
  const chapters = [
    {
      id: 1,
      title: "Requirements",
      documents: [
        { id: 11, title: "Use cases", file: "/uploads/use-cases.pdf" },
        { id: 12, title: "User stories", file: "/uploads/stories.pdf" },
      ],
    },
    { id: 2, title: "Design", documents: [{ id: 21, title: "UML", file: "/uploads/uml.pdf" }] },
    { id: 3, title: "Testing", documents: [] },
  ];

  it("opens the first chapter and counts the finished documents", async () => {
    api.on("GET", "/modules/4/progress", { data: { documents: [11] } });
    renderWithProviders(<DocumentDetails chapters={chapters} />, inModule);

    expect(await screen.findByText("1 of 3 documents finished")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Requirements" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByRole("button", { name: "Design" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.getByRole("link", { name: "Document Use cases" })).toHaveAttribute(
      "href",
      `${API_URL}/uploads/use-cases.pdf`
    );
    expect(screen.getByRole("button", { name: "Finished" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("marks a document as finished at once and saves it", async () => {
    api.on("GET", "/modules/4/progress", { data: { documents: [] } });
    api.on("PUT", "/documents/12/progress", {});
    const { user } = renderWithProviders(<DocumentDetails chapters={chapters} />, inModule);
    await screen.findByText("0 of 3 documents finished");

    api.on("GET", "/modules/4/progress", { data: { documents: [12] } });
    await user.click(screen.getAllByRole("button", { name: "Mark as finished" })[1]);
    expect(screen.getByText("1 of 3 documents finished")).toBeInTheDocument();
    await waitFor(() => expect(api.calls).toContainEqual(["PUT", "/documents/12/progress", null]));
  });

  it("puts the box back when the server refuses", async () => {
    api.on("GET", "/modules/4/progress", { data: { documents: [11] } });
    api.on("DELETE", "/documents/11/progress", () => {
      throw apiError(500, "Database error");
    });
    const { user } = renderWithProviders(<DocumentDetails chapters={chapters} />, inModule);
    await user.click(await screen.findByRole("button", { name: "Finished" }));

    expect(
      await screen.findByText("Your progress could not be saved, please retry.")
    ).toBeVisible();
    expect(screen.getByText("1 of 3 documents finished")).toBeInTheDocument();
  });

  it("opens and closes the other chapters", async () => {
    api.on("GET", "/modules/4/progress", { data: { documents: [] } });
    const { user } = renderWithProviders(<DocumentDetails chapters={chapters} />, inModule);
    await user.click(screen.getByRole("button", { name: "Design" }));
    expect(screen.getByRole("link", { name: "Document UML" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Testing" }));
    expect(screen.getByRole("button", { name: "Testing" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    await user.click(screen.getByRole("button", { name: "Requirements" }));
    expect(screen.queryByRole("link", { name: "Document Use cases" })).not.toBeInTheDocument();
  });

  it("says when nothing is published yet", () => {
    api.on("GET", "/modules/4/progress", { data: { documents: [] } });
    renderWithProviders(<DocumentDetails chapters={[]} />, inModule);
    expect(screen.getByText("No chapter has been published in this module yet.")).toBeVisible();
  });
});

/** The card of an assignment, found by its title. */
const card = (name) => screen.getByRole("heading", { name }).closest("article");

describe("AssignmentDetail", () => {
  const assignments = [
    {
      id: 12,
      name: "Use cases",
      description: "Write the use cases\nof a library",
      timeEnd: "2999-03-01T10:00:00.000Z",
      uploadedLink: "/uploads/statement.pdf",
    },
    {
      id: 13,
      name: "Class diagram",
      description: "",
      timeEnd: "2999-04-01T10:00:00.000Z",
      uploadedLink: "/uploads/class.pdf",
    },
    {
      id: 14,
      name: "Old lab",
      description: "",
      timeEnd: "2001-01-01T10:00:00.000Z",
      uploadedLink: "/uploads/old.pdf",
    },
  ];
  const submissions = [
    {
      assignmentId: 13,
      submitLink: "/uploads/mine.pdf",
      grade: 15.5,
      maxGrade: 20,
      feedback: "Clear diagram.\nName the associations.",
    },
  ];

  it("shows what was handed in, its grade and the feedback", async () => {
    api.on("GET", "/submissions/mine", { data: submissions });
    renderWithProviders(<AssignmentDetail assignments={assignments} />, inModule);
    const done = card("Class diagram");
    await within(done).findByText("Handed in");
    expect(done).toHaveTextContent("Grade: 15.5 / 20");
    expect(done).toHaveTextContent("Feedback from your teacherClear diagram.");
    expect(within(done).getByRole("link", { name: "See my work" })).toHaveAttribute(
      "href",
      `${API_URL}/uploads/mine.pdf`
    );
    const todo = card("Use cases");
    expect(todo).toHaveTextContent("Not handed in");
    expect(todo).toHaveTextContent("Grade: none yet");
  });

  it("still shows an evaluation given before grades existed", async () => {
    api.on("GET", "/submissions/mine", {
      data: [{ assignmentId: 13, submitLink: "/uploads/mine.pdf", status: "good", grade: null }],
    });
    renderWithProviders(<AssignmentDetail assignments={assignments} />, inModule);
    const done = card("Class diagram");
    await within(done).findByText("Handed in");
    expect(done).toHaveTextContent("Grade: Good");
  });

  it("hands in a file before the deadline", async () => {
    api.on("GET", "/submissions/mine", { data: [] });
    api.on("POST", "/assignments/12/submissions", { message: "Submitted" });
    const { user } = renderWithProviders(<AssignmentDetail assignments={assignments} />, inModule);
    const useCases = card("Use cases");
    await user.click(within(useCases).getByRole("button", { name: "See details" }));

    const dialog = screen.getByRole("dialog", { name: "Use cases" });
    expect(dialog).toHaveTextContent("Due");
    expect(dialog).toHaveTextContent("Write the use cases of a library");
    expect(within(dialog).getByRole("link", { name: "Download the statement" })).toHaveAttribute(
      "href",
      `${API_URL}/uploads/statement.pdf`
    );
    await user.click(within(dialog).getByRole("button", { name: "Hand in" }));
    expect(within(dialog).getByText("Your work is required")).toBeVisible();

    const work = new File(["%PDF"], "work.pdf", { type: "application/pdf" });
    api.on("GET", "/submissions/mine", {
      data: [{ assignmentId: 12, submitLink: "/uploads/w.pdf" }],
    });
    await user.upload(within(dialog).getByLabelText("Your work"), work);
    await user.click(within(dialog).getByRole("button", { name: "Hand in" }));

    expect(await screen.findByText("Your work was handed in")).toBeVisible();
    expect(api.calls.find(([method]) => method === "POST")[2].get("file")).toBe(work);
    await within(useCases).findByText("Handed in");
  });

  it("only shows the statement once the deadline has passed", async () => {
    api.on("GET", "/submissions/mine", { data: [] });
    const { user } = renderWithProviders(<AssignmentDetail assignments={assignments} />, inModule);
    const oldLab = card("Old lab");
    await user.click(within(oldLab).getByRole("button", { name: "See details" }));
    const dialog = screen.getByRole("dialog", { name: "Old lab" });
    expect(dialog).toHaveTextContent("Closed on");
    expect(within(dialog).queryByRole("button", { name: "Hand in" })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says when the module has no assignment", () => {
    api.on("GET", "/submissions/mine", { data: [] });
    renderWithProviders(<AssignmentDetail assignments={[]} />, inModule);
    expect(screen.getByText("No assignment in this module yet")).toBeVisible();
  });
});
