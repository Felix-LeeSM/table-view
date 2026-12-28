/**
 * OKF v0.2 conformance checker for the three documentation bundles
 * (issue #2745).
 *
 * The 2026-11-19 restructuring moved `memory/`, `.agents/` and `docs/` onto
 * the OKF layout — frontmatter on every concept document, an `index.md`
 * listing what sits beside it, a `log.md` of dated entries — and nothing has
 * held that state since. The next edit that drops a frontmatter, grows a
 * document past the cap, or adds a file without listing it would pass every
 * gate. This checker is that gate.
 *
 * Five rules, each an error:
 *   1. frontmatter — a concept document (any `.md` that is neither
 *      `index.md` nor `log.md`) opens with YAML frontmatter; `type` and
 *      `description` are non-empty strings, `status` is one of `draft` ·
 *      `stable` · `deprecated` when present, `tags` is a list of strings when
 *      present. `title` is optional because the index entry already carries
 *      one.
 *   2. index.md — no frontmatter (the bundle root's `okf_version` is the one
 *      exception), every list item is `* [title](path) - description`, and
 *      every concept document and sub-index in the bundle is listed in the
 *      nearest `index.md` at or above its directory.
 *   3. log.md — date headings are `## YYYY-MM-DD`, newest first.
 *   4. size — a concept document is at most 270 lines and 14,000 code points.
 *   5. reserved names — no file differs from `index.md` or `log.md` only in
 *      case; `INDEX.md` would sort as a concept document and no reader would
 *      open it as the index.
 *
 * Enumeration comes from `git ls-files` for the same reason as
 * `docs-links.ts#export function collectSources`: "every tracked markdown in
 * the bundles" needs no skip list for `node_modules` or sibling clones, and
 * if git is unavailable the call throws rather than scanning nothing and
 * reporting a green nobody earned. The pathspec is case-insensitive so rule 5
 * can see `INDEX.MD`.
 *
 * The cap in rule 4 replaces the shell doc-size gate from issue #2128, which
 * read the `memory.md` files under `memory/` alone and ran from
 * `PR Body Contract`. This checker needs `node_modules` for `yaml`, so it
 * rides `Frontend Checks` through `scripts/__tests__/check-docs-okf.test.ts`
 * (`pnpm docs:okf`) — the lane `docs:links` takes — and the shell gate was
 * deleted rather than left as a second owner of one rule.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { isExternalTarget, normalizeRepoPath, parseLinks } from "./docs-links";

export type OkfRule =
  | "frontmatter"
  | "index"
  | "log"
  | "size"
  | "reserved-name";

export interface OkfIssue {
  /** Repo-relative path of the file the issue is reported on. */
  path: string;
  /** 1-based line, or 0 when the issue is about the file as a whole. */
  line: number;
  rule: OkfRule;
  reason: string;
}

export interface OkfReport {
  sources: string[];
  issues: OkfIssue[];
}

export interface ExcludedPath {
  pattern: RegExp;
  reason: string;
}

export interface ScanOptions {
  bundleRoots?: readonly string[];
  excluded?: readonly ExcludedPath[];
}

/**
 * The OKF bundles: the documents agents read, per the 2026-11-19 design.
 *
 * What is not a bundle, and why: `.claude/` and `.github/` — the harness and
 * GitHub own their frontmatter keys; `AGENTS.md` and `CLAUDE.md` at any depth
 * — the entry files every session loads verbatim; the root `README.md` and
 * `THIRD_PARTY_NOTICES.md` — a human introduction and a legal notice;
 * `tests/fixtures/docs-links/` — the link checker's fixed input.
 */
export const BUNDLE_ROOTS = ["memory", ".agents", "docs"] as const;

/**
 * Paths inside a bundle that the checker does not read, with the reason each
 * one is exempt. The test pins every entry to a real file it hides.
 */
export const EXCLUDED_PATHS: readonly ExcludedPath[] = [
  {
    pattern: /^docs\/archives(?:\/|$)/,
    reason: "frozen history; a record of what the repo used to say",
  },
  {
    pattern: /^docs\/decisions\/\d{4}-[^/]+\/memory\.md$/,
    reason:
      "ADR; only `status` and `superseded_by` may change after the first commit",
  },
] as const;

