import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../../test/fakeHttp";
import { apiError, renderWithProviders } from "../../test/render";
import AddAssignmentModal from "./AddAssignmentModal";
import AddChapterModal from "./AddChapterModal";
import AddDocumentModal from "./AddDocumentModal";
import AddMoocModal from "./AddMoocModal";
import AddQuizModal from "./AddQuizModal";
import AddResourceModal from "./AddResourceModal";
import EvaluateModal from "./EvaluateModal";
import QuizQuestionsModal from "./QuizQuestionsModal";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));

const setup = (ui) => {
  const onClose = vi.fn();
  const onDone = vi.fn();
  const view = renderWithProviders(ui({ onClose, onDone }));
  return { ...view, onClose, onDone, dialog: screen.getByRole("dialog") };
};

/** A datetime-local value is set at once: typed character by character it is never valid. */
const setDate = (input, value) => {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
};

const pdf = () => new File(["%PDF-1.4"], "notes.pdf", { type: "application/pdf" });

/** The fields of the FormData the last request sent. */
const sentForm = () => Object.fromEntries(api.calls.at(-1)[2].entries());

beforeEach(() => api.reset());

describe("AddChapterModal", () => {
  it("adds a chapter to the module", async () => {
    api.on("POST", "/modules/4/chapters", { message: "Chapter added" });
    const { user, dialog, onDone, onClose } = setup(({ onClose, onDone }) => (
      <AddChapterModal moduleId={4} onClose={onClose} onCreated={onDone} />
    ));
    await user.click(within(dialog).getByRole("button", { name: "Add chapter" }));
    expect(within(dialog).getByText("Title is required")).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText("Title"), "UML");
    await user.type(within(dialog).getByLabelText("Description"), "Class and sequence diagrams");
    await user.click(within(dialog).getByRole("button", { name: "Add chapter" }));

    expect(await screen.findByText("Chapter added")).toBeInTheDocument();
    expect(api.calls).toEqual([
      ["POST", "/modules/4/chapters", { title: "UML", description: "Class and sequence diagrams" }],
    ]);
    expect(onDone).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});

describe("AddDocumentModal", () => {
  const addDocument = ({ onClose, onDone }) => (
    <AddDocumentModal chapter={{ id: 9, title: "UML" }} onClose={onClose} onCreated={onDone} />
  );

  it("refuses a file of another type", async () => {
    const { user, dialog } = setup(addDocument);
    await user.type(within(dialog).getByLabelText("Title"), "Slides");
    await user.selectOptions(within(dialog).getByLabelText("Type"), "COUR");
    // the input's accept list hides such files in the picker, not when dropped
    const dropping = userEvent.setup({ applyAccept: false });
    await dropping.upload(within(dialog).getByLabelText("File"), new File(["MZ"], "setup.exe"));
    await user.click(within(dialog).getByRole("button", { name: "Add document" }));
    expect(within(dialog).getByText("File: this type of file is not accepted")).toBeInTheDocument();
    expect(api.calls).toEqual([]);
  });

  it("uploads the document into the chapter", async () => {
    api.on("POST", "/chapters/9/documents", { message: "Document added" });
    const { user, dialog } = setup(addDocument);
    expect(screen.getByRole("dialog", { name: 'Add a document to "UML"' })).toBeVisible();
    await user.type(within(dialog).getByLabelText("Title"), "Slides");
    await user.type(within(dialog).getByLabelText("Description"), "Week 3");
    await user.selectOptions(within(dialog).getByLabelText("Type"), "TD");
    const file = pdf();
    await user.upload(within(dialog).getByLabelText("File"), file);
    await user.click(within(dialog).getByRole("button", { name: "Add document" }));

    expect(await screen.findByText("Document added")).toBeInTheDocument();
    expect(sentForm()).toEqual({ title: "Slides", description: "Week 3", type: "TD", file });
  });
});

describe("AddQuizModal", () => {
  const addQuiz = ({ onClose, onDone }) => (
    <AddQuizModal moduleId={4} onClose={onClose} onCreated={onDone} />
  );

  it("wants a deadline in the future", async () => {
    const { user, dialog } = setup(addQuiz);
    await user.type(within(dialog).getByLabelText("Name"), "Midterm");
    await user.type(within(dialog).getByLabelText("Duration (minutes)"), "30");
    setDate(within(dialog).getByLabelText("Deadline"), "2001-01-01T08:00");
    await user.click(within(dialog).getByRole("button", { name: "Add quiz" }));
    expect(await within(dialog).findByText("Deadline must be in the future")).toBeInTheDocument();
    expect(api.calls).toEqual([]);
  });

  it("creates the quiz with its deadline as an instant and its settings", async () => {
    api.on("POST", "/quizzes", { message: "Quiz created" });
    const { user, dialog, onDone } = setup(addQuiz);
    await user.type(within(dialog).getByLabelText("Name"), "Midterm");
    await user.type(within(dialog).getByLabelText("Duration (minutes)"), "30");
    setDate(within(dialog).getByLabelText("Deadline"), "2999-06-01T10:00");
    expect(within(dialog).getByRole("checkbox", { name: /review their answers/ })).toBeChecked();
    await user.click(within(dialog).getByRole("checkbox", { name: /Shuffle the questions/ }));
    await user.click(within(dialog).getByRole("button", { name: "Add quiz" }));

    expect(await screen.findByText("Quiz created")).toBeInTheDocument();
    expect(api.calls[0][2]).toEqual({
      quizName: "Midterm",
      duration: 30,
      moduleId: 4,
      endTime: new Date("2999-06-01T10:00").toISOString(),
      shuffleQuestions: true,
      shuffleOptions: false,
      reviewAfterDeadline: true,
    });
    expect(onDone).toHaveBeenCalled();
  });
});

describe("AddAssignmentModal", () => {
  it("publishes the statement with its deadline", async () => {
    api.on("POST", "/assignments", { message: "Assignment created" });
    const { user, dialog } = setup(({ onClose, onDone }) => (
      <AddAssignmentModal moduleId={4} onClose={onClose} onCreated={onDone} />
    ));
    await user.type(within(dialog).getByLabelText("Name"), "Use cases");
    await user.type(within(dialog).getByLabelText("Description"), "Library system");
    setDate(within(dialog).getByLabelText("Deadline"), "2999-06-01T10:00");
    const file = pdf();
    await user.upload(within(dialog).getByLabelText("Statement"), file);
    await user.click(within(dialog).getByRole("button", { name: "Create assignment" }));

    expect(await screen.findByText("Assignment created")).toBeInTheDocument();
    expect(sentForm()).toEqual({
      moduleId: "4",
      timeEnd: new Date("2999-06-01T10:00").toISOString(),
      maxGrade: "20",
      name: "Use cases",
      description: "Library system",
      file,
    });
  });
});

describe("AddResourceModal", () => {
  it("only takes http links, then saves the resource", async () => {
    api.on("POST", "/resources", { message: "Resource added" });
    const { user, dialog } = setup(({ onClose, onDone }) => (
      <AddResourceModal moduleId={4} onClose={onClose} onCreated={onDone} />
    ));
    await user.type(within(dialog).getByLabelText("Description"), "UML course");
    await user.type(within(dialog).getByLabelText("Link"), "javascript:alert(1)");
    await user.selectOptions(within(dialog).getByLabelText("Type"), "ytPl");
    await user.click(within(dialog).getByRole("button", { name: "Add resource" }));
    expect(
      within(dialog).getByText("The link must start with http:// or https://")
    ).toBeInTheDocument();

    await user.clear(within(dialog).getByLabelText("Link"));
    await user.type(within(dialog).getByLabelText("Link"), "https://youtube.com/playlist?list=x");
    await user.click(within(dialog).getByRole("button", { name: "Add resource" }));
    expect(await screen.findByText("Resource added")).toBeInTheDocument();
    expect(api.calls[0][2]).toEqual({
      description: "UML course",
      link: "https://youtube.com/playlist?list=x",
      type: "ytPl",
      moduleId: 4,
    });
  });
});

describe("AddMoocModal", () => {
  it("names the fields as the API does and maps its errors back", async () => {
    api.on("POST", "/moocs", () => {
      throw apiError(400, "Validation failed", [
        { field: "videoTitle", message: "A video with this title exists" },
      ]);
    });
    const { user, dialog } = setup(({ onClose, onDone }) => (
      <AddMoocModal moduleId={4} onClose={onClose} onCreated={onDone} />
    ));
    await user.type(within(dialog).getByLabelText("Title"), "Intro");
    await user.type(within(dialog).getByLabelText("Description"), "First lecture");
    const video = new File(["0000"], "intro.mp4", { type: "video/mp4" });
    await user.upload(within(dialog).getByLabelText("Video"), video);
    await user.click(within(dialog).getByRole("button", { name: "Upload video" }));

    expect(await within(dialog).findByText("A video with this title exists")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Title")).toHaveFocus();
    expect(sentForm()).toEqual({
      mooc: video,
      videoTitle: "Intro",
      videoDescription: "First lecture",
      moduleId: "4",
    });
  });
});

describe("EvaluateModal", () => {
  const evaluate = (submission) =>
    function Evaluate({ onClose, onDone }) {
      return (
        <EvaluateModal
          assignmentId={12}
          submission={submission}
          onClose={onClose}
          onSaved={onDone}
        />
      );
    };

  it("starts from the current grade and saves the new one with feedback", async () => {
    api.on("POST", "/assignments/12/evaluations", { message: "Evaluation updated successfully" });
    const { user, dialog, onDone } = setup(
      evaluate({ studentId: 5, fullName: "Lina Haddad", grade: 12, maxGrade: 20, feedback: "" })
    );
    expect(screen.getByRole("dialog", { name: "Grade Lina Haddad" })).toBeVisible();
    const grade = within(dialog).getByLabelText("Grade (out of 20)");
    expect(grade).toHaveValue(12);
    await user.clear(grade);
    await user.type(grade, "14.5");
    await user.type(within(dialog).getByLabelText("Feedback"), "Good use cases.");
    await user.click(within(dialog).getByRole("button", { name: "Save grade" }));

    expect(await screen.findByText("Evaluation updated successfully")).toBeInTheDocument();
    expect(api.calls[0][2]).toEqual({ studentId: 5, grade: 14.5, feedback: "Good use cases." });
    expect(onDone).toHaveBeenCalled();
  });

  it("asks for a grade within the assignment's maximum", async () => {
    const { user, dialog } = setup(
      evaluate({ studentId: 6, fullName: "Amine Kaci", status: "accepted", maxGrade: 10 })
    );
    expect(dialog).toHaveTextContent("Evaluated before grades existed: accepted.");
    const grade = within(dialog).getByLabelText("Grade (out of 10)");
    await user.click(within(dialog).getByRole("button", { name: "Save grade" }));
    expect(grade).toHaveAccessibleDescription("Give a grade");

    await user.type(grade, "12");
    await user.click(within(dialog).getByRole("button", { name: "Save grade" }));
    expect(grade).toHaveAccessibleDescription("The grade must be at most 10");

    await user.clear(grade);
    await user.type(grade, "7.125");
    await user.click(within(dialog).getByRole("button", { name: "Save grade" }));
    expect(grade).toHaveAccessibleDescription("The grade has at most two decimals");
    expect(api.calls).toHaveLength(0);
  });
});

describe("QuizQuestionsModal", () => {
  const questions = {
    questions: [
      {
        id: 31,
        questionText: "Which diagram shows actors?",
        type: "single",
        note: 1,
        options: [
          { id: 1, optionText: "Use case", isCorrect: 1 },
          { id: 2, optionText: "Sequence", isCorrect: 0 },
        ],
      },
      {
        id: 32,
        questionText: "Name two UML relations",
        note: 2.5,
        options: [
          { id: 3, optionText: "Association", isCorrect: true },
          { id: 4, optionText: "Merge", isCorrect: false },
        ],
      },
      {
        id: 33,
        questionText: "The language of class diagrams",
        type: "short_answer",
        note: 1,
        options: [
          { id: 5, optionText: "UML", isCorrect: 1 },
          { id: 6, optionText: "Unified Modeling Language", isCorrect: 1 },
        ],
      },
    ],
  };
  const quiz = {
    id: 7,
    moduleId: 4,
    quizName: "Midterm",
    shuffleQuestions: 1,
    reviewAfterDeadline: 1,
  };

  it("lists the questions with their points and right answers", async () => {
    api.on("GET", "/quizzes/7/questions", { data: questions });
    setup(({ onClose }) => <QuizQuestionsModal quiz={quiz} canEdit={false} onClose={onClose} />);
    expect(await screen.findByText(/Which diagram shows actors\?/)).toHaveTextContent(
      "(One right answer, 1 point)"
    );
    expect(screen.getByText(/Name two UML relations/)).toHaveTextContent(
      "(Several right answers, 2.5 points)"
    );
    expect(screen.getByText(/Accepted answers:/).closest("p")).toHaveTextContent(
      "UML · Unified Modeling Language"
    );
    expect(
      screen.getByText("Settings: questions shuffled, review after the deadline.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add question" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Delete question/ })).not.toBeInTheDocument();
  });

  it("lets the editor delete a question", async () => {
    api.on("GET", "/quizzes/7/questions", { data: questions });
    api.on("DELETE", "/questions/32", { message: "Question deleted" });
    const { user } = setup(({ onClose }) => (
      <QuizQuestionsModal quiz={quiz} canEdit onClose={onClose} />
    ));
    await user.click(await screen.findByRole("button", { name: "Delete question 2" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("Question deleted")).toBeInTheDocument();
    expect(api.calls).toContainEqual(["DELETE", "/questions/32", undefined]);
  });

  it("opens the question form for the editor", async () => {
    api.on("GET", "/quizzes/7/questions", { data: { questions: [] } });
    const { user } = setup(({ onClose }) => (
      <QuizQuestionsModal quiz={quiz} canEdit onClose={onClose} />
    ));
    await user.click(screen.getByRole("button", { name: "Add question" }));
    expect(screen.getByRole("heading", { name: "New question" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Hide the form" })).toBeVisible();
  });

  it("copies questions from the bank, leaving out this quiz's own", async () => {
    api.on("GET", "/quizzes/7/questions", { data: { questions: [] } });
    api.on("GET", "/modules/4/questions", {
      data: [
        {
          id: 91,
          quizId: 2,
          quizName: "Week 1",
          questionText: "What is a use case?",
          type: "single",
          note: 1,
          options: [],
        },
        {
          id: 92,
          quizId: 7,
          quizName: "Midterm",
          questionText: "Already here",
          type: "multiple",
          note: 1,
          options: [],
        },
        {
          id: 93,
          quizId: 2,
          quizName: "Week 1",
          questionText: "Name an actor",
          type: "short_answer",
          note: 2,
          options: [],
        },
      ],
    });
    api.on("POST", "/quizzes/7/questions/import", {
      message: "2 questions added",
      data: { count: 2 },
    });
    const { user } = setup(({ onClose }) => (
      <QuizQuestionsModal quiz={quiz} canEdit onClose={onClose} />
    ));
    await user.click(screen.getByRole("button", { name: "From the question bank" }));
    const bank = screen.getByRole("region", { name: "Question bank" });
    expect(await within(bank).findByText("What is a use case?")).toBeInTheDocument();
    expect(within(bank).queryByText("Already here")).not.toBeInTheDocument();
    expect(within(bank).getByText(/Short answer · 2 points · from Week 1/)).toBeInTheDocument();

    expect(within(bank).getByRole("button", { name: "Add questions" })).toBeDisabled();
    await user.click(within(bank).getByRole("checkbox", { name: /What is a use case/ }));
    await user.click(within(bank).getByRole("checkbox", { name: /Name an actor/ }));
    await user.click(within(bank).getByRole("button", { name: "Add 2 questions" }));

    expect(await screen.findByText("2 questions added")).toBeInTheDocument();
    expect(api.calls).toContainEqual([
      "POST",
      "/quizzes/7/questions/import",
      { questionIds: [91, 93] },
    ]);
  });
});
