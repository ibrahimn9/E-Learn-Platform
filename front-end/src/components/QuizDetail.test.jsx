import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { apiError, renderWithProviders } from "../test/render";
import question from "../services/question";
import result from "../services/result";
import { notifySuccess } from "../utils/notify";
import QuizDetail from "./QuizDetail";

vi.mock("../services/question", () => ({ default: { getQuestionsByQuizStudent: vi.fn() } }));
vi.mock("../services/result", () => ({
  default: { getUserResults: vi.fn(), submitResult: vi.fn(), getReview: vi.fn() },
}));
vi.mock("../utils/notify", () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }));

const quizzes = [
  { id: 1, quizName: "Arrays", duration: 10, timeEnd: null },
  { id: 2, quizName: "Pointers", duration: null, timeEnd: null, startedAt: "2024-02-10" },
];

const attempt = (secondsLeft) => ({
  data: {
    data: {
      scoreTotal: 3,
      secondsLeft,
      questions: [
        {
          id: 11,
          questionText: "Index of the first item?",
          options: ["0", "1"],
          optionsIds: [21, 22],
        },
        {
          id: 12,
          questionText: "Arrays are...",
          options: ["fixed", "contiguous"],
          optionsIds: [23, 24],
        },
      ],
    },
  },
});

const renderQuizzes = (results = []) => {
  vi.mocked(result.getUserResults).mockResolvedValue({ data: { data: results } });
  return renderWithProviders(<QuizDetail quiz={quizzes} />, {
    url: "/student/5/modules/4/quiz",
    path: "/student/:id/modules/:moduleId/:tab",
  });
};

describe("QuizDetail", () => {
  beforeEach(() => {
    vi.mocked(question.getQuestionsByQuizStudent).mockResolvedValue(attempt(600));
    vi.mocked(result.submitResult).mockResolvedValue({ data: { message: "Your score: 2/3" } });
  });

  it("shows the score of a finished quiz instead of its Start button", async () => {
    renderQuizzes([{ quizId: 1, score: 2 }]);
    expect(await screen.findByText("Score: 2")).toBeInTheDocument();
    expect(result.getUserResults).toHaveBeenCalledWith("4");
    // the other quiz was started earlier and can be resumed
    expect(screen.getAllByRole("button", { name: /start|resume/i })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();
  });

  it("sends the picked options of each question", async () => {
    const { user } = renderQuizzes();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    const dialog = await screen.findByRole("dialog", { name: "Arrays" });
    expect(within(dialog).getByText("Time left: 10:00")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("checkbox", { name: "0" }));
    await user.click(within(dialog).getByRole("checkbox", { name: "fixed" }));
    await user.click(within(dialog).getByRole("checkbox", { name: "contiguous" }));
    // a second click takes an answer back
    await user.click(within(dialog).getByRole("checkbox", { name: "fixed" }));
    expect(within(dialog).getByRole("checkbox", { name: "fixed" })).not.toBeChecked();
    await user.click(within(dialog).getByRole("button", { name: "Send Answers" }));

    expect(result.submitResult).toHaveBeenCalledWith({
      quizId: 1,
      responses: [
        { questionId: "11", userOptions: [21] },
        { questionId: "12", userOptions: [24] },
      ],
    });
    expect(notifySuccess).toHaveBeenCalledWith("Your score: 2/3");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the answers on screen when sending fails", async () => {
    vi.mocked(result.submitResult).mockRejectedValue(apiError(409, "The quiz is closed"));
    const { user } = renderQuizzes();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("checkbox", { name: "1" }));
    await user.click(within(dialog).getByRole("button", { name: "Send Answers" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("The quiz is closed");
    expect(within(dialog).getByRole("checkbox", { name: "1" })).toBeChecked();
  });

  it("closes on Escape while the attempt keeps running", async () => {
    const { user } = renderQuizzes();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(result.submitResult).not.toHaveBeenCalled();
  });

  describe("when the time runs out", () => {
    beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
    afterEach(() => vi.useRealTimers());

    it("sends what was answered, once", async () => {
      vi.mocked(question.getQuestionsByQuizStudent).mockResolvedValue(attempt(3));
      renderQuizzes();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(await screen.findByRole("button", { name: "Start" }));
      const dialog = await screen.findByRole("dialog");
      await user.click(within(dialog).getByRole("checkbox", { name: "0" }));

      await act(() => vi.advanceTimersByTimeAsync(5000));

      expect(result.submitResult).toHaveBeenCalledTimes(1);
      expect(result.submitResult).toHaveBeenCalledWith({
        quizId: 1,
        responses: [{ questionId: "11", userOptions: [21] }],
      });
    });
  });

  it("answers each type of question its own way", async () => {
    vi.mocked(question.getQuestionsByQuizStudent).mockResolvedValue({
      data: {
        data: {
          scoreTotal: 3,
          secondsLeft: 600,
          questions: [
            {
              id: 11,
              type: "single",
              questionText: "First index?",
              options: ["0", "1"],
              optionsIds: [21, 22],
            },
            {
              id: 12,
              type: "true_false",
              questionText: "Arrays grow",
              options: ["True", "False"],
              optionsIds: [23, 24],
            },
            {
              id: 13,
              type: "short_answer",
              questionText: "Name the operator",
              options: [],
              optionsIds: [],
            },
          ],
        },
      },
    });
    const { user } = renderQuizzes();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    const dialog = await screen.findByRole("dialog", { name: "Arrays" });

    await user.click(within(dialog).getByRole("radio", { name: "0" }));
    await user.click(within(dialog).getByRole("radio", { name: "1" }));
    expect(within(dialog).getByRole("radio", { name: "0" })).not.toBeChecked();
    await user.click(within(dialog).getByRole("radio", { name: "False" }));
    await user.type(within(dialog).getByRole("textbox", { name: "Your answer" }), " sizeof ");
    await user.click(within(dialog).getByRole("button", { name: "Send Answers" }));

    expect(result.submitResult).toHaveBeenCalledWith({
      quizId: 1,
      responses: [
        { questionId: "11", userOptions: [22] },
        { questionId: "12", userOptions: [24] },
        { questionId: "13", answer: "sizeof" },
      ],
    });
  });

  it("offers the review once it is open", async () => {
    vi.mocked(result.getReview).mockResolvedValue({
      data: {
        data: {
          quiz: { id: 1, name: "Arrays" },
          submitted: true,
          score: 2,
          total: 3,
          questions: [],
        },
      },
    });
    vi.mocked(result.getUserResults).mockResolvedValue({
      data: { data: [{ quizId: 1, score: 2 }] },
    });
    const { user } = renderWithProviders(
      <QuizDetail quiz={[{ ...quizzes[0], reviewAvailable: 1 }]} />,
      { url: "/student/5/modules/4/quiz", path: "/student/:id/modules/:moduleId/:tab" }
    );
    await user.click(await screen.findByRole("button", { name: "Review the answers of Arrays" }));
    const dialog = await screen.findByRole("dialog", { name: "Arrays: your answers" });
    expect(await within(dialog).findByText("Score: 2 of 3")).toBeInTheDocument();
    expect(result.getReview).toHaveBeenCalledWith(1, undefined);
  });
});
