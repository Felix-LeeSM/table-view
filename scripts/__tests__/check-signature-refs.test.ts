import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import { collectSources as collectOkfSources } from "../check-docs-okf";
import {
  checkSignatureRefs,
  formatIssue,
  LINE_REFERENCE,
  LINE_REFERENCE_PATTERN,
  PATH_BODY,
  SOURCE_EXTENSIONS,
} from "../check-signature-refs";

// Purpose: block line-number references in code comments and in documents, and
// verify that every signature reference resolves — issues #2744 and #2746.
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
//
// The ban pattern is one ERE line in `scripts/line-ref-pattern.txt`, read by
// the RegExp here and by `grep -E -f` in both workflows. The `grep` the
// agreement test spawns is the one at a fixed path: BSD on this developer's
// machine, GNU on the runner, and the same binary the shell step uses there.
// A `grep` earlier on the PATH may be something else (ugrep here), which
// differs from both on an empty pattern line.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const patternFile = join(repoRoot, "scripts/line-ref-pattern.txt");
const GREP = "/usr/bin/grep";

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
    "// `src/a.ts#export function alpha` resolves; bare src/a.ts#beta, which resolves too.",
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
    'echo "src/a.ts:1"   # inline src/a.ts#gamma, which is stale',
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
  // Every bare token in the fixture ends at a delimiter (the comma), which is
  // the notation a bare reference has to use since the loose rule below.
  "70-rust.rs": [
    "/// Doc comment — bare src/a.ts#beta, which resolves; the lifetimes below must not open a string.",
    "fn f<'a>(x: &'a str) {}",
    "fn main() {",
    '    let r = r#"a\\"#; // src/a.ts:2',
    '    let life: &\'static str = "src/a.ts:1"; // trailing src/a.ts:3',
    "}",
    "",
  ].join("\n"),
  // Form 1 of the #2746 review blind spots: a Rust block comment nested in
  // another block. The inner `*/` must not end the outer comment.
  "80-nested.rs": [
    "/* /* outer comment",
    " */ still inside: src/a.ts:1",
    " */",
    "fn main() {}",
    "",
  ].join("\n"),
  // Form 2: an apostrophe in JSX text must not open a string that swallows the
  // trailing comment. The real single-quoted string on the last line must
  // still be a string — its reference is data, the one after `//` is a pointer.
  "81-jsx.tsx": [
    "export const W = () => (",
    "  <p>Don't // src/a.ts:1</p>",
    ");",
    "export const s = 'src/a.ts:2'; // src/a.ts:3",
    "",
  ].join("\n"),
  // Form 3: a quoted `#` in the YAML family is not a comment start, and an
  // apostrophe in a plain scalar is not a string opener.
  "82-hash.yml": [
    "# 82-hash.yml",
    'key: "a #b src/a.ts:1"',
    "other: it's fine # src/a.ts:2",
    "",
  ].join("\n"),
  // Form 4: a line number that continues the previous comment line's path.
  // Line 6 has a path in the previous *comment* line (line 4) but a code line
  // in between, so it is not a continuation; line 4's own previous line has no
  // path. The `word:NNN` spelling on line 8 is the third shape from the issue.
  "83-continuation.ts": [
    "// 83-continuation.ts",
    "// wrapped: src/a.ts",
    "// :153",
    "// :50-66",
    'const s = "src/a.ts";',
    "// :7",
    "// see src-tauri/table-view-core/src/db/persistence.rs",
    "// persistence:48",
    "",
  ].join("\n"),
  // Form 5: a bare signature with whitespace. Its first word resolves, so the
  // old reader passed it; the code span and the comma-delimited bare token are
  // the two notations that stay legal.
  "84-bare.ts": [
    "// 84-bare.ts",
    "// see src/a.ts#export function gammaThatDoesNotExist — the first word resolves.",
    "// `src/a.ts#export function alpha` is a code span and resolves.",
    "// bare src/a.ts#beta, and the comma ends it.",
    "",
  ].join("\n"),
  // Documents: inline code and link targets are read, prose and fences are not.
  // Links resolve against the document's directory, or from the root with a
  // leading slash, so `/docs/g.md` and `../w/memory.md` both land.
  "memory/w/memory.md": [
    "# W",
    "",
    "A span with a line ref `src/a.ts:1` is banned.",
    "A stale span `src/a.ts#export function missing` is reported.",
    "A good anchor `docs/g.md#heading-one` resolves; [a link](/docs/g.md#no-such-heading) does not.",
    "A link with a line ref [old](/src/a.ts#L5) is banned; a good link [ok](/docs/g.md#heading-one) resolves.",
    "Bare src/a.ts:9 in prose is outside this gate — only inline code and link targets are read.",
    "",
    "```ts",
    "// src/a.ts:2 inside a fence is not read",
    "```",
    "",
    "A relative link [rel](../w/memory.md#w) resolves.",
    "",
  ].join("\n"),
  // The two entry files sit outside the bundles and are scanned anyway.
  "AGENTS.md": [
    "# Agents",
    "",
    "See `src/a.ts:9` — banned even in an entry file.",
    "",
  ].join("\n"),
  "CLAUDE.md": ["# Claude", ""].join("\n"),
  // Excluded by `check-docs-okf.ts` (frozen history, ADR body) or outside the
  // bundles (root readme): a reference in them is not this gate's to report.
  "docs/archives/a.md": ["Frozen history with src/a.ts:1 — not read.", ""].join(
    "\n",
  ),
  "docs/decisions/0001-x/memory.md": [
    "ADR body with src/a.ts:1 — not read.",
    "",
  ].join("\n"),
  "README.md": ["Root readme with src/a.ts:1 — outside the bundles.", ""].join(
    "\n",
  ),
  "docs/g.md": ["# Heading One", ""].join("\n"),
  "src/a.ts": ["export function alpha() {}", "export const beta = 1;", ""].join(
    "\n",
  ),
};

