#!/usr/bin/env node
/**
 * Checks commit messages against the rules of CONTRIBUTING.md ("Commit
 * messages"): a plain imperative subject of two words or more, starting with
 * a capital letter, under 72 characters, without a final period or a
 * "type(scope):" prefix, and a blank line before the body.
 *
 *   node scripts/check-commit-message.mjs .git/COMMIT_EDITMSG   (commit-msg hook)
 *   node scripts/check-commit-message.mjs --range origin/master..HEAD   (CI)
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const MAX_SUBJECT_LENGTH = 72;

// messages written by git itself, or meant to be squashed away
const GENERATED = /^(Merge |Revert "|fixup! |squash! |amend! )/;
const TYPE_PREFIX = /^[a-z]+(\([^)]*\))?!?:\s/i;

/** The problems of one commit message; an empty list when it follows the rules. */
export const problemsOf = (message) => {
  const lines = message
    .split("\n")
    .filter((line) => !line.startsWith("#"))
    .map((line) => line.trimEnd());
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  const [subject = "", second] = lines;
  if (!subject.trim()) return ["the message is empty"];
  if (GENERATED.test(subject)) return [];

  const problems = [];
  if (subject.length > MAX_SUBJECT_LENGTH) {
    problems.push(`the subject has ${subject.length} characters, at most ${MAX_SUBJECT_LENGTH}`);
  }
  if (TYPE_PREFIX.test(subject)) {
    problems.push('the subject starts with a "type:" prefix; say what the commit does instead');
  } else if (!/^[A-Z]/.test(subject)) {
    problems.push("the subject starts with a capital letter");
  }
  if (subject.endsWith(".")) problems.push("the subject ends without a period");
  if (subject.trim().split(/\s+/).length < 2) {
    problems.push('a one-word subject says too little ("Fix" what?)');
  }
  if (second !== undefined && second !== "") {
    problems.push("a blank line separates the subject from the body");
  }
  return problems;
};

const report = (label, problems) => {
  console.error(`✖ ${label}`);
  for (const problem of problems) console.error(`    - ${problem}`);
};

const main = (args) => {
  if (args[0] === "--range") {
    const hashes = execFileSync("git", ["log", "--format=%H", args[1]], { encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
    let failed = 0;
    for (const hash of hashes) {
      const message = execFileSync("git", ["log", "-1", "--format=%B", hash], { encoding: "utf8" });
      const problems = problemsOf(message);
      if (problems.length) {
        failed += 1;
        report(`${hash.slice(0, 8)} ${message.split("\n")[0]}`, problems);
      }
    }
    console.log(`${hashes.length - failed} of ${hashes.length} commit messages follow the rules.`);
    return failed ? 1 : 0;
  }
  const problems = problemsOf(readFileSync(args[0], "utf8"));
  if (!problems.length) return 0;
  report("This commit message does not follow CONTRIBUTING.md (Commit messages):", problems);
  return 1;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