/** Cap for one concept document. Lines and code points, not bytes. */
export const MAX_LINES = 270;
export const MAX_CHARS = 14_000;

export const ALLOWED_STATUS = ["draft", "stable", "deprecated"] as const;

/** The only frontmatter key a bundle root `index.md` may carry. */
export const ROOT_INDEX_KEY = "okf_version";

/** File names OKF reserves; a file that differs from one only in case is rule 5. */
export const RESERVED_NAMES = ["index.md", "log.md"] as const;

/** The one list-item shape an `index.md` accepts. */
export const INDEX_ITEM = /^\* \[([^\]]+)\]\(([^)]+)\) - (.+)$/;

/** What counts as a list item and therefore has to match INDEX_ITEM. */
const LIST_ITEM = /^\s*(?:[-*+]|\d+\.)\s+\S/;

/** An H2 date heading in a `log.md`. */
const LOG_DATE_HEADING = /^## (\d{4}-\d{2}-\d{2})\s*$/;
const H2_HEADING = /^##\s+\S/;

function isUnder(path: string, dir: string): boolean {
  return path === dir || path.startsWith(`${dir}/`);
}

/** Every tracked markdown inside the bundles, repo-relative, sorted, exclusions applied. */
export function collectSources(
  root: string,
  bundleRoots: readonly string[] = BUNDLE_ROOTS,
  excluded: readonly ExcludedPath[] = EXCLUDED_PATHS,
): string[] {
  const listing = execFileSync(
    "git",
    ["ls-files", "-z", "--", ":(icase)*.md"],
    {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  return listing
    .split("\0")
    .filter((path) => path !== "")
    .map(normalizeRepoPath)
    .filter((path) => bundleRoots.some((dir) => isUnder(path, dir)))
    .filter((path) => !excluded.some((entry) => entry.pattern.test(path)))
    .sort();
}

type FrontmatterSplit =
  | { kind: "none" }
  | { kind: "unclosed"; bodyStart: number }
  | { kind: "closed"; yaml: string; lines: string[]; bodyStart: number };

/**
 * Splits YAML frontmatter off the top of a file. A leading `---` with no
 * closing `---` is reported as its own kind rather than folded into "none":
 * the author meant frontmatter, and "missing" would send them looking in the
 * wrong place.
 */
function splitFrontmatter(text: string): FrontmatterSplit {
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trimEnd() !== "---") return { kind: "none" };
  const end = lines.findIndex(
    (line, index) => index > 0 && line.trim() === "---",
  );
  if (end === -1) return { kind: "unclosed", bodyStart: lines.length };
  return {
    kind: "closed",
    yaml: lines.slice(1, end).join("\n"),
    lines,
    bodyStart: end + 1,
  };
}

/** Lines as `wc -l` counts them, except that a last line with no trailing newline still counts. */
export function countLines(text: string): number {
  if (text === "") return 0;
  let newlines = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "\n") newlines += 1;
  }
  return text.endsWith("\n") ? newlines : newlines + 1;
}

/** Code points, which is what `wc -m` reports under a UTF-8 locale. */
export function countChars(text: string): number {
  return [...text].length;
}

function yamlError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n", 1)[0] ?? message;
}

function checkReservedName(path: string, issues: OkfIssue[]): void {
  const base = posix.basename(path);
  const lower = base.toLowerCase();
  for (const reserved of RESERVED_NAMES) {
    if (lower === reserved && base !== reserved) {
      issues.push({
        path,
        line: 0,
        rule: "reserved-name",
        reason: `${base} differs from ${reserved} only in case`,
      });
    }
  }
}

