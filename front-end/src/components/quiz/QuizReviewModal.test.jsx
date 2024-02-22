import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { api } from "../../test/fakeHttp";
import { apiError, renderWithProviders } from "../../test/render";
import QuizResults from "../../pages/teacher/QuizResults";
import QuizReviewModal from "./QuizReviewModal";

vi.mock("../../services/http", () => import("../../test/fakeHttp"));

beforeEach(() => api.reset());

const review = {
  quiz: { id: 7, name: "Geography", timeEnd: "2024-02-20T10:00:00.000Z" },
  submitted: true,
  score: 2,
  total: 4,
  questions: [
    {
      id: 1,
      type: "single",
      questionText: "The capital of Italy",
      note: 2,
      options: [
        { id: 11, optionText: "Rome", isCorrect: true, chosen: true },
        { id: 12, optionText: "Milan", isCorrect: false, chosen: false },
      ],
      answered: true,
      isCorrect: true,
      points: 2,
    },
    {
      id: 2,
      type: "short_answer",
      questionText: "The capital of France",
      note: 1,
      options: [],
      acceptedAnswers: ["Paris"],
      answer: "Lyon",
      answered: true,
      isCorrect: false,
      points: 0,
    },
    {
      id: 3,
      type: "true_false",
      questionText: "Madrid is in Spain",
      note: 1,
      options: [
        { id: 31, optionText: "True", isCorrect: true, chosen: false },
        { id: 32, optionText: "False", isCorrect: false, chosen: false },
      ],
      answered: false,
      isCorrect: false,
      points: 0,
    },
  ],
};

describe("QuizReviewModal", () => {
  it("shows each answer next to the right one", async () => {
    api.on("GET", "/quizzes/7/review", { data: review });
    renderWithProviders(<QuizReviewModal quizId={7} quizName="Geography" onClose={() => {}} />);

    const dialog = await screen.findByRole("dialog", { name: "Geography: your answers" });
    expect(await within(dialog).findByText("Score: 2 of 4")).toBeInTheDocument();
    const [italy, france, spain] = within(dialog)
      .getAllByRole("listitem")
      .filter((li) => li.querySelector("h3"));
    expect(italy).toHaveTextContent("Right, 2 points of 2");
    expect(within(italy).getByText("Rome").closest("li")).toHaveTextContent(
      "your answer · right answer"
    );
    expect(france).toHaveTextContent("Wrong, 0 points of 1");
    expect(france).toHaveTextContent("Your answerLyon");
    expect(france).toHaveTextContent("AcceptedParis");
    expect(spain).toHaveTextContent("Not answered");
  });

  it("says why the review is not open yet", async () => {
    api.on("GET", "/quizzes/7/review", () => {
      throw apiError(403, "The answers can be reviewed once the deadline has passed");
    });
    renderWithProviders(<QuizReviewModal quizId={7} quizName="Geography" onClose={() => {}} />);
    expect(
      await screen.findByText("The answers can be reviewed once the deadline has passed")
    ).toBeInTheDocument();
  });
});

describe("QuizResults", () => {
  it("opens a student's answers from the results", async () => {
    api.on("GET", "/quizzes/7/results", {
      data: [
        {
          studentId: 21,
          fullName: "Sam Student",
          email: "sam@test.local",
          groupNumber: 1,
          score: 2,
        },
      ],
    });
    api.on("GET", "/quizzes/7/review?studentId=21", { data: review });
    const { user } = renderWithProviders(<QuizResults />, {
      url: "/teacher/3/quiz-management/7",
      path: "/teacher/:id/quiz-management/:idQuiz",
    });
    await user.click(await screen.findByRole("button", { name: "See answers of Sam Student" }));
    expect(
      await screen.findByRole("dialog", { name: "Geography: Sam Student's answers" })
    ).toBeInTheDocument();
  });
});
