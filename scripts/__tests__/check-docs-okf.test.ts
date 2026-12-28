import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { ScanOptions } from "../check-docs-okf";
import {
  ALLOWED_STATUS,
  BUNDLE_ROOTS,
  checkDocsOkf,
  countChars,
  countLines,
  EXCLUDED_PATHS,
  formatIssue,
  MAX_CHARS,
  MAX_LINES,
} from "../check-docs-okf";

// Purpose: hold the three documentation bundles to the OKF v0.2 layout the
// 2026-11-19 restructuring left them in — issue #2745.
//
// This file is the gate's only runner. `Frontend Tests (shard N/3)` runs
// `vitest run --shard`, `vite.config.ts`'s `test.exclude` does not exclude
// `scripts/`, and `Frontend Checks` turns a red shard into a red required
// check — so a dropped frontmatter fails the same lane a broken unit test
// does.
//
// Fixtures are throwaway git repositories under the OS temp dir, for the
// reason `scripts/__tests__/check-signature-refs.test.ts` gives: their
// contents are deliberately broken, and a seeded directory inside the tree
// would have to be excluded from the scan — an exclusion that then has to
// earn its line. The scan reads each through the same `git ls-files` call it
// uses on the real tree, with the bundle root moved to `b/`.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** The smallest bundle that satisfies all five rules. */
const CLEAN_BUNDLE: Record<string, string> = {
  "b/index.md": [
    "# B",
    "",
    "* [Concept](memory.md) - the root concept document",
    "* [Sub](sub/index.md) - a sub-index",
    "* [Changes](log.md) - dated entries",
    "",
  ].join("\n"),
  "b/log.md": [
    "# Directory Update Log",
    "",
    "## 2026-11-19",
    "* **Update**: newer",
    "",
    "## 2026-08-01",
    "* **Update**: older",
    "",
  ].join("\n"),
  "b/memory.md": [
    "---",
    "title: Concept",
    "type: Rule",
    "description: The root concept document.",
    "---",
    "",
    "# Concept",
    "",
    "body",
    "",
  ].join("\n"),
  "b/sub/index.md": [
    "# Sub",
    "",
    "* [Sub concept](memory.md) - a nested concept document",
    "",
  ].join("\n"),
  "b/sub/memory.md": [
    "---",
    "title: Sub concept",
    "type: Rule",
    "description: A nested concept document.",
    "status: stable",
    "tags: [layer:L1, topic:sub]",
    "---",
    "",
    "# Sub concept",
    "",
    "body",
    "",
  ].join("\n"),
};

/** Frontmatter block for `b/memory.md` with the given body lines. */
function frontmatter(...lines: string[]): string {
  return ["---", ...lines, "---", "", "# Concept", ""].join("\n");
}

const trees: string[] = [];

afterEach(() => {
  for (const tree of trees.splice(0))
    rmSync(tree, { recursive: true, force: true });
});

/**
 * Seeds `CLEAN_BUNDLE` with `overrides` applied — a `null` deletes the
 * file — into a fresh git repository and returns its root.
 */
function seed(overrides: Record<string, string | null>): string {
  const root = mkdtempSync(join(tmpdir(), "check-docs-okf-"));
  trees.push(root);
  const files: Record<string, string | null> = {
    ...CLEAN_BUNDLE,
    ...overrides,
  };
  for (const [relative, body] of Object.entries(files)) {
    if (body === null) continue;
    const absolute = resolve(root, relative);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, body, "utf8");
  }
  execFileSync("git", ["init", "-q"], { cwd: root });
  execFileSync("git", ["add", "-A"], { cwd: root });
  return root;
}

/** Issues of a fixture scan, formatted, in report order. */
function scanFixture(
  overrides: Record<string, string | null>,
  options: Omit<ScanOptions, "bundleRoots"> = {},
): string[] {
  const root = seed(overrides);
  return checkDocsOkf(root, { bundleRoots: ["b"], ...options }).issues.map(
    formatIssue,
  );
}