function checkFrontmatter(
  path: string,
  text: string,
  issues: OkfIssue[],
): void {
  const fail = (reason: string, line = 1): void => {
    issues.push({ path, line, rule: "frontmatter", reason });
  };
  const split = splitFrontmatter(text);
  if (split.kind === "none") {
    fail("missing frontmatter");
    return;
  }
  if (split.kind === "unclosed") {
    fail("frontmatter is not closed by a --- line");
    return;
  }

  let data: unknown;
  try {
    data = parseYaml(split.yaml);
  } catch (error) {
    fail(`frontmatter is not valid YAML: ${yamlError(error)}`);
    return;
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail("frontmatter is not a mapping");
    return;
  }
  const record = data as Record<string, unknown>;
  const lineOf = (key: string): number => {
    const index = split.lines.findIndex((line) => line.startsWith(`${key}:`));
    return index === -1 ? 1 : index + 1;
  };

  for (const key of ["type", "description"]) {
    if (!(key in record)) {
      fail(`${key} is missing`);
      continue;
    }
    const value = record[key];
    if (typeof value !== "string" || value.trim() === "") {
      fail(`${key} is not a non-empty string`, lineOf(key));
    }
  }
  if ("status" in record) {
    const status = record.status;
    if (
      typeof status !== "string" ||
      !(ALLOWED_STATUS as readonly string[]).includes(status)
    ) {
      fail(
        `status ${JSON.stringify(status)} is not one of ${ALLOWED_STATUS.join(", ")}`,
        lineOf("status"),
      );
    }
  }
  if ("tags" in record) {
    const tags = record.tags;
    if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === "string")) {
      fail("tags is not a list of strings", lineOf("tags"));
    }
  }
}

/**
 * Repo-relative target of an index link, or null when the link is empty or
 * climbs out of the repository. Anchors and queries are dropped: an index
 * entry points at a file.
 */
function resolveIndexTarget(
  indexPath: string,
  rawTarget: string,
): string | null {
  const cut = rawTarget.search(/[?#]/);
  const pathPart = cut === -1 ? rawTarget : rawTarget.slice(0, cut);
  let decoded = pathPart;
  try {
    decoded = decodeURIComponent(pathPart);
  } catch {
    decoded = pathPart;
  }
  if (decoded === "") return null;
  const joined = decoded.startsWith("/")
    ? decoded.slice(1)
    : posix.join(posix.dirname(indexPath), decoded);
  const normalized = normalizeRepoPath(joined);
  return normalized.startsWith("../") ? null : normalized;
}

function checkIndex(
  path: string,
  text: string,
  bundleRoots: readonly string[],
  issues: OkfIssue[],
): Set<string> {
  const fail = (reason: string, line = 0): void => {
    issues.push({ path, line, rule: "index", reason });
  };
  const split = splitFrontmatter(text);
  if (split.kind !== "none") {
    const isRoot = bundleRoots.some((root) => path === `${root}/index.md`);
    if (split.kind === "unclosed") {
      fail("index.md frontmatter is not closed by a --- line", 1);
    } else if (!isRoot) {
      fail("index.md carries frontmatter", 1);
    } else {
      try {
        const data = parseYaml(split.yaml);
        const keys =
          data !== null && typeof data === "object" && !Array.isArray(data)
            ? Object.keys(data)
            : [];
        if (keys.length === 0) fail("index.md frontmatter is not a mapping", 1);
        // Only the lines between the delimiters: a body line such as
        // `Note: text` is not a frontmatter key.
        split.lines.slice(1, split.bodyStart - 1).forEach((line, offset) => {
          const key = /^([A-Za-z_][\w-]*):/.exec(line)?.[1];
          if (key !== undefined && key !== ROOT_INDEX_KEY) {
            fail(
              `index.md frontmatter key "${key}" is not ${ROOT_INDEX_KEY}`,
              offset + 2,
            );
          }
        });
      } catch (error) {
        fail(`index.md frontmatter is not valid YAML: ${yamlError(error)}`, 1);
      }
    }
  }

  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (index < split.bodyStart) return;
    if (!LIST_ITEM.test(line)) return;
    if (!INDEX_ITEM.test(line)) {
      fail("index item is not `* [title](path) - description`", index + 1);
    }
  });

  const targets = new Set<string>();
  for (const link of parseLinks(text)) {
    if (isExternalTarget(link.rawTarget)) continue;
    const target = resolveIndexTarget(path, link.rawTarget);
    if (target !== null) targets.add(target);
  }
  return targets;
}

