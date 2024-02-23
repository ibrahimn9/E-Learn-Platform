import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "../test/render";
import { useStateContext } from "../context/StateContext";
import Landing from "./Landing";

vi.mock("../context/StateContext", () => ({ useStateContext: vi.fn() }));

const location = () => screen.getByTestId("location").textContent;

describe("Landing", () => {
  beforeEach(() => vi.mocked(useStateContext).mockReset());

  it("introduces E-Learn to visitors and leads them to sign in", async () => {
    vi.mocked(useStateContext).mockReturnValue({ authStatus: "anonymous", userData: null });
    const { user } = renderWithProviders(<Landing />);

    expect(
      screen.getByRole("heading", { level: 1, name: /courses, quizzes and homework/i })
    ).toBeInTheDocument();
    for (const role of ["Students", "Teachers", "Administrators"]) {
      expect(screen.getByRole("heading", { level: 3, name: role })).toBeInTheDocument();
    }
    expect(screen.getByRole("heading", { name: "How you get an account" })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /sign in to e-learn/i }));
    expect(location()).toBe("/auth");
  });

  it("sends a signed-in user to their own home page", () => {
    vi.mocked(useStateContext).mockReturnValue({
      authStatus: "authenticated",
      userData: { role: "teacher", userData: { id: 7 } },
    });
    renderWithProviders(<Landing />);
    expect(location()).toBe("/teacher/7");
  });
});