describe("docs OKF gate", () => {
  it("finds no OKF problem in the repository", () => {
    const report = checkDocsOkf(repoRoot);
    expect(report.issues.map(formatIssue)).toEqual([]);
  });

  // Reason: an enumeration that quietly shrank would make the assertion above
  // pass over a corpus that no longer contains the file that broke. A floor
  // cannot catch that, so the scan is pinned to the whole set, recomputed
  // here from a listing the pathspec cannot narrow: every tracked path,
  // filtered in JS.
  it("scans every tracked markdown inside the bundles", () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    })
      .split("\0")
      .filter((path) => path.toLowerCase().endsWith(".md"))
      .filter((path) =>
        BUNDLE_ROOTS.some(
          (root) => path === root || path.startsWith(`${root}/`),
        ),
      )
      .filter(
        (path) => !EXCLUDED_PATHS.some((entry) => entry.pattern.test(path)),
      )
      .sort();

    const { sources } = checkDocsOkf(repoRoot);
    expect(tracked.length).toBeGreaterThan(0);
    expect(sources).toEqual(tracked);
    // The equality above rebuilds the filter from the same constants the scan
    // reads, so it survives an edit to either list. These literals do not:
    // one file per bundle cannot leave the scan while it passes.
    expect(sources).toContain("memory/memory.md");
    expect(sources).toContain(".agents/index.md");
    expect(sources).toContain("docs/README.md");
  });

  // Reason: an exclusion that filters nothing makes the scan look narrower
  // than it is, and the next reader trusts it. Each entry has to hide real
  // files and real issues.
  it.each([...EXCLUDED_PATHS])(
    "exclusion $pattern hides files that would otherwise fail",
    (excluded) => {
      const withAll = checkDocsOkf(repoRoot);
      const without = checkDocsOkf(repoRoot, {
        excluded: EXCLUDED_PATHS.filter((entry) => entry !== excluded),
      });
      expect(withAll.sources.length).toBeGreaterThan(0);
      expect(without.sources.length).toBeGreaterThan(withAll.sources.length);
      expect(without.issues.length).toBeGreaterThan(withAll.issues.length);
    },
  );
});

