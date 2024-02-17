import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import auth from "../services/auth";
import { queryClient } from "../queries/client";
import { StateContext, useStateContext } from "./StateContext";

vi.mock("../services/auth", () => ({ default: { me: vi.fn() } }));

const Probe = () => {
  const { authStatus, userData, resetState } = useStateContext();
  return (
    <>
      <p>status: {authStatus}</p>
      <p>user: {userData?.userData?.fullName ?? "nobody"}</p>
      <button type="button" onClick={resetState}>
        Reset
      </button>
    </>
  );
};

const renderSession = () =>
  render(
    <StateContext>
      <Probe />
    </StateContext>
  );

describe("StateContext", () => {
  it("restores the session from the cookie when the app starts", async () => {
    vi.mocked(auth.me).mockResolvedValue({
      data: { data: { user: { id: 2, fullName: "Demo Teacher" }, role: "teacher" } },
    });
    renderSession();
    expect(screen.getByText("status: loading")).toBeInTheDocument();
    expect(await screen.findByText("status: authenticated")).toBeInTheDocument();
    expect(screen.getByText("user: Demo Teacher")).toBeInTheDocument();
  });

  it("is anonymous when the API does not know the visitor", async () => {
    vi.mocked(auth.me).mockRejectedValue({ response: { status: 401 } });
    renderSession();
    expect(await screen.findByText("status: anonymous")).toBeInTheDocument();
  });

  it("forgets the user and the cached data on reset", async () => {
    vi.mocked(auth.me).mockResolvedValue({
      data: { data: { user: { id: 5, fullName: "Demo Student" }, role: "student" } },
    });
    const clear = vi.spyOn(queryClient, "clear");
    renderSession();
    await screen.findByText("user: Demo Student");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.getByText("status: anonymous")).toBeInTheDocument();
    expect(screen.getByText("user: nobody")).toBeInTheDocument();
    expect(clear).toHaveBeenCalled();
  });
});
