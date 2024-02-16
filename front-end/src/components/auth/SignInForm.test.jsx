import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { apiError, renderWithProviders } from "../../test/render";
import SignInForm from "./SignInForm";

const setup = (signIn = vi.fn().mockResolvedValue(undefined)) => {
  const view = renderWithProviders(<SignInForm signIn={signIn} onForgotPassword={vi.fn()} />);
  return { ...view, signIn };
};

describe("SignInForm", () => {
  it("says what is missing without calling the API", async () => {
    const { user, signIn } = setup();
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(screen.getByLabelText("School email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("School email")).toHaveAccessibleDescription("Email is required");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("sends the trimmed email and the password", async () => {
    const { user, signIn } = setup();
    await user.type(screen.getByLabelText("School email"), "  student@esi-sba.dz ");
    await user.type(screen.getByLabelText("Password"), "Student12345");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signIn).toHaveBeenCalledWith({ email: "student@esi-sba.dz", password: "Student12345" });
  });

  it("shows a refused sign-in above the form", async () => {
    const { user } = setup(vi.fn().mockRejectedValue(apiError(401, "Invalid email or password")));
    await user.type(screen.getByLabelText("School email"), "student@esi-sba.dz");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("puts the API's field errors under their field", async () => {
    const { user } = setup(
      vi
        .fn()
        .mockRejectedValue(
          apiError(400, "Validation failed", [
            { field: "email", message: "Use your school address" },
          ])
        )
    );
    await user.type(screen.getByLabelText("School email"), "someone@gmail.com");
    await user.type(screen.getByLabelText("Password"), "whatever");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Use your school address")).toBeInTheDocument();
    expect(screen.getByLabelText("School email")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
