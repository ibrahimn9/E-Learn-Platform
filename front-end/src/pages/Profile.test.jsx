import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../test/fakeHttp";
import { apiError, renderWithProviders } from "../test/render";
import { useStateContext } from "../context/StateContext";
import { setThemePreference } from "../utils/theme";
import Profile from "./Profile";

vi.mock("../services/http", () => import("../test/fakeHttp"));
vi.mock("../context/StateContext", () => ({ useStateContext: vi.fn() }));

const user = { id: 3, fullName: "Tess Teacher", email: "tess@school.test", avatar: null };
let setUserData;

beforeEach(() => {
  api.reset();
  setUserData = vi.fn();
  vi.mocked(useStateContext).mockReturnValue({
    userData: { userData: user, role: "teacher" },
    setUserData,
  });
});

const section = (name) => screen.getByRole("heading", { name }).closest("section");

describe("Profile", () => {
  it("renames the user and updates the session", async () => {
    api.on("PATCH", "/auth/me", {
      message: "Profile updated",
      data: { user: { ...user, fullName: "Tess T. Teacher" }, role: "teacher" },
    });
    const { user: person } = renderWithProviders(<Profile />);
    const name = within(section("Name")).getByLabelText("Full name");
    expect(name).toHaveValue("Tess Teacher");
    expect(section("Name")).toHaveTextContent("tess@school.test");
    await person.clear(name);
    await person.type(name, "Tess T. Teacher");
    await person.click(within(section("Name")).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Profile updated")).toBeInTheDocument();
    expect(api.calls).toContainEqual(["PATCH", "/auth/me", { fullName: "Tess T. Teacher" }]);
    expect(setUserData).toHaveBeenCalledWith({
      userData: { ...user, fullName: "Tess T. Teacher" },
      role: "teacher",
    });
  });

  it("checks the new password, then shows the server's answer under its field", async () => {
    api.on("PUT", "/auth/password", () => {
      throw apiError(400, "The current password is not correct", [
        { field: "currentPassword", message: "The current password is not correct" },
      ]);
    });
    const { user: person } = renderWithProviders(<Profile />);
    const form = section("Password");
    await person.type(within(form).getByLabelText("Current password"), "Wrong-one-123");
    await person.type(within(form).getByLabelText("New password"), "Another-pass-42");
    await person.type(within(form).getByLabelText("Confirm the new password"), "Another-pass-4");
    await person.click(within(form).getByRole("button", { name: "Change password" }));
    expect(within(form).getByLabelText("Confirm the new password")).toHaveAccessibleDescription(
      "The passwords do not match"
    );
    expect(api.calls).toHaveLength(0);

    await person.type(within(form).getByLabelText("Confirm the new password"), "2");
    await person.click(within(form).getByRole("button", { name: "Change password" }));
    await waitFor(() =>
      expect(within(form).getByLabelText("Current password")).toHaveAccessibleDescription(
        "The current password is not correct"
      )
    );
    expect(api.calls).toContainEqual([
      "PUT",
      "/auth/password",
      { currentPassword: "Wrong-one-123", newPassword: "Another-pass-42" },
    ]);
  });

  it("uploads a picture and can go back to the initials", async () => {
    const withAvatar = { ...user, avatar: "/avatars/avatar-1.png" };
    api.on("PUT", "/auth/me/avatar", {
      message: "Profile picture updated",
      data: { user: withAvatar, role: "teacher" },
    });
    const person = userEvent.setup({ applyAccept: false });
    renderWithProviders(<Profile />);
    const picture = section("Profile picture");
    await person.upload(
      within(picture).getByLabelText("New picture"),
      new File(["png"], "me.png", { type: "image/png" })
    );
    await person.click(within(picture).getByRole("button", { name: "Upload" }));
    expect(await screen.findByText("Profile picture updated")).toBeInTheDocument();
    const [, url, body] = api.calls[0];
    expect(url).toBe("/auth/me/avatar");
    expect(body.get("avatar").name).toBe("me.png");
    expect(setUserData).toHaveBeenCalledWith({ userData: withAvatar, role: "teacher" });
  });

  it("refuses a file that is not a picture before sending it", async () => {
    const person = userEvent.setup({ applyAccept: false });
    renderWithProviders(<Profile />);
    const picture = section("Profile picture");
    await person.upload(
      within(picture).getByLabelText("New picture"),
      new File(["<svg/>"], "me.svg", { type: "image/svg+xml" })
    );
    await person.click(within(picture).getByRole("button", { name: "Upload" }));
    expect(within(picture).getByLabelText("New picture")).toHaveAccessibleDescription(
      /Picture: this type of file is not accepted/
    );
    expect(api.calls).toHaveLength(0);
  });

  it("lets a student turn the notification emails off", async () => {
    const student = { ...user, id: 21, emailNotifications: 1 };
    vi.mocked(useStateContext).mockReturnValue({
      userData: { userData: student, role: "student" },
      setUserData,
    });
    api.on("PATCH", "/auth/me", (body) => ({
      message: "Profile updated",
      data: {
        user: { ...student, emailNotifications: body.emailNotifications ? 1 : 0 },
        role: "student",
      },
    }));
    const { user: person } = renderWithProviders(<Profile />);
    const box = within(section("Notifications")).getByRole("checkbox", {
      name: /Also send them to tess@school.test/,
    });
    expect(box).toBeChecked();
    await person.click(box);

    expect(await screen.findByText("Notification emails turned off")).toBeInTheDocument();
    expect(api.calls).toContainEqual(["PATCH", "/auth/me", { emailNotifications: false }]);
    expect(setUserData).toHaveBeenCalledWith(
      expect.objectContaining({ userData: expect.objectContaining({ emailNotifications: 0 }) })
    );
  });

  it("has no notification setting for teachers", () => {
    renderWithProviders(<Profile />);
    expect(screen.queryByRole("heading", { name: "Notifications" })).not.toBeInTheDocument();
  });

  it("keeps the theme the user picks", async () => {
    const actor = userEvent.setup();
    renderWithProviders(<Profile />);
    const appearance = within(section("Appearance"));
    expect(appearance.getByRole("radio", { name: /same as the device/i })).toBeChecked();

    await actor.click(appearance.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("elearn-theme")).toBe("dark");
    setThemePreference("system");
  });
});
