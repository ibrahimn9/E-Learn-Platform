import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { useStateContext } from "../../context/StateContext";
import auth from "../../services/auth";
import { LocationProbe } from "../../test/render";
import AreaLayout from "./AreaLayout";

vi.mock("../../context/StateContext", () => ({ useStateContext: vi.fn() }));
vi.mock("../../services/auth", () => ({ default: { logout: vi.fn() } }));

const renderArea = (url = "/teacher/2/quiz-management") => {
  const resetState = vi.fn();
  vi.mocked(useStateContext).mockReturnValue({
    userData: { role: "teacher", userData: { id: 2, fullName: "Demo Teacher" } },
    resetState,
  });
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/teacher/:id" element={<AreaLayout />}>
          <Route index element={<h1>Dashboard page</h1>} />
          <Route path="quiz-management" element={<h1>Quiz page</h1>} />
          <Route path="quiz-management/:quizId" element={<h1>Quiz results page</h1>} />
          <Route path="course-management" element={<h1>Courses page</h1>} />
          <Route path="profile" element={<h1>Profile page</h1>} />
        </Route>
        <Route path="/auth" element={<h1>Sign in page</h1>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>
  );
  return { user, resetState };
};

describe("AreaLayout", () => {
  it("frames the page with a skip link, the menu and the top bar", () => {
    renderArea();
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
      "href",
      "#main-content"
    );
    expect(screen.getByRole("main")).toHaveTextContent("Quiz page");
    expect(screen.getByText("Welcome back, Demo Teacher")).toBeInTheDocument();
    const menu = screen.getByRole("navigation", { name: "Main" });
    expect(
      within(menu)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
    ).toContain("/teacher/2/course-management");
  });

  it("marks the section of the current page, also on its sub-pages", () => {
    renderArea("/teacher/2/quiz-management/7");
    const menu = screen.getByRole("navigation", { name: "Main" });
    expect(within(menu).getByRole("link", { name: "Quiz" })).toHaveAttribute(
      "aria-current",
      "true"
    );
    expect(within(menu).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("opens the drawer on small screens and closes it when a link is followed", async () => {
    const { user } = renderArea();
    const button = screen.getByRole("button", { name: "Open the menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);

    const drawer = screen.getByRole("dialog", { name: "Menu" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", drawer.id);
    await user.click(within(drawer).getByRole("link", { name: "My Courses" }));

    expect(screen.getByRole("main")).toHaveTextContent("Courses page");
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  });

  it("closes the drawer with its close button or Escape", async () => {
    const { user } = renderArea();
    await user.click(screen.getByRole("button", { name: "Open the menu" }));
    await user.click(screen.getByRole("button", { name: "Close the menu" }));
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open the menu" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open the menu" })).toHaveFocus();
  });

  it("lights no section on the profile, opened from the user menu", async () => {
    const { user } = renderArea();
    await user.click(screen.getByRole("button", { name: "User menu" }));
    await user.click(screen.getByRole("menuitem", { name: "My profile" }));
    expect(screen.getByRole("main")).toHaveTextContent("Profile page");
    const menu = screen.getByRole("navigation", { name: "Main" });
    for (const link of within(menu).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("logs out from the user menu", async () => {
    vi.mocked(auth.logout).mockResolvedValue({});
    const { user, resetState } = renderArea();
    await user.click(screen.getByRole("button", { name: "User menu" }));
    await user.click(screen.getByRole("menuitem", { name: "Log out" }));

    expect(await screen.findByText("Sign in page")).toBeInTheDocument();
    expect(resetState).toHaveBeenCalled();
  });
});
