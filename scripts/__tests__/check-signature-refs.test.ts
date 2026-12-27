import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import {
  checkSignatureRefs,
  formatIssue,
  SOURCE_EXTENSIONS,
} from "../check-signature-refs";

// Purpose: block line-number references in code comments and verify that every
// signature reference resolves — issue #2744.
//
// This file is the gate's only runner. `Frontend Tests (shard N/3)` runs
// `vitest run --shard`, `vite.config.ts`'s `test.exclude` does not exclude
// `scripts/`, and `Frontend Checks` turns a red shard into a red required
// check — so a stale pointer fails the same lane a broken unit test does.
//
// The fixture is a throwaway git repository under the OS temp dir, not a
// directory inside the tree: its comments are deliberately broken, and a
// seeded directory inside the tree would have to be excluded from the scan the
// way `docs-links.ts` excludes its own — an exclusion that then has to earn
// its line. A separate repository needs no exclusion, and the scan reads it
// through the same `git ls-files` call it uses on the real tree.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

const FIXTURE_FILES: Record<string, string> = {
  // A line inside a block comment is comment text even without a marker.
  "10-block.rs": [
    "/*",
    " * a line inside the block: src/a.ts:1",
    " */",
    "fn main() {}",
    "",
  ].join("\n"),
  // A JSX comment is a block comment behind a brace.
  "20-jsx.tsx": [
    "export const W = () => (",
    "  <div>",
    "    {/* see src/a.ts#L12 for the old form */}",
    "  </div>",
    ");",
    "",
  ].join("\n"),
  "30-stale.ts": [
    "// `src/a.ts#export function missing` is a stale pointer.",
    "// `src/a.ts#export function alpha` resolves; bare src/a.ts#beta resolves too.",
    "// `docs/g.md#heading-one` resolves; `docs/g.md#no-such-heading` does not.",
    "// `src/missing.ts#anything` names a repo path that is not tracked.",
    "// `sqlx-core-0.8.6/src/net/tls/tls_rustls.rs#fn load_tls_config` is outside the repository.",
    "",
  ].join("\n"),
  // A line reference inside a string literal is data, not a pointer.
  "40-string.ts": [
    'export const s = "src/a.ts:1";',
    "export const t = `src/a.ts#export function missing`;",
    'export const u = "// src/a.ts:1";',
    "",
  ].join("\n"),
  "50-hash.sh": [
    "#!/usr/bin/env bash",
    "# see src/a.ts:1 for the old form",
    'echo "src/a.ts:1"   # inline src/a.ts#gamma is stale',
    "",
  ].join("\n"),
  "60-sql.sql": [
    "-- src/a.ts:1",
    "/* block src/a.ts:2 */",
    "SELECT 'src/a.ts:3' AS s;",
    "",
  ].join("\n"),
  // The lifetimes and the raw string must not open a string that swallows
  // the trailing comment; the quoted text on the last line must not leak out.
  "70-rust.rs": [
    "/// Doc comment — bare src/a.ts#beta resolves; the lifetimes below must not open a string.",
    "fn f<'a>(x: &'a str) {}",
    "fn main() {",
    '    let r = r#"a\\"#; // src/a.ts:2',
    '    let life: &\'static str = "src/a.ts:1"; // trailing src/a.ts:3',
    "}",
    "",
  ].join("\n"),
  "docs/g.md": ["# Heading One", ""].join("\n"),
  "src/a.ts": ["export function alpha() {}", "export const beta = 1;", ""].join(
    "\n",
  ),
};

// Every issue seeded into the fixture, in scan order (sources sorted). Line
// numbers are part of the assertion because a checker that reports the wrong
// line sends a reader to the wrong place; editing the fixture means editing
// this list.
const SEEDED_ISSUES = [
  "10-block.rs:2 -> src/a.ts:1 :: line-number reference",
  "20-jsx.tsx:3 -> src/a.ts#L12 :: line-number reference",
  '30-stale.ts:1 -> src/a.ts#export function missing :: missing signature "export function missing" in src/a.ts',
  "30-stale.ts:3 -> docs/g.md#no-such-heading :: missing anchor #no-such-heading in docs/g.md",
  "30-stale.ts:4 -> src/missing.ts#anything :: missing target src/missing.ts",
  "50-hash.sh:2 -> src/a.ts:1 :: line-number reference",
  '50-hash.sh:3 -> src/a.ts#gamma :: missing signature "gamma" in src/a.ts',
  "60-sql.sql:1 -> src/a.ts:1 :: line-number reference",
  "60-sql.sql:2 -> src/a.ts:2 :: line-number reference",
  "70-rust.rs:4 -> src/a.ts:2 :: line-number reference",
  "70-rust.rs:5 -> src/a.ts:3 :: line-number reference",
];

