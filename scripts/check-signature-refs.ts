/**
 * Signature reference checker for code comments (issue #2744).
 *
 * A comment that points at another place in the code by line number — a path
 * followed by `:120`, or by `#L120` — rots silently: the file changes and the
 * pointer keeps reading as a fact. A signature reference instead names a string
 * that is byte-for-byte present in the target file, written `<path>#<signature>`
 * (`<path>#export function load`), so `grep -nF` opens it, and the day the
 * string disappears this gate goes red instead of the comment going stale.
 *
 * Two rules, both errors:
 *   - forbidden: a comment carries a path followed by a line number.
 *   - verify:    a comment carries `<path>#<signature>` and the target does not
 *                contain the signature. A `.md` target is checked by heading
 *                anchor, with the slugger `docs-links.ts` already uses.
 *
 * A signature may contain spaces (`fn load_tls_config`, `it("reconnect drops`),
 * so a reference is written as a code span — `<path>#<signature>` in backticks —
 * and the backtick is what delimits it. A bare `<path>#name` with no whitespace
 * is read as well. A path whose first segment is not a tracked top-level entry
 * (a crate under the cargo registry, `sqlx-core-0.8.6/src/net/tls/tls_rustls.rs`)
 * is outside the repository and is not verified; a path that looks like a repo
 * path but is not tracked is reported, so a typo cannot pass as "external".
 *
 * Enumeration comes from `git ls-files` for the same reason as
 * `docs-links.ts`: "every tracked code file" needs no skip list for
 * `node_modules` or sibling clones, and if git is unavailable the call throws
 * rather than scanning nothing and reporting a green nobody earned.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  collectAnchors,
  normalizeFragment,
  normalizeRepoPath,
} from "./docs-links";

export interface SignatureRefIssue {
  source: string;
  line: number;
  target: string;
  reason: string;
}

export interface SignatureRefReport {
  sources: string[];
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
const PATH_BODY = `[A-Za-z0-9_./{}-]+\\.(?:${EXTENSION_GROUP})`;

/** A path followed by a line number, in either notation — a comment carrying this is an error. */
export const LINE_REFERENCE = new RegExp(
  `${PATH_BODY}(?::[0-9]+|#L[0-9]+)`,
  "g",
);
/** A code span whose whole body is `<path>#<signature>`. */
const SPANNED_REFERENCE = new RegExp(`^${PATH_BODY}#(.+)$`);
/** `<path>#<signature>` outside a code span; the signature ends at whitespace or a delimiter. */
const BARE_REFERENCE = new RegExp(
  `${PATH_BODY}#([^\\s\`'"(){}\\[\\]<>,;|\\\\]+)`,
  "g",
);
const CODE_SPAN = /`([^`]+)`/g;
const MARKDOWN = /\.md$/i;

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
 * Lines of comment text in one source file, each with its line number.
 *
 * One pass of a four-state machine: code, string, line comment, block comment.
 * Only text that is a comment is returned — a line reference inside a string
 * literal is data, not a pointer, and the checkers under `scripts/__tests__`
 * assert on exactly that form. Double-slash and slash-star comments cover
 * TS/JS/JSX/Rust (a JSX comment is a slash-star block behind a brace),
 * double-dash and slash-star cover SQL, and `#` at line start or after
 * whitespace covers sh and the YAML/TOML family.
 */
export function extractCommentLines(
  content: string,
  path: string,
): CommentLine[] {
  const syntax = syntaxOf(path);
  const slashComments = syntax !== "hash";
  const lines: CommentLine[] = [];
  let state: "code" | "string" | "line" | "block" = "code";
  let quote = "";
  let raw = false;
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
      if (c === "*" && next === "/") {
        buffer += "*/";
        i += 1;
        emit();
        state = "code";
        continue;
      }
      buffer += c;
      continue;
    }
    if (syntax === "hash") {
      if (c === "#" && (i === 0 || /\s/.test(content[i - 1] ?? ""))) {
        state = "line";
        buffer = "#";
      }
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
      buffer = "/*";
      i += 1;
      continue;
    }
    const rustLifetime =
      syntax === "rust" && c === "'" && !isRustCharLiteral(content, i);
    if (rustLifetime) continue;
    if (c === '"' || c === "`" || c === "'") {
      quote = c;
      raw = syntax === "rust" && c === '"' && opensRustRawString(content, i);
      state = "string";
    }
  }
  if (state === "line" || state === "block") emit();
  return lines;
}

/** `path#signature` candidates in one comment line: code spans first, then bare tokens. */
export function signatureCandidates(text: string): string[] {
  const candidates: string[] = [];
  for (const span of text.matchAll(CODE_SPAN)) {
    const body = span[1] ?? "";
    if (SPANNED_REFERENCE.test(body)) candidates.push(body);
  }
  for (const bare of text.replace(CODE_SPAN, " ").matchAll(BARE_REFERENCE)) {
    candidates.push(bare[0]);
  }
  return candidates;
}

function splitReference(candidate: string): {
  path: string;
  signature: string;
} {
  const hash = candidate.indexOf("#");
  return {
    path: normalizeRepoPath(candidate.slice(0, hash)),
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

export function checkSignatureRefs(root: string): SignatureRefReport {
  const sources = collectSources(root);
  const { tracked, topLevel } = collectTracked(root);
  const textCache = new Map<string, string>();
  const anchorCache = new Map<string, Set<string>>();
  const issues: SignatureRefIssue[] = [];
  let refsChecked = 0;

  for (const source of sources) {
    const content = readFileSync(resolve(root, source), "utf8");
    for (const { line, text } of extractCommentLines(content, source)) {
      for (const match of text.matchAll(LINE_REFERENCE)) {
        issues.push({
          source,
          line,
          target: match[0],
          reason: "line-number reference",
        });
      }
      for (const candidate of signatureCandidates(text)) {
        const { path, signature } = splitReference(candidate);
        // `path#L12` is already reported as a line-number reference above.
        if (signature === "" || /^L[0-9]+$/.test(signature)) continue;
        if (!tracked.has(path)) {
          if (topLevel.has(path.split("/")[0] ?? path)) {
            issues.push({
              source,
              line,
              target: candidate,
              reason: `missing target ${path}`,
            });
          }
          continue;
        }
        refsChecked += 1;
        const reason = verify(root, path, signature, textCache, anchorCache);
        if (reason) issues.push({ source, line, target: candidate, reason });
      }
    }
  }

  return { sources, refsChecked, issues };
}

export function formatIssue(issue: SignatureRefIssue): string {
  return `${issue.source}:${issue.line} -> ${issue.target} :: ${issue.reason}`;
}
