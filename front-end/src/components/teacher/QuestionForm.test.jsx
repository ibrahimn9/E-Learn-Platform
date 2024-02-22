import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { apiError, renderWithProviders } from "../../test/render";
import questionService from "../../services/question";
import QuestionForm from "./QuestionForm";

vi.mock("../../services/question", () => ({ default: { create: vi.fn() } }));
vi.mock("../../utils/notify", () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }));

const setup = () => {
  const onAdded = vi.fn();
  const view = renderWithProviders(<QuestionForm quizId={7} onAdded={onAdded} />);
  return { ...view, onAdded };
};

const fillQuestion = async (user) => {
  await user.type(screen.getByLabelText("Question"), "How much is 2 + 2?");
  await user.type(screen.getByLabelText("Option 1"), "4");
  await user.type(screen.getByLabelText("Option 2"), "5");
};

describe("QuestionForm", () => {
  beforeEach(() => {
    vi.mocked(questionService.create).mockResolvedValue({ data: { message: "Question added" } });
  });

  it("wants a correct option before sending", async () => {
    const { user } = setup();
    await fillQuestion(user);
    await user.click(screen.getByRole("button", { name: "Add question" }));

    expect(await screen.findByText("Mark at least one option as correct")).toBeInTheDocument();
    expect(questionService.create).not.toHaveBeenCalled();
  });

  it("keeps an option's error on that option after another is removed", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Add option" }));
    await user.type(screen.getByLabelText("Option 1"), "first");
    await user.type(screen.getByLabelText("Option 3"), "third");
    await user.click(screen.getByRole("button", { name: "Remove option 1" }));
    await user.click(screen.getByRole("button", { name: "Add question" }));

    // what was option 2 (empty) is now option 1; "third" is option 2
    expect(screen.getByLabelText("Option 1")).toHaveAccessibleDescription("Text is required");
    expect(screen.getByLabelText("Option 2")).toHaveValue("third");
    expect(screen.getByLabelText("Option 2")).not.toHaveAttribute("aria-invalid");
  });

  it("sends the question with its points and options, then starts a blank one", async () => {
    const { user, onAdded } = setup();
    await fillQuestion(user);
    const points = screen.getByLabelText("Points");
    await user.clear(points);
    await user.type(points, "2.5");
    await user.click(screen.getAllByRole("checkbox", { name: "Correct" })[0]);
    await user.click(screen.getByRole("button", { name: "Add question" }));

    expect(questionService.create).toHaveBeenCalledWith({
      quizId: 7,
      questionText: "How much is 2 + 2?",
      type: "multiple",
      note: 2.5,
      options: [
        { text: "4", isCorrect: true },
        { text: "5", isCorrect: false },
      ],
    });
    expect(onAdded).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Question")).toHaveValue("");
  });

  it("shows a refusal of the API that names no field", async () => {
    vi.mocked(questionService.create).mockRejectedValue(
      apiError(400, "A question has at most 10 options")
    );
    const { user, onAdded } = setup();
    await fillQuestion(user);
    await user.click(screen.getAllByRole("checkbox", { name: "Correct" })[0]);
    await user.click(screen.getByRole("button", { name: "Add question" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A question has at most 10 options");
    expect(onAdded).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Question")).toHaveValue("How much is 2 + 2?");
  });

  it("one right answer: picking an option unmarks the other", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("radio", { name: "One right answer" }));
    await fillQuestion(user);
    const [first, second] = screen.getAllByRole("radio", { name: "Correct" });
    await user.click(first);
    await user.click(second);
    expect(first).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Add question" }));

    expect(questionService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "single",
        options: [
          { text: "4", isCorrect: false },
          { text: "5", isCorrect: true },
        ],
      })
    );
  });

  it("true or false: no options to write, only the right answer", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("radio", { name: "True or false" }));
    expect(screen.queryByLabelText("Option 1")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Question"), "SQL is a language");
    await user.click(screen.getByRole("button", { name: "Add question" }));
    expect(await screen.findByText("Choose True or False")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "True" }));
    await user.click(screen.getByRole("button", { name: "Add question" }));
    expect(questionService.create).toHaveBeenCalledWith({
      quizId: 7,
      questionText: "SQL is a language",
      type: "true_false",
      note: 1,
      options: [
        { text: "True", isCorrect: true },
        { text: "False", isCorrect: false },
      ],
    });
  });

  it("short answer: the accepted answers, all correct", async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText("Option 1"), "Paris");
    await user.click(screen.getByRole("radio", { name: "Short answer" }));
    // what was typed stays as the first accepted answer
    expect(screen.getByLabelText("Accepted answer 1")).toHaveValue("Paris");
    expect(screen.queryByRole("checkbox", { name: "Correct" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add an accepted answer" }));
    await user.type(screen.getByLabelText("Accepted answer 2"), "Paris, France");
    await user.type(screen.getByLabelText("Question"), "The capital of France");
    await user.click(screen.getByRole("button", { name: "Add question" }));

    expect(questionService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "short_answer",
        options: [
          { text: "Paris", isCorrect: true },
          { text: "Paris, France", isCorrect: true },
        ],
      })
    );
  });
});
