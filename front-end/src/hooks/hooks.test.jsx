import { describe, expect, it, vi } from "vitest";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { Route } from "react-router-dom";
import auth from "../services/auth";
import { useStateContext } from "../context/StateContext";
import { renderWithProviders } from "../test/render";
import useCurrentUser from "./useCurrentUser";
import useLogout from "./useLogout";
import usePagination from "./usePagination";
import useTheme from "./useTheme";

vi.mock("../services/auth", () => ({ default: { logout: vi.fn() } }));
vi.mock("../context/StateContext", () => ({ useStateContext: vi.fn() }));

describe("usePagination", () => {
  const items = Array.from({ length: 17 }, (_, index) => index + 1);

  it("cuts the list in pages", () => {
    const { result } = renderHook(() => usePagination(items, 7));
    expect(result.current.pageCount).toBe(3);
    expect(result.current.pageItems).toEqual([1, 2, 3, 4, 5, 6, 7]);
    act(() => result.current.setPage(3));
    expect(result.current.pageItems).toEqual([15, 16, 17]);
  });

  it("moves back to the last page when the list shrinks", () => {
    const { result, rerender } = renderHook(({ list }) => usePagination(list, 7), {
      initialProps: { list: items },
    });
    act(() => result.current.setPage(3));
    rerender({ list: items.slice(0, 9) });
    expect(result.current.page).toBe(2);
    expect(result.current.pageItems).toEqual([8, 9]);
  });

  it("always has one page, even empty", () => {
    const { result } = renderHook(() => usePagination([], 7));
    expect(result.current).toMatchObject({ page: 1, pageCount: 1, pageItems: [] });
  });
});

describe("useCurrentUser", () => {
  it("reads the user and role from the session", () => {
    vi.mocked(useStateContext).mockReturnValue({
      userData: { role: "teacher", userData: { id: 2, fullName: "Demo Teacher" } },
    });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toEqual({ user: { id: 2, fullName: "Demo Teacher" }, role: "teacher" });
  });

  it("is empty when nobody is signed in", () => {
    vi.mocked(useStateContext).mockReturnValue({ userData: {} });
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toEqual({ user: null, role: null });
  });
});

describe("useLogout", () => {
  const LogoutButton = () => {
    const logout = useLogout();
    return (
      <button type="button" onClick={logout}>
        Log out
      </button>
    );
  };

  it.each([
    ["the server ends the session", () => vi.mocked(auth.logout).mockResolvedValue({})],
    ["the request fails", () => vi.mocked(auth.logout).mockRejectedValue(new Error("offline"))],
  ])("closes the local session and goes to /auth when %s", async (_, mockLogout) => {
    mockLogout();
    const resetState = vi.fn();
    vi.mocked(useStateContext).mockReturnValue({ resetState });
    const { user } = renderWithProviders(<LogoutButton />, {
      url: "/student/5",
      path: "/student/:id",
      routes: <Route path="/auth" element={<p>Sign in page</p>} />,
    });
    await user.click(screen.getByRole("button", { name: "Log out" }));

    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/auth"));
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(resetState).toHaveBeenCalledTimes(1);
  });
});

describe("useTheme", () => {
  it("updates every user of the hook when the theme changes", () => {
    const first = renderHook(() => useTheme());
    const second = renderHook(() => useTheme());
    expect(first.result.current.preference).toBe("system");

    act(() => first.result.current.toggle());
    expect(second.result.current.theme).toBe("dark");
    expect(second.result.current.preference).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");

    act(() => second.result.current.setPreference("system"));
    expect(first.result.current.theme).toBe("light");
  });
});
