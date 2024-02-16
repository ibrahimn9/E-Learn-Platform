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
    expect(screen.getByLabelText("Option 1")).toHaveAccessibleDescription("Option is required");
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
});
