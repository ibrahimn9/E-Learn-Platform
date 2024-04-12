import { afterEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { errorMessage, fieldErrors } from "./apiError";
import i18n from "../i18n";
import {
  formatDate,
  formatDateTime,
  localInputToIso,
  nowLocalInput,
  timeAgo,
  uiLocale,
  weekLabel,
} from "./datetime";
import { classLabel, formatDuration, formatTime } from "./format";
import { homePath } from "./home";
import { notifyError, notifySuccess } from "./notify";
import { isSafeHttpUrl, safeHref } from "./safeUrl";
import { displayName, initials, sessionFrom } from "./user";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const rejected = (status, data) => ({ response: { status, data } });

describe("API errors", () => {
  it("shows the server's message, or the fallback when it sent none", () => {
    expect(errorMessage(rejected(409, { message: "Email already used" }))).toBe(
      "Email already used"
    );
    expect(errorMessage(rejected(500, {}), "Could not save")).toBe("Could not save");
  });

  it("tells a network failure apart", () => {
    expect(errorMessage({ request: {} })).toBe(
      "The server cannot be reached, check your connection."
    );
    expect(errorMessage(new Error("boom"))).toBe("Something went wrong, please try again.");
  });

  it("keys the validation messages by field", () => {
    const error = rejected(400, {
      errors: [
        { field: "email", message: "Invalid email format" },
        { message: "no field" },
        { field: "groupNumber", message: "Must be 1 to 99" },
      ],
    });
    expect(fieldErrors(error)).toEqual({
      email: "Invalid email format",
      groupNumber: "Must be 1 to 99",
    });
    expect(fieldErrors(new Error("network"))).toEqual({});
  });
});

describe("formatting", () => {
  it.each([
    [75, "1:15"],
    [3725, "1:02:05"],
    [0, "0:00"],
    [null, ""],
    ["abc", ""],
  ])("video length %s is %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });

  it.each([
    [0, "00:00"],
    [303, "05:03"],
    [3723, "1:02:03"],
    [-4, "00:00"],
  ])("time left %s is %s", (seconds, text) => {
    expect(formatTime(seconds)).toBe(text);
  });
});

describe("users", () => {
  it.each([
    ["Lina Haddad", "LH"],
    ["  amine   ben  ali ", "AA"],
    ["Plato", "P"],
    ["", "?"],
  ])("initials of %j are %s", (name, text) => {
    expect(initials(name)).toBe(text);
  });

  it("reads the session from an auth answer", () => {
    const user = { id: 5, fullName: "Demo Student" };
    expect(sessionFrom({ data: { data: { user, role: "student" } } })).toEqual({
      userData: user,
      role: "student",
    });
    expect(displayName(user)).toBe("Demo Student");
    expect(displayName(null)).toBe("");
  });

  it("sends each user to their own home page", () => {
    expect(homePath({ role: "teacher", userData: { id: 2 } })).toBe("/teacher/2");
    expect(homePath({})).toBe("/");
  });
});

describe("links", () => {
  it.each(["https://esi-sba.dz/cours", "http://localhost:3000"])("keeps %s", (url) => {
    expect(isSafeHttpUrl(url)).toBe(true);
    expect(safeHref(url)).toBe(url);
  });

  it.each(["javascript:alert(1)", "data:text/html,<b>x</b>", "not a url", null])(
    "replaces %s by #",
    (url) => {
      expect(safeHref(url)).toBe("#");
    }
  );
});

describe("dates", () => {
  afterEach(() => vi.useRealTimers());

  it("gives now as a datetime-local value, to the minute", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2024, 1, 16, 9, 41, 37));
    expect(nowLocalInput()).toBe("2024-02-16T09:41");
  });

  it("turns a local value into the instant the API expects", () => {
    expect(localInputToIso("2024-02-16T09:41")).toBe(new Date(2024, 1, 16, 9, 41).toISOString());
  });

  it("says how long ago something happened", () => {
    const now = new Date("2024-02-22T12:00:00Z");
    expect(timeAgo("2024-02-22T11:59:30Z", now)).toBe("just now");
    expect(timeAgo("2024-02-22T11:55:00Z", now)).toBe("5 minutes ago");
    expect(timeAgo("2024-02-22T09:00:00Z", now)).toBe("3 hours ago");
    expect(timeAgo("2024-02-21T10:00:00Z", now)).toBe("yesterday");
    expect(timeAgo("2024-02-01T10:00:00Z", now)).toBe("3 weeks ago");
  });

  it("names a week by its Monday, whatever the time zone", () => {
    expect(weekLabel("2024-02-19")).toBe("19 Feb");
  });
});

describe("notifications", () => {
  it("falls back to a default text when the server sends no message", () => {
    notifySuccess(undefined);
    expect(toast.success).toHaveBeenLastCalledWith("Done");
    notifySuccess("Module created", "ignored");
    expect(toast.success).toHaveBeenLastCalledWith("Module created");
  });

  it("shows the server's error message", () => {
    notifyError(rejected(403, { message: "Not your module" }), "Could not delete");
    expect(toast.error).toHaveBeenLastCalledWith("Not your module");
  });
});

describe("dates in the interface's language", () => {
  const date = new Date(2024, 1, 20, 9, 30);

  it("uses British English by default", () => {
    expect(uiLocale()).toBe("en-GB");
    expect(formatDate(date)).toBe("20 Feb 2024");
    expect(formatDateTime(date)).toBe("20 Feb 2024, 09:30");
  });

  it("follows the chosen language", async () => {
    await i18n.changeLanguage("fr");
    expect(uiLocale()).toBe("fr-FR");
    expect(formatDate(date)).toBe("20 févr. 2024");
    await i18n.changeLanguage("ar");
    // Algerian Arabic keeps Latin digits
    expect(formatDate(date)).toMatch(/20/);
    await i18n.changeLanguage("en");
  });
});

describe("classLabel", () => {
  it("adds the specialty to the year when there is one", () => {
    expect(classLabel({ name: "2CS", specialty: "ISI" })).toBe("2CS/ISI");
    expect(classLabel({ name: "1CP", specialty: null })).toBe("1CP");
  });
});