// The fixture's references that resolve: the stale file's two good spans, its
// bare token and its good anchor, the shell file's bare token (counted even
// though it fails) and the Rust doc comment's bare token. Counting keeps a
// verifier that quietly stopped looking from passing on an empty corpus.
const FIXTURE_REFS_CHECKED = 7;

const fixtureRoot = mkdtempSync(join(tmpdir(), "check-signature-refs-"));
for (const [path, content] of Object.entries(FIXTURE_FILES)) {
  const absolute = resolve(fixtureRoot, path);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, content);
}
execFileSync("git", ["init", "-q"], { cwd: fixtureRoot });
execFileSync("git", ["add", "-A"], { cwd: fixtureRoot });
afterAll(() => rmSync(fixtureRoot, { recursive: true, force: true }));

function scan() {
  return checkSignatureRefs(repoRoot);
}

describe("code comment signature reference gate", () => {
  it("finds no signature reference problem in the repository", () => {
    const report = scan();
    expect(report.issues.map(formatIssue)).toEqual([]);
  });

  // Reason: an enumeration that quietly shrank would make every assertion above
  // pass over a corpus that no longer contains the file that broke. A floor
  // cannot catch that, so the scan is pinned to the whole set, recomputed here
  // from a listing the pathspec cannot narrow: every tracked path, filtered by
  // extension in JS.
  it("scans every tracked code file", () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    })
      .split("\0")
      .filter((path) => {
        const ext = path.slice(path.lastIndexOf(".") + 1);
        return (SOURCE_EXTENSIONS as readonly string[]).includes(ext);
      })
      .sort();

    const { sources } = scan();
    expect(tracked.length).toBeGreaterThan(0);
    expect(sources).toEqual(tracked);
    // The equality above rebuilds the filter from the same constant the scan
    // reads, so it survives an edit to that list. These literals do not: the
    // file whose comments motivated the gate and the gate itself cannot leave
    // the scan while it passes.
    expect(sources).toContain("src-tauri/table-view-core/src/db/tls.rs");
    expect(sources).toContain("scripts/check-signature-refs.ts");
  });

  // Reason: the set above fixes which files are read, not how much of each one
  // is parsed — a state machine or regex change that quietly stopped matching
  // would keep every source and lose the references inside them. 20 sits below
  // what this scan reports on the branch that introduced it — vitest prints
  // the actual count when the assertion fails — with room for ordinary churn,
  // and far above what a broken parser leaves.
  it("verifies the references it reads out of the sources", () => {
    expect(scan().refsChecked).toBeGreaterThan(20);
  });

  // Reason: a green scan proves nothing about detection — the seeded fixture is
  // what proves the checker still reports each kind of breakage it claims to
  // cover. Remove any branch in `checkSignatureRefs` and an assertion here or
  // below goes red.
  it("reports every problem seeded into the fixture", () => {
    const report = checkSignatureRefs(fixtureRoot);
    expect(report.issues.map(formatIssue)).toEqual(SEEDED_ISSUES);
  });

  // Reason: the other half of the fixture is the references that must NOT be
  // reported — a checker that flags every reference would also pass the
  // assertion above, and so would one that never looked at the valid ones.
  it("verifies the fixture's valid references and leaves strings and external paths alone", () => {
    const report = checkSignatureRefs(fixtureRoot);
    expect(report.refsChecked).toBe(FIXTURE_REFS_CHECKED);
    const sources = report.issues.map((issue) => issue.source);
    expect(sources).not.toContain("40-string.ts");
    expect(sources).not.toContain("docs/g.md");
    expect(sources).not.toContain("src/a.ts");
  });
});