describe("rule 1: frontmatter", () => {
  it("passes a concept document whose frontmatter satisfies the rule", () => {
    expect(scanFixture({})).toEqual([]);
  });

  it("fails a concept document with no frontmatter", () => {
    expect(scanFixture({ "b/memory.md": "# Concept\n\nbody\n" })).toEqual([
      "b/memory.md:1 [frontmatter] missing frontmatter",
    ]);
  });

  it("fails a frontmatter that is never closed", () => {
    expect(
      scanFixture({ "b/memory.md": "---\ntitle: Concept\n\n# Concept\n" }),
    ).toEqual([
      "b/memory.md:1 [frontmatter] frontmatter is not closed by a --- line",
    ]);
  });

  it("fails a frontmatter that is not YAML", () => {
    const issues = scanFixture({
      "b/memory.md": "---\ntitle: [unclosed\ntype: Rule\n---\n# Concept\n",
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(
      /^b\/memory\.md:1 \[frontmatter\] frontmatter is not valid YAML: .+/,
    );
  });

  it("fails a frontmatter that is a list rather than a mapping", () => {
    expect(
      scanFixture({ "b/memory.md": "---\n- title\n- type\n---\n# Concept\n" }),
    ).toEqual(["b/memory.md:1 [frontmatter] frontmatter is not a mapping"]);
  });

  it.each(["type", "description"])("fails when %s is absent", (key) => {
    const lines = [
      "title: Concept",
      "type: Rule",
      "description: A doc.",
    ].filter((line) => !line.startsWith(`${key}:`));
    expect(scanFixture({ "b/memory.md": frontmatter(...lines) })).toEqual([
      `b/memory.md:1 [frontmatter] ${key} is missing`,
    ]);
  });

  it.each(["type", "description"])("fails when %s is empty", (key) => {
    const lines = ["title: Concept", "type: Rule", "description: A doc."].map(
      (line) => (line.startsWith(`${key}:`) ? `${key}:   ` : line),
    );
    expect(scanFixture({ "b/memory.md": frontmatter(...lines) })).toEqual([
      `b/memory.md:${lines.findIndex((l) => l.startsWith(`${key}:`)) + 2} [frontmatter] ${key} is not a non-empty string`,
    ]);
  });

  it("fails a status outside the OKF vocabulary and points at its line", () => {
    expect(
      scanFixture({
        "b/memory.md": frontmatter(
          "title: Concept",
          "type: Rule",
          "description: A doc.",
          "status: decisions locked 2026-07-17",
        ),
      }),
    ).toEqual([
      `b/memory.md:5 [frontmatter] status "decisions locked 2026-07-17" is not one of ${ALLOWED_STATUS.join(", ")}`,
    ]);
  });

  it.each([...ALLOWED_STATUS])("passes status %s", (status) => {
    expect(
      scanFixture({
        "b/memory.md": frontmatter(
          "title: Concept",
          "type: Rule",
          "description: A doc.",
          `status: ${status}`,
        ),
      }),
    ).toEqual([]);
  });

  it("fails tags that is not a list of strings", () => {
    expect(
      scanFixture({
        "b/memory.md": frontmatter(
          "title: Concept",
          "type: Rule",
          "description: A doc.",
          "tags: layer:L1",
        ),
      }),
    ).toEqual(["b/memory.md:5 [frontmatter] tags is not a list of strings"]);
  });
});

describe("rule 2: index.md", () => {
  it("passes an index whose items are `* [title](path) - description` and which lists everything", () => {
    expect(scanFixture({})).toEqual([]);
  });

  it("passes a bundle root index that carries only okf_version", () => {
    expect(
      scanFixture({
        "b/index.md": `---\nokf_version: "0.2"\n---\n\n${CLEAN_BUNDLE["b/index.md"] ?? ""}`,
      }),
    ).toEqual([]);
  });

  // Reason: the key check reads the lines between the delimiters only — a
  // body line shaped like `Note: text` is prose, not a frontmatter key.
  it("does not read a body line that looks like a key as frontmatter", () => {
    expect(
      scanFixture({
        "b/index.md": `---\nokf_version: "0.2"\n---\n\n# B\n\nNote: not a key.\n\n${CLEAN_BUNDLE["b/index.md"] ?? ""}`,
      }),
    ).toEqual([]);
  });

  it.each([
    ["dash bullet", "- [Concept](memory.md) - the root concept document"],
    [
      "colon instead of dash",
      "* [Concept](memory.md): the root concept document",
    ],
    ["no description", "* [Concept](memory.md)"],
    ["numbered item", "1. [Concept](memory.md) - the root concept document"],
  ])("fails an index item written as %s", (_name, item) => {
    expect(
      scanFixture({
        "b/index.md": ["# B", "", item, ""].join("\n"),
      }),
    ).toContain(
      "b/index.md:3 [index] index item is not `* [title](path) - description`",
    );
  });

  it("fails a sub-index that carries frontmatter", () => {
    expect(
      scanFixture({
        "b/sub/index.md":
          "---\ntitle: Sub\n---\n\n# Sub\n\n* [Sub concept](memory.md) - a nested concept document\n",
      }),
    ).toContain("b/sub/index.md:1 [index] index.md carries frontmatter");
  });

  it("fails a bundle root index whose frontmatter key is not okf_version", () => {
    const issues = scanFixture({
      "b/index.md":
        '---\ntitle: B\nokf_version: "0.2"\n---\n\n# B\n\n* [Concept](memory.md) - the root concept document\n',
    });
    expect(issues).toContain(
      'b/index.md:2 [index] index.md frontmatter key "title" is not okf_version',
    );
    expect(issues).not.toContain(
      'b/index.md:3 [index] index.md frontmatter key "okf_version" is not okf_version',
    );
  });

  it("fails a concept document the nearest index does not list", () => {
    expect(
      scanFixture({ "b/orphan.md": CLEAN_BUNDLE["b/memory.md"] ?? "" }),
    ).toEqual([
      "b/index.md [index] b/orphan.md is not listed in this index.md",
    ]);
  });

  it("fails a sub-index the index above it does not list", () => {
    expect(
      scanFixture({
        "b/index.md": [
          "# B",
          "",
          "* [Concept](memory.md) - the root concept document",
          "",
        ].join("\n"),
      }),
    ).toEqual([
      "b/index.md [index] b/sub/index.md is not listed in this index.md",
    ]);
  });

  it("reports a missing document against the index nearest to it", () => {
    expect(
      scanFixture({
        "b/sub/index.md": "# Sub\n\n",
      }),
    ).toEqual([
      "b/sub/index.md [index] b/sub/memory.md is not listed in this index.md",
    ]);
  });

  it("reports a bundle with no root index once, not per file", () => {
    expect(scanFixture({ "b/index.md": null })).toEqual([
      "b/index.md [index] bundle root has no index.md",
    ]);
  });

  it("follows a root-absolute link as a listing", () => {
    expect(
      scanFixture({
        "b/index.md":
          "# B\n\n* [Concept](/b/memory.md) - the root concept document\n* [Sub](/b/sub/index.md) - a sub-index\n",
      }),
    ).toEqual([]);
  });

  it("does not require log.md to be listed", () => {
    expect(
      scanFixture({
        "b/index.md": [
          "# B",
          "",
          "* [Concept](memory.md) - the root concept document",
          "* [Sub](sub/index.md) - a sub-index",
          "",
        ].join("\n"),
      }),
    ).toEqual([]);
  });
});

describe("rule 3: log.md", () => {
  it("passes dates in newest-first order", () => {
    expect(scanFixture({})).toEqual([]);
  });

  it("fails a date heading that is not `## YYYY-MM-DD`", () => {
    expect(
      scanFixture({
        "b/log.md": "# Directory Update Log\n\n## November 2026\n* entry\n",
      }),
    ).toEqual([
      "b/log.md:3 [log] log heading is not `## YYYY-MM-DD`: ## November 2026",
    ]);
  });

  it("fails dates that run oldest-first", () => {
    expect(
      scanFixture({
        "b/log.md":
          "# Directory Update Log\n\n## 2026-08-01\n* older\n\n## 2026-11-19\n* newer\n",
      }),
    ).toEqual([
      "b/log.md:6 [log] log dates are not newest-first: 2026-11-19 follows 2026-08-01",
    ]);
  });
});

describe("rule 4: size", () => {
  // Valid frontmatter the size fixtures sit under, so a size case fails on
  // size alone. The caps are measured on the whole file, frontmatter included.
  const HEAD = "---\ntitle: Concept\ntype: Rule\ndescription: A doc.\n---\n\n";

  /** A concept document of exactly `totalLines` lines and `totalChars` code points. */
  function sizedDoc(totalLines: number, totalChars: number): string {
    const lines = totalLines - countLines(HEAD);
    const chars = totalChars - countChars(HEAD);
    const lastLine = chars - 2 * (lines - 1) - 1;
    expect(lastLine).toBeGreaterThanOrEqual(0);
    return `${HEAD}${"x\n".repeat(lines - 1)}${"x".repeat(lastLine)}\n`;
  }

  it("passes a concept document at exactly both caps", () => {
    const doc = sizedDoc(MAX_LINES, MAX_CHARS);
    expect(countLines(doc)).toBe(MAX_LINES);
    expect(countChars(doc)).toBe(MAX_CHARS);
    expect(scanFixture({ "b/memory.md": doc })).toEqual([]);
  });

  it("fails a concept document one line over the cap", () => {
    expect(
      scanFixture({ "b/memory.md": sizedDoc(MAX_LINES + 1, MAX_CHARS) }),
    ).toEqual([`b/memory.md [size] ${MAX_LINES + 1} lines > ${MAX_LINES}`]);
  });

  it("fails a concept document one code point over the cap", () => {
    expect(
      scanFixture({ "b/memory.md": sizedDoc(MAX_LINES, MAX_CHARS + 1) }),
    ).toEqual([`b/memory.md [size] ${MAX_CHARS + 1} chars > ${MAX_CHARS}`]);
  });

  // Reason: `wc -l` counts newlines, so a 271st line without a trailing
  // newline reads as 270. The deleted shell gate counted that line and had a
  // test for it; this keeps the guard.
  it("counts a last line that has no trailing newline", () => {
    const doc = `${HEAD}${"x\n".repeat(MAX_LINES - countLines(HEAD))}x`;
    expect(countLines(doc)).toBe(MAX_LINES + 1);
    expect(scanFixture({ "b/memory.md": doc })).toEqual([
      `b/memory.md [size] ${MAX_LINES + 1} lines > ${MAX_LINES}`,
    ]);
  });

  // Reason: this repository's prose is Korean, three bytes per code point in
  // UTF-8. The body below is 6,001 code points and 18,001 bytes — inside the
  // cap in code points, far outside it in bytes. Measuring bytes would make
  // this the only case that goes red.
  it("counts code points, not bytes", () => {
    const body = `${"가".repeat(6_000)}\n`;
    expect(Buffer.byteLength(body, "utf8")).toBe(18_001);
    expect(countChars(body)).toBe(6_001);
    expect(scanFixture({ "b/memory.md": `${HEAD}${body}` })).toEqual([]);
  });

  it("does not size index.md or log.md", () => {
    const long = `${"x\n".repeat(MAX_LINES + 1)}`;
    expect(
      scanFixture({
        "b/index.md": `${CLEAN_BUNDLE["b/index.md"] ?? ""}${long}`,
        "b/log.md": `${CLEAN_BUNDLE["b/log.md"] ?? ""}${long}`,
      }),
    ).toEqual([]);
  });
});

describe("rule 5: reserved file names", () => {
  // Both fixtures sit under `b/sub/` with its `index.md` removed: on a
  // case-insensitive file system `b/INDEX.md` would land on `b/index.md`.
  it("fails INDEX.md, a name that differs from index.md only in case", () => {
    expect(
      scanFixture({
        "b/sub/index.md": null,
        "b/sub/INDEX.md": "# Sub\n\n",
      }),
    ).toEqual([
      "b/sub/INDEX.md [reserved-name] INDEX.md differs from index.md only in case",
      "b/sub/INDEX.md:1 [frontmatter] missing frontmatter",
      "b/index.md [index] b/sub/INDEX.md is not listed in this index.md",
      "b/index.md [index] b/sub/memory.md is not listed in this index.md",
    ]);
  });

  it("fails Log.md, a name that differs from log.md only in case", () => {
    expect(
      scanFixture({
        "b/sub/Log.md": "# Directory Update Log\n\n## 2026-11-19\n",
      }),
    ).toEqual([
      "b/sub/Log.md [reserved-name] Log.md differs from log.md only in case",
      "b/sub/Log.md:1 [frontmatter] missing frontmatter",
      "b/sub/index.md [index] b/sub/Log.md is not listed in this index.md",
    ]);
  });
});
