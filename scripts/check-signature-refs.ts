/**
 * Signature reference checker for code comments and documents
 * (issues #2744 and #2746).
 *
 * A comment or a document that points at another place in the code by line
 * number — a path followed by `:120`, or by `#L120` — rots silently: the file
 * changes and the pointer keeps reading as a fact. A signature reference
 * instead names a string that is byte-for-byte present in the target file,
 * written `<path>#<signature>` (`<path>#export function load`), so `grep -nF`
 * opens it, and the day the string disappears this gate goes red instead of
 * the pointer going stale.
 *
 * Two rules, both errors:
 *   - forbidden: a path followed by a line number. The pattern is one ERE line
 *                in `scripts/line-ref-pattern.txt`; `PR Body Contract` and
 *                `review-gate.yml` read the same file with `grep -E -f` for
 *                the PR body and the scorecard, so three engines share one
 *                definition of "banned".
 *   - verify:    `<path>#<signature>` and the target does not contain the
 *                signature. A `.md` target is checked by heading anchor, with
 *                the slugger `docs-links.ts` already uses.
 *
 * What is read:
 *   - code comments in every tracked file with a source extension, found by a
 *     per-syntax state machine (`extractCommentLines`) — a reference inside a
 *     string literal is data, not a pointer;
 *   - documents: every markdown the OKF checker reads (the three bundles minus
 *     its exclusions — `check-docs-okf.ts#BUNDLE_ROOTS`, `#EXCLUDED_PATHS` own
 *     that list, so a frozen directory is exempt here the day it is exempt
 *     there) plus the two entry files. Inline code and markdown link targets
 *     are read; prose, fenced blocks and excluded documents are not.
 *
 * A signature may contain spaces (`fn load_tls_config`, `it("reconnect drops`),
 * so a reference with spaces is written as a code span — `<path>#<signature>`
 * in backticks — and the backtick is what delimits it. A bare `<path>#name`
 * with no whitespace is read as well, and a bare reference followed by
 * whitespace and a word is reported: its first word would be verified alone
 * and could resolve while the intended signature is gone. A path whose first
 * segment is not a tracked top-level entry (a crate under the cargo registry,
 * `sqlx-core-0.8.6/src/net/tls/tls_rustls.rs`) is outside the repository and
 * is not verified; a path that looks like a repo path but is not tracked is
 * reported, so a typo cannot pass as "external".
 *
 * Enumeration comes from `git ls-files` for the same reason as
 * `docs-links.ts`: "every tracked file" needs no skip list for `node_modules`
 * or sibling clones, and if git is unavailable the call throws rather than
 * scanning nothing and reporting a green nobody earned. The ban pattern is
 * read the same way: a file with anything but one non-empty line throws here
 * instead of becoming a regex that matches less than grep does.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BUNDLE_ROOTS,
  collectSources as collectBundleDocuments,
  EXCLUDED_PATHS,
} from "./check-docs-okf";
import {
  blankCodeFences,
  collectAnchors,
  isExternalTarget,
  normalizeFragment,
  normalizeRepoPath,
  parseLinks,
  resolveTarget,
  splitTarget,
} from "./docs-links";

export interface SignatureRefIssue {
  source: string;
  line: number;
  target: string;
  reason: string;
}

export interface SignatureRefReport {
  /** Code files whose comments were read. */
  sources: string[];
  /** Documents whose inline code and link targets were read. */
  documents: string[];
  refsChecked: number;
  issues: SignatureRefIssue[];
}

/** Extensions whose tracked files are scanned, in the pathspec order git gets. */
export const SOURCE_EXTENSIONS = [
  "rs",
  "ts",
  "tsx",
  "js",
  "jsx",
  "mjs",
  "cjs",
  "sql",
  "sh",
  "yml",
  "yaml",
  "toml",
] as const;

const EXTENSION_GROUP = [
  ...SOURCE_EXTENSIONS,
  "json",
  "css",
  "html",
  "md",
].join("|");
/**
 * A repo path. The braces are escaped so the string is the same in a
 * JavaScript RegExp and in the ERE `scripts/line-ref-pattern.txt` holds —
 * POSIX leaves a bare `{}` undefined, and the test pins the file to this
 * constant, so the two spellings cannot drift.
 */