// Every issue seeded into the fixture, in scan order (code sources sorted,
// then documents sorted). Line numbers are part of the assertion because a
// checker that reports the wrong line sends a reader to the wrong place;
// editing the fixture means editing this list.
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
  "80-nested.rs:2 -> src/a.ts:1 :: line-number reference",
  "81-jsx.tsx:2 -> src/a.ts:1 :: line-number reference",
  "81-jsx.tsx:4 -> src/a.ts:3 :: line-number reference",
  "82-hash.yml:3 -> src/a.ts:2 :: line-number reference",
  "83-continuation.ts:3 -> src/a.ts:153 :: line-number reference",
  "83-continuation.ts:8 -> src-tauri/table-view-core/src/db/persistence.rs:48 :: line-number reference",
  "84-bare.ts:2 -> src/a.ts#export :: signature with whitespace outside a code span",
  "AGENTS.md:3 -> src/a.ts:9 :: line-number reference",
  "memory/w/memory.md:3 -> src/a.ts:1 :: line-number reference",
  'memory/w/memory.md:4 -> src/a.ts#export function missing :: missing signature "export function missing" in src/a.ts',
  "memory/w/memory.md:5 -> docs/g.md#no-such-heading :: missing anchor #no-such-heading in docs/g.md",
  "memory/w/memory.md:6 -> /src/a.ts#L5 :: line-number reference",
];

// The fixture's references that resolve or are verified against a tracked
// target: the stale file's two good spans, its bare token, its good anchor and
// the two that fail, the shell file's bare token (counted even though it
// fails), the Rust doc comment's bare token, the bare file's code span and
// comma-delimited token, and the document's stale span, good span, two links
// to tracked targets and its relative self-link. Counting keeps a verifier
// that quietly stopped looking from passing on an empty corpus.
const FIXTURE_REFS_CHECKED = 14;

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

/** Steps (`name` · `if:` · `run:` · `env`) of one job in one workflow. */
function workflowSteps(
  path: string,
  job: string,
): {
  name?: string;
  if?: string;
  run?: string;
  env?: Record<string, string>;
}[] {
  const workflow = parseYaml(readFileSync(join(repoRoot, path), "utf8")) as {
    jobs: Record<
      string,
      {
        steps: {
          name?: string;
          if?: string;
          run?: string;
          env?: Record<string, string>;
        }[];
      }
    >;
  };
  return workflow.jobs[job]?.steps ?? [];
}

