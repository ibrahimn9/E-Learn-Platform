import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { problemsOf } from "./check-commit-message.mjs";

describe("commit message rules", () => {
  it("accepts a plain imperative subject with a body", () => {
    assert.deepEqual(
      problemsOf("Keep a student's answers when sending fails\n\nThe answers stayed lost.\n"),
      []
    );
  });

  it("ignores the comment lines of the template", () => {
    assert.deepEqual(problemsOf("Add a gradebook export\n# Subject: ...\n#\n"), []);
  });

  it("lets git's own messages through", () => {
    assert.deepEqual(problemsOf("Merge branch 'gradebook' into master"), []);
    assert.deepEqual(problemsOf("fixup! Add a gradebook export"), []);
  });

  it("refuses a type(scope): prefix", () => {
    assert.match(problemsOf("fix(api): give a question one point")[0], /prefix/);
  });

  it("refuses vague, long or badly formed subjects", () => {
    assert.deepEqual(problemsOf("fix problems."), [
      "the subject starts with a capital letter",
      "the subject ends without a period",
    ]);
    assert.match(problemsOf("Fix")[0], /one-word/);
    assert.match(problemsOf(`Add ${"a".repeat(80)}`)[0], /at most 72/);
    assert.match(problemsOf("Add a gradebook\nexport as CSV")[0], /blank line/);
    assert.deepEqual(problemsOf("\n# only comments\n"), ["the message is empty"]);
  });
});