function checkLog(path: string, text: string, issues: OkfIssue[]): void {
  let previous = "";
  text.split(/\r?\n/).forEach((line, index) => {
    if (!H2_HEADING.test(line)) return;
    const match = LOG_DATE_HEADING.exec(line);
    if (!match) {
      issues.push({
        path,
        line: index + 1,
        rule: "log",
        reason: `log heading is not \`## YYYY-MM-DD\`: ${line.trim()}`,
      });
      return;
    }
    const date = match[1] ?? "";
    if (previous !== "" && date > previous) {
      issues.push({
        path,
        line: index + 1,
        rule: "log",
        reason: `log dates are not newest-first: ${date} follows ${previous}`,
      });
    }
    previous = date;
  });
}

function checkSize(path: string, text: string, issues: OkfIssue[]): void {
  const lines = countLines(text);
  if (lines > MAX_LINES) {
    issues.push({
      path,
      line: 0,
      rule: "size",
      reason: `${lines} lines > ${MAX_LINES}`,
    });
  }
  const chars = countChars(text);
  if (chars > MAX_CHARS) {
    issues.push({
      path,
      line: 0,
      rule: "size",
      reason: `${chars} chars > ${MAX_CHARS}`,
    });
  }
}

/**
 * The nearest `index.md` at or above the file's directory, inside the
 * bundle. A sub-index is listed by the index above it, so the file itself is
 * skipped: `a/b/index.md` is looked for in `a/index.md`, not in itself. The
 * walk ends at the bundle root, whose `index.md` the caller has already
 * checked for, so every directory in the bundle resolves to some index.
 */
function nearestIndex(
  path: string,
  bundleRoot: string,
  indexSet: Set<string>,
): string {
  let dir = posix.dirname(path);
  for (;;) {
    const candidate = `${dir}/index.md`;
    if (candidate !== path && indexSet.has(candidate)) return candidate;
    if (dir === bundleRoot) return candidate;
    dir = posix.dirname(dir);
  }
}

function checkCoverage(
  sources: readonly string[],
  bundleRoots: readonly string[],
  indexSet: Set<string>,
  listed: ReadonlyMap<string, Set<string>>,
  issues: OkfIssue[],
): void {
  for (const root of bundleRoots) {
    const rootIndex = `${root}/index.md`;
    // Without a root index the whole bundle is unlisted; one issue says that,
    // and listing every file under it would only repeat the same cause.
    if (!indexSet.has(rootIndex)) {
      issues.push({
        path: rootIndex,
        line: 0,
        rule: "index",
        reason: "bundle root has no index.md",
      });
      continue;
    }
    for (const source of sources) {
      if (!isUnder(source, root) || source === rootIndex) continue;
      if (posix.basename(source) === "log.md") continue;
      const parent = nearestIndex(source, root, indexSet);
      if (!listed.get(parent)?.has(source)) {
        issues.push({
          path: parent,
          line: 0,
          rule: "index",
          reason: `${source} is not listed in this index.md`,
        });
      }
    }
  }
}

export function checkDocsOkf(
  root: string,
  options: ScanOptions = {},
): OkfReport {
  const bundleRoots = options.bundleRoots ?? BUNDLE_ROOTS;
  const excluded = options.excluded ?? EXCLUDED_PATHS;
  const sources = collectSources(root, bundleRoots, excluded);
  const indexSet = new Set(
    sources.filter((path) => posix.basename(path) === "index.md"),
  );
  const listed = new Map<string, Set<string>>();
  const issues: OkfIssue[] = [];

  for (const source of sources) {
    const text = readFileSync(resolve(root, source), "utf8");
    checkReservedName(source, issues);
    const base = posix.basename(source);
    if (base === "index.md") {
      listed.set(source, checkIndex(source, text, bundleRoots, issues));
    } else if (base === "log.md") {
      checkLog(source, text, issues);
    } else {
      checkFrontmatter(source, text, issues);
      checkSize(source, text, issues);
    }
  }
  checkCoverage(sources, bundleRoots, indexSet, listed, issues);

  return { sources, issues };
}

export function formatIssue(issue: OkfIssue): string {
  const at = issue.line === 0 ? issue.path : `${issue.path}:${issue.line}`;
  return `${at} [${issue.rule}] ${issue.reason}`;
}
