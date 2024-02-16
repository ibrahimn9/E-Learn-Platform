import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { Route } from "react-router-dom";
import { renderWithProviders } from "../test/render";
import { useStateContext } from "../context/StateContext";
import ProtectedRoute from "./ProtectedRoute";

vi.mock("../context/StateContext", () => ({ useStateContext: vi.fn() }));

const signedIn = (role, id) => ({
  authStatus: "authenticated",
  userData: { role, userData: { id } },
});

const renderArea = (url) =>
  renderWithProviders(
    <ProtectedRoute role="teacher">
      <p>Teacher area</p>
    </ProtectedRoute>,
    { url, path: "/teacher/:id/*", routes: <Route path="/auth" element={<p>Sign in page</p>} /> }
  );

describe("ProtectedRoute", () => {
  beforeEach(() => {
    vi.mocked(useStateContext).mockReturnValue(signedIn("teacher", 2));
  });

  it("opens the area for its own role and id", () => {
    renderArea("/teacher/2/modules");
    expect(screen.getByText("Teacher area")).toBeInTheDocument();
  });

  it("sends anonymous visitors to the sign-in page", () => {
    vi.mocked(useStateContext).mockReturnValue({ authStatus: "anonymous", userData: {} });
    renderArea("/teacher/2/modules");
    expect(screen.getByText("Sign in page")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/auth");
  });

  it("shows the 403 page to another role, with a link to their own home", () => {
    vi.mocked(useStateContext).mockReturnValue(signedIn("student", 5));
    renderArea("/teacher/2");
    expect(
      screen.getByRole("heading", { name: "You do not have access to this page" })
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Back to my home page" })).toHaveAttribute(
      "href",
      "/student/5"
    );
    expect(screen.queryByText("Teacher area")).not.toBeInTheDocument();
  });

  it("replaces someone else's id in the URL by the user's own", () => {
    renderArea("/teacher/9/modules/1/quiz?tab=x");
    expect(screen.getByText("Teacher area")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/teacher/2/modules/1/quiz?tab=x");
  });
});