export const PATH_BODY = `[A-Za-z0-9_./{}\\{\\}-]+\\.(${EXTENSION_GROUP})`;

const PATTERN_FILE = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "line-ref-pattern.txt",
);

/**
 * The one line `scripts/line-ref-pattern.txt` holds. A second line would be
 * one regex here and two OR'd patterns in `grep -f`; an empty line there makes
 * grep match every line. Either is a gate that judges less than it claims,
 * so both throw at load instead.
 */
export const LINE_REFERENCE_PATTERN: string = (() => {
  const raw = readFileSync(PATTERN_FILE, "utf8").trim();
  if (raw === "" || raw.includes("\n")) {
    throw new Error(
      "scripts/line-ref-pattern.txt must hold exactly one non-empty line",
    );
  }
  return raw;
})();
/** A path followed by a line number, in either notation — carrying this is an error. */
export const LINE_REFERENCE = new RegExp(LINE_REFERENCE_PATTERN, "g");
/** A code span whose whole body is `<path>#<signature>`. */
const SPANNED_REFERENCE = new RegExp(`^${PATH_BODY}#(.+)$`);
/** `<path>#<signature>` outside a code span; the signature ends at whitespace or a delimiter. */
const BARE_REFERENCE = new RegExp(
  `${PATH_BODY}#([^\\s\`'"(){}\\[\\]<>,;|\\\\]+)`,
  "g",
);
/** Whitespace, then a character that is not a delimiter — a bare signature followed by more of itself. */
const LOOSE_TAIL = /^[ \t]+(?=[^\s`'"(){}[\]<>,;|\\])/;
const CODE_SPAN = /`([^`]+)`/g;
const MARKDOWN = /\.md$/i;
/** The root entry files every session loads; outside the bundles, read anyway. */
export const ENTRY_DOCUMENTS = ["AGENTS.md", "CLAUDE.md"] as const;

/** Every code file git tracks, repo-relative, sorted. */
export function collectSources(root: string): string[] {
  const pathspecs = SOURCE_EXTENSIONS.map((ext) => `*.${ext}`);
  const listing = execFileSync("git", ["ls-files", "-z", "--", ...pathspecs], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return listing
    .split("\0")
    .filter((path) => path !== "")
    .map(normalizeRepoPath)
    .sort();
}

/**
 * Every document git tracks: the OKF checker's bundle markdown with its
 * exclusions applied, plus the entry files. `BUNDLE_ROOTS` and
 * `EXCLUDED_PATHS` are imported so that list is spelled once; the names are
 * re-exported for a reader looking for them here.
 */
export { BUNDLE_ROOTS, EXCLUDED_PATHS };
export function collectDocuments(
  root: string,
  tracked: ReadonlySet<string>,
): string[] {
  return [...collectBundleDocuments(root), ...ENTRY_DOCUMENTS]
    .filter((path) => tracked.has(path))
    .sort();
}

interface TrackedPaths {
  tracked: Set<string>;
  topLevel: Set<string>;
}

/** Every tracked path, plus the set of first segments — what a repo path may start with. */
function collectTracked(root: string): TrackedPaths {
  const listing = execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const tracked = new Set<string>();
  const topLevel = new Set<string>();
  for (const path of listing.split("\0")) {
    if (path === "") continue;
    const normalized = normalizeRepoPath(path);
    tracked.add(normalized);
    topLevel.add(normalized.split("/")[0] ?? normalized);
  }
  return { tracked, topLevel };
}

type Syntax = "rust" | "clike" | "sql" | "hash";

function syntaxOf(path: string): Syntax {
  const ext = path.slice(path.lastIndexOf(".") + 1);
  if (ext === "rs") return "rust";
  if (ext === "sql") return "sql";
  if (ext === "sh" || ext === "yml" || ext === "yaml" || ext === "toml") {
    return "hash";
  }
  return "clike";
}

export interface CommentLine {
  line: number;
  text: string;
}

/** `'x'`, `'\n'`, `'\u{1F600}'` — a Rust char literal; `'a` after it is a lifetime. */
function isRustCharLiteral(content: string, index: number): boolean {
  return /^'(?:\\u\{[0-9a-fA-F]{1,6}\}|\\.|[^\\'\n])'/.test(
    content.slice(index, index + 12),
  );
}

/** `r"…"`, `r#"…"#`, `br"…"` — the quote closes on the next quote; `\` is literal inside. */
function opensRustRawString(content: string, index: number): boolean {
  return /(?:^|[^A-Za-z0-9_])b?r#*$/.test(
    content.slice(Math.max(0, index - 4), index),
  );
}

/**
 * Whether the quote at `index` has its closing quote before the end of the
 * line. In the C-like family and in sh/YAML/TOML a quoted string cannot span
 * lines, so a quote with no partner on the line is text — an apostrophe in
 * JSX text (`Don't`), a plain scalar's `it's` — and must not open a string
 * that swallows the comment after it. Rust and SQL strings do span lines and
 * keep the plain rule.
 */
function closesOnSameLine(
  content: string,
  index: number,
  quote: string,
): boolean {
  for (let j = index + 1; j < content.length; j += 1) {
    const c = content[j];
    if (c === "\n") return false;
    if (c === "\\") {
      j += 1;
      continue;
    }
    if (c === quote) return true;
  }
  return false;
}

/**
 * Lines of comment text in one source file, each with its line number.
 *
 * One pass of a four-state machine: code, string, line comment, block comment.
 * Only text that is a comment is returned — a line reference inside a string
 * literal is data, not a pointer, and the checkers under `scripts/__tests__`
 * assert on exactly that form. Double-slash and slash-star comments cover
 * TS/JS/JSX/Rust (a JSX comment is a slash-star block behind a brace),
 * double-dash and slash-star cover SQL, and `#` at line start or after
 * whitespace covers sh and the YAML/TOML family. Rust block comments nest,
 * so an inner star-slash closes one level and not the whole comment. In the
 * single-line string families a quote opens a string only when its partner
 * is on the same line (`closesOnSameLine`).
 */
export function extractCommentLines(
  content: string,
  path: string,
): CommentLine[] {
  const syntax = syntaxOf(path);
  const slashComments = syntax !== "hash";
  const singleLineStrings = syntax === "clike" || syntax === "hash";
  const lines: CommentLine[] = [];
  let state: "code" | "string" | "line" | "block" = "code";
  let quote = "";
  let raw = false;
  let depth = 0;
  let lineNumber = 1;
  let buffer = "";
  const emit = () => {
    lines.push({ line: lineNumber, text: buffer });
    buffer = "";
  };

  for (let i = 0; i < content.length; i += 1) {
    const c = content[i] ?? "";
    const next = content[i + 1];
    if (c === "\n") {
      if (state === "line" || state === "block") emit();
      if (state === "line") state = "code";
      lineNumber += 1;
      continue;
    }
    if (state === "string") {
      if (raw) {
        if (c === quote) state = "code";
        continue;
      }
      if (c === "\\") {
        // A backslash-newline continues a Rust/TS string onto the next line;
        // the skipped newline still counts as a line.
        if (next === "\n") lineNumber += 1;
        i += 1;
        continue;
      }
      if (c === quote) state = "code";
      continue;
    }
    if (state === "line") {
      buffer += c;
      continue;
    }
    if (state === "block") {
      if (syntax === "rust" && c === "/" && next === "*") {
        depth += 1;
        buffer += "/*";
        i += 1;
        continue;
      }
      if (c === "*" && next === "/") {
        buffer += "*/";
        i += 1;
        if (depth > 1) {
          depth -= 1;
          continue;
        }
        emit();
        state = "code";
        continue;
      }
      buffer += c;
      continue;
    }
    if (
      syntax === "hash" &&
      c === "#" &&
      (i === 0 || /\s/.test(content[i - 1] ?? ""))
    ) {
      state = "line";
      buffer = "#";
      continue;
    }
    if (syntax === "sql" && c === "-" && next === "-") {
      state = "line";
      buffer = "--";
      i += 1;
      continue;
    }
    if (slashComments && c === "/" && next === "/") {
      state = "line";
      buffer = "//";
      i += 1;
      continue;
    }
    if (slashComments && c === "/" && next === "*") {
      state = "block";
      depth = 1;
      buffer = "/*";
      i += 1;
      continue;
    }
    const rustLifetime =
      syntax === "rust" && c === "'" && !isRustCharLiteral(content, i);
    if (rustLifetime) continue;
    if (c === '"' || c === "`" || c === "'") {
      // A backtick string (a template literal) may span lines; the others in
      // a single-line family open only with a partner on this line.
      if (singleLineStrings && c !== "`" && !closesOnSameLine(content, i, c)) {
        continue;
      }
      quote = c;
      raw = syntax === "rust" && c === '"' && opensRustRawString(content, i);
      state = "string";
    }
  }
  if (state === "line" || state === "block") emit();
  return lines;
}

export interface SignatureCandidate {
  candidate: string;
  /**
   * A bare reference followed by whitespace and a non-delimiter: a signature
   * with spaces, written without a code span. Only its first word would be
   * verified, and that word may resolve while the signature is gone.
   */
  loose: boolean;
}

/** `path#signature` candidates in one comment line: code spans first, then bare tokens. */
export function signatureCandidates(text: string): SignatureCandidate[] {
  const candidates: SignatureCandidate[] = [];
  for (const span of text.matchAll(CODE_SPAN)) {
    const body = span[1] ?? "";
    if (SPANNED_REFERENCE.test(body)) {
      candidates.push({ candidate: body, loose: false });
    }
  }
  const bareText = text.replace(CODE_SPAN, " ");
  for (const bare of bareText.matchAll(BARE_REFERENCE)) {
    const after = bareText.slice((bare.index ?? 0) + bare[0].length);
    candidates.push({ candidate: bare[0], loose: LOOSE_TAIL.test(after) });
  }
  return candidates;
}

/**
 * `:153`, `:50-66`, `persistence:48` — a line number on its own comment line,
 * continuing the path at the end of the comment line above it. The comment
 * marker is stripped before the match; the target reported is that path with
 * the number attached, which is the reference the author meant to write.
 */
const CONTINUATION = /^[A-Za-z0-9_-]*:([0-9]+(?:-[0-9]+)?)$/;
const PATH_TOKEN = new RegExp(PATH_BODY, "g");

function continuationOf(text: string, previous: string): string | null {
  const body = text
    .replace(/^[\s/*#-]+/, "")
    .replace(/\*\/\s*$/, "")
    .trim();
  const match = CONTINUATION.exec(body);
  if (!match) return null;
  const path = previous.match(PATH_TOKEN)?.at(-1);
  return path ? `${path}:${match[1]}` : null;
}

function splitReference(
  candidate: string,
  resolvePath: (path: string) => string,
): { path: string; signature: string } {
  const hash = candidate.indexOf("#");
  return {
    path: resolvePath(candidate.slice(0, hash)),
    signature: candidate.slice(hash + 1),
  };
}

function verify(
  root: string,
  path: string,
  signature: string,
  textCache: Map<string, string>,
  anchorCache: Map<string, Set<string>>,
): string | null {
  const read = () => {
    let text = textCache.get(path);
    if (text === undefined) {
      text = readFileSync(resolve(root, path), "utf8");
      textCache.set(path, text);
    }
    return text;
  };
  if (!MARKDOWN.test(path)) {
    return read().includes(signature)
      ? null
      : `missing signature "${signature}" in ${path}`;
  }
  let anchors = anchorCache.get(path);
  if (!anchors) {
    anchors = collectAnchors(read());
    anchorCache.set(path, anchors);
  }
  return anchors.has(normalizeFragment(signature))
    ? null
    : `missing anchor #${signature} in ${path}`;
}

interface Scan {
  root: string;
  tracked: Set<string>;
  topLevel: Set<string>;
  textCache: Map<string, string>;
  anchorCache: Map<string, Set<string>>;
  issues: SignatureRefIssue[];
  refsChecked: number;
}

/** Verifies one `<path>#<signature>` against a tracked target, or reports why it cannot. */
function verifyTarget(
  scan: Scan,
  source: string,
  line: number,
  target: string,
  signature: string,
  display: string,
): void {
  // `path#L12` is already reported as a line-number reference by the caller.
  if (signature === "" || /^L[0-9]+$/.test(signature)) return;
  if (!scan.tracked.has(target)) {
    if (scan.topLevel.has(target.split("/")[0] ?? target)) {
      scan.issues.push({
        source,
        line,
        target: display,
        reason: `missing target ${target}`,
      });
    }
    return;
  }
  scan.refsChecked += 1;
  const reason = verify(
    scan.root,
    target,
    signature,
    scan.textCache,
    scan.anchorCache,
  );
  if (reason) scan.issues.push({ source, line, target: display, reason });
}

/** Both rules over one piece of text — a comment line or an inline code span. */
function checkText(
  scan: Scan,
  source: string,
  line: number,
  text: string,
  resolvePath: (path: string) => string,
): void {
  for (const match of text.matchAll(LINE_REFERENCE)) {
    scan.issues.push({
      source,
      line,
      target: match[0],
      reason: "line-number reference",
    });
  }
  for (const { candidate, loose } of signatureCandidates(text)) {
    const { path, signature } = splitReference(candidate, resolvePath);
    if (loose) {
      // `path#L12 for …` is already a line-number reference above; it is not
      // also a loose signature.
      if (!/^L[0-9]+$/.test(signature)) {
        scan.issues.push({
          source,
          line,
          target: candidate,
          reason: "signature with whitespace outside a code span",
        });
      }
      continue;
    }
    verifyTarget(scan, source, line, path, signature, candidate);
  }
}

/** A document's inline code spans and link targets; prose and fences are not read. */
function checkDocument(scan: Scan, source: string, content: string): void {
  // The whole span, backticks included: `signatureCandidates` reads a span
  // as one candidate only when it sees the delimiters.
  blankCodeFences(content).forEach((line, index) => {
    for (const span of line.matchAll(CODE_SPAN)) {
      checkText(scan, source, index + 1, span[0], normalizeRepoPath);
    }
  });
  for (const link of parseLinks(content)) {
    for (const match of link.rawTarget.matchAll(LINE_REFERENCE)) {
      scan.issues.push({
        source,
        line: link.line,
        target: match[0],
        reason: "line-number reference",
      });
    }
    if (isExternalTarget(link.rawTarget)) continue;
    // An empty path is a self-link; the fragment is a heading of this file.
    const { path, anchor } = splitTarget(link.rawTarget);
    const target = resolveTarget(source, path);
    verifyTarget(
      scan,
      source,
      link.line,
      target,
      anchor,
      `${target}#${anchor}`,
    );
  }
}

export function checkSignatureRefs(root: string): SignatureRefReport {
  const sources = collectSources(root);
  const { tracked, topLevel } = collectTracked(root);
  const documents = collectDocuments(root, tracked);
  const scan: Scan = {
    root,
    tracked,
    topLevel,
    textCache: new Map<string, string>(),
    anchorCache: new Map<string, Set<string>>(),
    issues: [],
    refsChecked: 0,
  };

  for (const source of sources) {
    const content = readFileSync(resolve(root, source), "utf8");
    let previousLine = 0;
    let previousText = "";
    for (const { line, text } of extractCommentLines(content, source)) {
      // A number continuing the previous comment line's path is judged only
      // between two consecutive comment lines: the same shape on a code line
      // is code.
      if (line === previousLine + 1) {
        const continued = continuationOf(text, previousText);
        if (continued) {
          scan.issues.push({
            source,
            line,
            target: continued,
            reason: "line-number reference",
          });
        }
      }
      previousLine = line;
      previousText = text;
      checkText(scan, source, line, text, normalizeRepoPath);
    }
  }

  for (const document of documents) {
    checkDocument(
      scan,
      document,
      readFileSync(resolve(root, document), "utf8"),
    );
  }

  return {
    sources,
    documents,
    refsChecked: scan.refsChecked,
    issues: scan.issues,
  };
}

export function formatIssue(issue: SignatureRefIssue): string {
  return `${issue.source}:${issue.line} -> ${issue.target} :: ${issue.reason}`;
}
