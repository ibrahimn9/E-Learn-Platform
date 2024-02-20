import assert from "node:assert/strict";
import { test } from "node:test";
import { compareVersions, latestRelease, releaseChangelog, sectionOf } from "./release.mjs";

const REPO = "https://github.com/ibrahimn9/E-Learn-Platform";

const first = `# Changelog

Intro.

## [Unreleased]

### Added

- Dark mode.

[Unreleased]: ${REPO}/commits/master
`;

test("compareVersions orders by major, minor, then patch", () => {
  assert.equal(compareVersions("1.2.3", "1.2.3"), 0);
  assert.equal(compareVersions("1.10.0", "1.9.9"), 1);
  assert.equal(compareVersions("0.9.0", "1.0.0"), -1);
  assert.equal(compareVersions("2.0.1", "2.0.0"), 1);
});

test("the first release moves the entries and links the tag", () => {
  const text = releaseChangelog(first, "1.0.0", "2024-03-01", null);
  assert.match(
    text,
    /## \[Unreleased\]\n\n## \[1\.0\.0\] - 2024-03-01\n\n### Added\n\n- Dark mode\.\n/
  );
  assert.equal(sectionOf(text, "Unreleased"), "");
  assert.equal(sectionOf(text, "1.0.0"), "### Added\n\n- Dark mode.");
  assert.ok(text.includes(`[Unreleased]: ${REPO}/compare/v1.0.0...HEAD`));
  assert.ok(text.includes(`[1.0.0]: ${REPO}/releases/tag/v1.0.0`));
  assert.ok(text.startsWith("# Changelog\n\nIntro.\n"));
});

test("a later release keeps the older sections and compares with the previous tag", () => {
  const released = releaseChangelog(first, "1.0.0", "2024-03-01", null).replace(
    "## [Unreleased]\n",
    "## [Unreleased]\n\n### Fixed\n\n- A crash.\n"
  );
  assert.equal(latestRelease(released), "1.0.0");
  const text = releaseChangelog(released, "1.0.1", "2024-03-05", latestRelease(released));
  assert.equal(sectionOf(text, "1.0.1"), "### Fixed\n\n- A crash.");
  assert.equal(sectionOf(text, "1.0.0"), "### Added\n\n- Dark mode.");
  assert.ok(text.includes(`[1.0.1]: ${REPO}/compare/v1.0.0...v1.0.1`));
  assert.ok(text.includes(`[1.0.0]: ${REPO}/releases/tag/v1.0.0`));
  assert.ok(text.indexOf("## [1.0.1]") < text.indexOf("## [1.0.0]"));
  assert.equal(latestRelease(text), "1.0.1");
});

test("an empty Unreleased section cannot be released", () => {
  const empty = releaseChangelog(first, "1.0.0", "2024-03-01", null);
  assert.throws(() => releaseChangelog(empty, "1.1.0", "2024-04-01", "1.0.0"), /empty/);
  assert.throws(
    () => releaseChangelog("# Changelog\n", "1.0.0", "2024-03-01", null),
    /no "## \[Unreleased\]"/
  );
});

test("sectionOf returns null for a version that is not there", () => {
  assert.equal(sectionOf(first, "9.9.9"), null);
});
