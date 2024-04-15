import { describe, expect, it } from "vitest";
import { file, futureDateTime, httpUrl, newPassword } from "./rules";
import {
  addClassSchema,
  questionSchema,
  resetPasswordSchema,
  signInSchema,
  studentAccountSchema,
} from "./schemas";

/** The first message zod gives for each path ("" for the whole object). */
const messages = (schema, value) => {
  const result = schema.safeParse(value);
  if (result.success) return {};
  return Object.fromEntries(
    [...result.error.issues].reverse().map((issue) => [issue.path.join("."), issue.message])
  );
};

describe("sign in", () => {
  it("asks for both fields", () => {
    expect(messages(signInSchema, { email: "", password: "" })).toEqual({
      email: "Email is required",
      password: "Password is required",
    });
  });

  it("trims the email and checks its format", () => {
    expect(messages(signInSchema, { email: "not-an-email", password: "x" })).toEqual({
      email: "Invalid email format",
    });
    expect(signInSchema.parse({ email: "  a@esi-sba.dz ", password: "x" }).email).toBe(
      "a@esi-sba.dz"
    );
  });

  it("does not apply the password policy to old passwords", () => {
    expect(signInSchema.safeParse({ email: "a@esi-sba.dz", password: "short" }).success).toBe(true);
  });
});

describe("password policy", () => {
  it.each([
    ["short1", "Password must be at least 10 characters long"],
    ["onlyletters", "Password must contain at least one letter and one digit"],
    ["1234567890", "Password must contain at least one letter and one digit"],
  ])("refuses %s", (password, message) => {
    expect(messages(newPassword, password)[""]).toBe(message);
  });

  it("accepts ten characters with a letter and a digit", () => {
    expect(newPassword.safeParse("abcdefghi1").success).toBe(true);
  });

  it("wants the confirmation to match", () => {
    expect(
      messages(resetPasswordSchema, { password: "abcdefghi1", confirmPassword: "abcdefghi2" })
    ).toEqual({ confirmPassword: "The passwords do not match" });
  });
});

describe("student account", () => {
  const valid = {
    fullName: "Lina Haddad",
    email: "l.haddad@esi-sba.dz",
    password: "",
    classId: 3,
    groupNumber: "2",
  };

  it("leaves the password empty to let the server send an invitation", () => {
    const result = studentAccountSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.success && result.data.groupNumber).toBe(2);
  });

  it("needs a class and a group between 1 and 99", () => {
    expect(messages(studentAccountSchema, { ...valid, classId: null, groupNumber: "100" })).toEqual(
      {
        classId: "Choose the class",
        groupNumber: "Group number must be between 1 and 99",
      }
    );
  });
});

describe("question", () => {
  const options = [
    { text: "4", isCorrect: true },
    { text: "5", isCorrect: false },
  ];

  it("needs at least one correct option, reported apart from the options", () => {
    const wrong = options.map((option) => ({ ...option, isCorrect: false }));
    expect(messages(questionSchema, { questionText: "2 + 2?", note: 1, options: wrong })).toEqual({
      correctAnswer: "Mark at least one option as correct",
    });
  });

  it("keeps each empty option's error on its own row", () => {
    const result = messages(questionSchema, {
      questionText: "2 + 2?",
      note: "",
      options: [options[0], { text: " ", isCorrect: false }],
    });
    expect(result).toEqual({ "options.1.text": "Text is required" });
  });

  it("refuses points above 100", () => {
    expect(messages(questionSchema, { questionText: "q", note: "101", options })).toEqual({
      note: "Points must be between 0 and 100",
    });
  });
});

describe("links, dates and files", () => {
  it("only takes http and https links", () => {
    const link = httpUrl("Link");
    expect(link.safeParse("https://esi-sba.dz").success).toBe(true);
    expect(messages(link, "javascript:alert(1)")[""]).toBe(
      "The link must start with http:// or https://"
    );
  });

  it("wants a deadline in the future", () => {
    const deadline = futureDateTime("Deadline");
    expect(messages(deadline, "2000-01-01T10:00")[""]).toBe("Deadline must be in the future");
    expect(deadline.safeParse("2999-01-01T10:00").success).toBe(true);
  });

  it("stops at the first problem of a file", () => {
    const pdf = file({ label: "Document", accept: ".pdf", maxMb: 1 });
    expect(messages(pdf, null)[""]).toBe("Document is required");
    expect(messages(pdf, new File(["x"], "notes.exe"))[""]).toBe(
      "Document: this type of file is not accepted"
    );
    const big = new File([new Uint8Array(1024 * 1024 + 1)], "big.PDF");
    expect(messages(pdf, big)[""]).toBe("Document must be at most 1 MB");
    expect(pdf.parse(new File(["x"], "notes.pdf")).name).toBe("notes.pdf");
  });
});

describe("class", () => {
  it("needs a year of the second cycle and a specialty", () => {
    expect(addClassSchema.safeParse({ className: "2CS", specialty: "ISI" }).success).toBe(true);
    expect(messages(addClassSchema, { className: "1CP", specialty: "" })).toEqual({
      className: "Choose the year",
      specialty: "Specialty is required",
    });
  });
});