describe("signature reference gate", () => {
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

  // Reason: the document half is enumerated by `check-docs-okf.ts`'s bundle
  // roots and exclusions, not by a second list here — the same markdown the
  // size gate reads is the markdown this gate reads, plus the two entry files.
  // The equality is rebuilt from that checker's own collector, so an exclusion
  // added there (another frozen directory, say) leaves this gate aligned. The
  // literals pin the files #2746 exists for.
  it("scans every tracked document in the bundles and the two entry files", () => {
    const tracked = new Set(
      execFileSync("git", ["ls-files", "-z"], {
        cwd: repoRoot,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
      }).split("\0"),
    );
    const expected = [...collectOkfSources(repoRoot), "AGENTS.md", "CLAUDE.md"]
      .filter((path) => tracked.has(path))
      .sort();

    const { documents } = scan();
    expect(documents).toEqual(expected);
    expect(documents).toContain("memory/workflow/documentation/memory.md");
    expect(documents).toContain(".agents/prompts/issue-implement.md");
    expect(documents).toContain("AGENTS.md");
    expect(documents).toContain("CLAUDE.md");
  });

  // Reason: the set above fixes which files are read, not how much of each one
  // is parsed — a state machine or regex change that quietly stopped matching
  // would keep every source and lose the references inside them. The floor is
  // above what the code half alone reports, so a document half that quietly
  // stopped verifying fails here as well; vitest prints the actual count when
  // the assertion fails.
  it("verifies the references it reads out of the sources and the documents", () => {
    expect(scan().refsChecked).toBeGreaterThan(40);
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
  it("verifies the fixture's valid references and leaves strings, external paths, fences, prose and excluded documents alone", () => {
    const report = checkSignatureRefs(fixtureRoot);
    expect(report.refsChecked).toBe(FIXTURE_REFS_CHECKED);
    const sources = report.issues.map((issue) => issue.source);
    expect(sources).not.toContain("40-string.ts");
    expect(sources).not.toContain("docs/g.md");
    expect(sources).not.toContain("src/a.ts");
    expect(sources).not.toContain("CLAUDE.md");
    expect(sources).not.toContain("docs/archives/a.md");
    expect(sources).not.toContain("docs/decisions/0001-x/memory.md");
    expect(sources).not.toContain("README.md");
  });

  // The five blind spots the #2748 round-1 review reproduced (#2746, "검사기가
  // 못 보는 줄 번호 참조 형태 다섯 가지"). Each `it` is a window on one form's
  // fixture file and asserts that file's whole issue list, so the entries the
  // checker must NOT report are pinned too. Each went red against the checker
  // before the fix for that form: forms 1, 2, 4 and 5 reported nothing for the
  // file, and form 3 reported the string literal on line 2 as a comment.
  it("form 1: a Rust block comment nested in another block stays comment text", () => {
    const issues = checkSignatureRefs(fixtureRoot).issues.map(formatIssue);
    expect(issues.filter((issue) => issue.startsWith("80-nested.rs:"))).toEqual(
      ["80-nested.rs:2 -> src/a.ts:1 :: line-number reference"],
    );
  });

  it("form 2: an apostrophe in JSX text does not open a string that swallows the trailing comment", () => {
    const issues = checkSignatureRefs(fixtureRoot).issues.map(formatIssue);
    expect(issues.filter((issue) => issue.startsWith("81-jsx.tsx:"))).toEqual([
      "81-jsx.tsx:2 -> src/a.ts:1 :: line-number reference",
      "81-jsx.tsx:4 -> src/a.ts:3 :: line-number reference",
    ]);
  });

  it("form 3: a quoted `#` in the YAML family is not a comment start, and an apostrophe is not a string opener", () => {
    const issues = checkSignatureRefs(fixtureRoot).issues.map(formatIssue);
    expect(issues.filter((issue) => issue.startsWith("82-hash.yml:"))).toEqual([
      "82-hash.yml:3 -> src/a.ts:2 :: line-number reference",
    ]);
  });

  it("form 4: a line number that continues the previous comment line's path is a line-number reference", () => {
    const issues = checkSignatureRefs(fixtureRoot).issues.map(formatIssue);
    expect(
      issues.filter((issue) => issue.startsWith("83-continuation.ts:")),
    ).toEqual([
      "83-continuation.ts:3 -> src/a.ts:153 :: line-number reference",
      "83-continuation.ts:8 -> src-tauri/table-view-core/src/db/persistence.rs:48 :: line-number reference",
    ]);
  });

  it("form 5: a bare signature with whitespace is reported, not read as its first word", () => {
    const issues = checkSignatureRefs(fixtureRoot).issues.map(formatIssue);
    expect(issues.filter((issue) => issue.startsWith("84-bare.ts:"))).toEqual([
      "84-bare.ts:2 -> src/a.ts#export :: signature with whitespace outside a code span",
    ]);
  });
});

// The ban pattern is one ERE line, and three engines read it: the RegExp the
// checker applies to comments and documents, and `grep -E -f` in the two
// workflows. A file with a second line would be one regex in TypeScript and
// two OR'd patterns in grep; an empty line would make grep match everything.
describe("line-reference ban pattern", () => {
  it("is exactly one line in scripts/line-ref-pattern.txt, and the checker's RegExp is that line", () => {
    const raw = readFileSync(patternFile, "utf8");
    expect(raw.trim()).not.toBe("");
    expect(raw.trim()).not.toContain("\n");
    expect(LINE_REFERENCE_PATTERN).toBe(raw.trim());
    expect(LINE_REFERENCE.source).toBe(raw.trim());
    expect(LINE_REFERENCE.global).toBe(true);
    // The path part is spelled once in the checker for the signature patterns
    // and once in the file for the ban; this pins the two spellings together.
    expect(LINE_REFERENCE_PATTERN).toBe(`${PATH_BODY}(:[0-9]+|#L[0-9]+)`);
  });

  // Reason: one pattern, two regex engines. ERE and JavaScript agree on this
  // grammar, and the fixture includes the edges where they could part — a
  // brace in the path, a permalink whose `#L` is the banned part, a `#heading`
  // on a `.md` that is not. The expected list is pinned so two engines being
  // wrong the same way cannot pass.
  it("flags the same lines in grep -E -f and in the RegExp", () => {
    const lines = [
      "src/x.rs:12",
      "src/y.ts#L7",
      "src/x.rs#fn load_tls_config",
      "plain text",
      "foo.md#L3",
      "src/{x}.yml#L1",
      "docs/a.md#heading",
      "v1.2.3 and 10:00",
      "localhost:3000",
      "https://github.com/o/r/blob/abc/src/a.ts#L10-L20",
    ];
    const expected = [1, 2, 5, 6, 10];

    const run = spawnSync(GREP, ["-n", "-E", "-f", patternFile], {
      input: `${lines.join("\n")}\n`,
      encoding: "utf8",
    });
    expect([0, 1]).toContain(run.status);
    const grepHits = (run.stdout ?? "")
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => Number(line.split(":", 1)[0]));
    const regexpHits = lines.flatMap((line, index) =>
      line.match(LINE_REFERENCE) ? [index + 1] : [],
    );
    expect(grepHits).toEqual(expected);
    expect(regexpHits).toEqual(expected);
  });

  // The step as `ci.yml` runs it: its `run:` with the body in the environment.
  // #2746's acceptance criterion — the step rejects both banned notations and
  // passes the signature notation — executed, not read off the YAML. A missing
  // body is "nothing to check", the same reading the sibling steps give.
  it("PR Body Contract's step rejects both line-number notations and passes a signature reference", () => {
    const steps = workflowSteps(".github/workflows/ci.yml", "pr-body");
    const step = steps.find(
      (s) => s.name === "PR body carries no line-number reference",
    );
    expect(step).toBeDefined();
    const run = (body: string, cwd = repoRoot) =>
      spawnSync("bash", ["-c", step?.run ?? ""], {
        cwd,
        encoding: "utf8",
        env: { ...process.env, BODY: body },
      });
    expect(run("see src/x.rs:12 and src/y.ts#L7").status).toBe(1);
    expect(run("see src/x.rs#fn load_tls_config").status).toBe(0);
    expect(run("").status).toBe(0);
    // The pattern file missing is not "no match": run from a tree without it,
    // the step must go red, and say so, rather than pass a body it could not
    // check.
    const bare = mkdtempSync(join(tmpdir(), "line-ref-step-"));
    try {
      const missing = run("anything at all", bare);
      expect(missing.status).toBe(1);
      expect(missing.stdout).toContain("line-ref-pattern.txt");
    } finally {
      rmSync(bare, { recursive: true, force: true });
    }
  });

  it("PR Body Contract takes the body from env and reads the pattern file after Checkout", () => {
    const steps = workflowSteps(".github/workflows/ci.yml", "pr-body");
    const names = steps.map((s) => s.name);
    const at = names.indexOf("PR body carries no line-number reference");
    expect(at).toBeGreaterThan(names.indexOf("Checkout"));
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Actions 식 표기 그대로
    expect(steps[at]?.env?.BODY).toBe("${{ github.event.pull_request.body }}");
    expect(steps[at]?.run).toMatch(
      /grep -n -E -f scripts\/line-ref-pattern\.txt/,
    );
  });

  // Reason: review-gate's scorecard step reads a file out of the tree, so it
  // depends on `Checkout`, which sits after the step that exits 1 on purpose —
  // the trap `check-review-size-cap.test.ts` pins for the size cap applies
  // here unchanged. The guard-then-call order is the same discipline: an empty
  // or missing pattern file is a check that cannot run, not a clean scorecard.
  it("review-gate greps the pattern file over scorecards under always(), after Stop at review round 3, guard before call", () => {
    const steps = workflowSteps(
      ".github/workflows/review-gate.yml",
      "review-gate",
    );
    const names = steps.map((s) => s.name);
    const at = names.indexOf("Scorecard carries no line-number reference");
    expect(at).toBeGreaterThanOrEqual(0);
    expect(at).toBeGreaterThan(names.indexOf("Checkout"));
    expect(at).toBeGreaterThan(names.indexOf("Stop at review round 3"));
    expect(steps[at]?.if ?? "").toContain("always()");
    const lines = (steps[at]?.run ?? "").split("\n");
    const guard = lines.findIndex((l) =>
      /-s\s+\S*scripts\/line-ref-pattern\.txt/.test(l),
    );
    const call = lines.findIndex((l) =>
      l.includes("grep -n -E -f scripts/line-ref-pattern.txt"),
    );
    expect(call).toBeGreaterThanOrEqual(0);
    expect(guard).toBeGreaterThanOrEqual(0);
    expect(guard).toBeLessThan(call);
  });
});
