#!/usr/bin/env node
/**
 * Prepares a release, or prints the notes of one.
 *
 *   npm run release -- 1.2.0           move "Unreleased" in CHANGELOG.md under
 *                                      1.2.0 (today), set every package.json
 *                                      version, then print the git commands
 *   node scripts/release.mjs notes 1.2.0   print the changelog section of 1.2.0
 *                                      (the release workflow uses it)
 *
 * Nothing is committed, tagged or pushed: review the changes first.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHANGELOG = join(ROOT, "CHANGELOG.md");
const REPOSITORY = "https://github.com/ibrahimn9/E-Learn-Platform";

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const UNRELEASED = /^## \[Unreleased\][^\n]*\n/m;
const NEXT_SECTION = /^## \[/m;

/** -1, 0 or 1, comparing two "x.y.z" versions. */
export const compareVersions = (a, b) => {
  const pa = SEMVER.exec(a).slice(1).map(Number);
  const pb = SEMVER.exec(b).slice(1).map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  return 0;
};

/** The body of the section headed "## [name]", without its heading; null when absent. */
export const sectionOf = (changelog, name) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(`^## \\[${escaped}\\][^\\n]*\\n`, "m").exec(changelog);
  if (!heading) return null;
  const rest = changelog.slice(heading.index + heading[0].length);
  const next = NEXT_SECTION.exec(rest);
  // the link definitions at the end belong to no section
  const body = next ? rest.slice(0, next.index) : rest.replace(/^\[[^\]]+\]: .*$/gm, "");
  return body.trim();
};

/**
 * CHANGELOG.md with the Unreleased entries moved under `version`, an empty
 * Unreleased section above them, and the comparison links updated.
 */
export const releaseChangelog = (changelog, version, date, previous) => {
  const match = UNRELEASED.exec(changelog);
  if (!match) throw new Error('CHANGELOG.md has no "## [Unreleased]" section');
  const entries = sectionOf(changelog, "Unreleased");
  if (!entries) throw new Error("the Unreleased section is empty: nothing to release");

  const start = match.index + match[0].length;
  const rest = changelog.slice(start);
  const next = NEXT_SECTION.exec(rest);
  const links = /^\[[^\]]+\]: .*$/m.exec(rest);
  const end = start + (next ? next.index : links ? links.index : rest.length);

  let text =
    changelog.slice(0, match.index) +
    `## [Unreleased]\n\n## [${version}] - ${date}\n\n${entries}\n\n` +
    changelog.slice(end);

  const tag = `v${version}`;
  const unreleasedLink = `[Unreleased]: ${REPOSITORY}/compare/${tag}...HEAD`;
  const versionLink = previous
    ? `[${version}]: ${REPOSITORY}/compare/v${previous}...${tag}`
    : `[${version}]: ${REPOSITORY}/releases/tag/${tag}`;
  text = /^\[Unreleased\]: .*$/m.test(text)
    ? text.replace(/^\[Unreleased\]: .*$/m, `${unreleasedLink}\n${versionLink}`)
    : `${text.trimEnd()}\n\n${unreleasedLink}\n${versionLink}\n`;
  return text;
};

/** The newest released version named in the changelog, or null. */
export const latestRelease = (changelog) => {
  const match = /^## \[(\d+\.\d+\.\d+)\]/m.exec(changelog);
  return match ? match[1] : null;
};

const prepare = (version) => {
  if (!SEMVER.test(version)) throw new Error(`"${version}" is not a version like 1.2.0`);
  const current = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
  if (compareVersions(version, current) <= 0) {
    throw new Error(`${version} is not newer than the current version, ${current}`);
  }
  const changelog = readFileSync(CHANGELOG, "utf8");
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(CHANGELOG, releaseChangelog(changelog, version, date, latestRelease(changelog)));
  // root and workspaces together, package-lock.json included, without git
  execFileSync(
    "npm",
    [
      "version",
      version,
      "--workspaces",
      "--include-workspace-root",
      "--no-git-tag-version",
      "--workspaces-update=false",
    ],
    { cwd: ROOT, stdio: "inherit" }
  );
  console.log(`
Prepared ${version}. Review CHANGELOG.md and the versions, then:

  git commit -am "Release ${version}"
  git tag -a v${version} -m "E-Learn ${version}"
  git push origin master v${version}

The tag starts the release workflow (.github/workflows/release.yml).`);
};

const notes = (version) => {
  const body = sectionOf(readFileSync(CHANGELOG, "utf8"), version);
  if (!body) throw new Error(`CHANGELOG.md has no section for ${version}`);
  console.log(body);
};

const main = ([command, version]) => {
  try {
    if (command === "notes") notes(version);
    else if (command && !version) prepare(command);
    else throw new Error("usage: release.mjs <version> | release.mjs notes <version>");
  } catch (err) {
    console.error(`✖ ${err.message}`);
    process.exit(1);
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
