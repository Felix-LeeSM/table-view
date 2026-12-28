// AC-185-01 — sqlSafety analyzer baseline and fallback-severity contract.
// Split from the former giant sqlSafety scenario suite for issue #752.
import { describe, expect, it } from "vitest";
import { analyzeStatement, isDangerous, isInfoStatement } from "./sqlSafety";

describe("sqlSafety.analyzeStatement — fallback and severity contracts", () => {
  it("[AC-185-01a] DELETE without WHERE → danger", () => {
    const a = analyzeStatement("DELETE FROM users");
    expect(a.kind).toBe("dml-delete");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["DELETE without WHERE clause"]);
    expect(isDangerous(a)).toBe(true);
  });

  it("[AC-185-01b] DELETE with WHERE → warn (Sprint 254: bounded write)", () => {
    const a = analyzeStatement("DELETE FROM users WHERE id = 1");
    expect(a.kind).toBe("dml-delete");
    expect(a.severity).toBe("warn");
    expect(a.reasons).toEqual([]);
    expect(isDangerous(a)).toBe(false);
  });

  it("[AC-185-01c] UPDATE without WHERE → danger", () => {
    const a = analyzeStatement("UPDATE users SET active = false");
    expect(a.kind).toBe("dml-update");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["UPDATE without WHERE clause"]);
  });

  it("[AC-185-01d] UPDATE with WHERE → warn (Sprint 254: bounded write)", () => {
    const a = analyzeStatement("UPDATE users SET active = false WHERE id = 1");
    expect(a.kind).toBe("dml-update");
    expect(a.severity).toBe("warn");
  });

  it("[#1455 P3-4] Oracle q'…' hiding a fake WHERE → danger", () => {
    // The `WHERE` lives inside an Oracle alternate-quote literal (raw `'`
    // allowed), so the UPDATE/DELETE is actually unbounded.
    for (const sql of [
      "UPDATE accounts SET note = q'{don't WHERE it}'",
      "UPDATE accounts SET note = q'[a'b WHERE c]'",
      "DELETE FROM accounts WHERE_x = q'<a'b WHERE c>'",
    ]) {
      expect(analyzeStatement(sql, { dialect: "oracle" }).severity).toBe(
        "danger",
      );
    }
    // A real trailing WHERE outside the q-quote still bounds the write.
    expect(
      analyzeStatement("UPDATE accounts SET note = q'{don't}' WHERE id = 1", {
        dialect: "oracle",
      }).severity,
    ).toBe("warn");
    // Gating: non-Oracle dialects must NOT treat `q'…'` as an alternate quote.
    expect(
      analyzeStatement("UPDATE accounts SET note = q'{don't WHERE it}'")
        .severity,
    ).not.toBe("danger");
  });

  it("[#1455 P3-4] ANSI U&'…' hiding a fake WHERE → danger", () => {
    expect(
      analyzeStatement("UPDATE accounts SET note = U&'stop WHERE it'").severity,
    ).toBe("danger");
  });

  it("[#1455 B1] Oracle national nq'…' hiding a fake WHERE → danger", () => {
    for (const sql of [
      "UPDATE t SET x = nq'{a'b WHERE c}'",
      "DELETE FROM t WHERE_x = NQ'<a'b WHERE c>'",
    ]) {
      expect(analyzeStatement(sql, { dialect: "oracle" }).severity).toBe(
        "danger",
      );
    }
    // A plain identifier ending in `q` (e.g. `seq'x'`) is NOT a q-quote, so a
    // real trailing WHERE still bounds the write.
    expect(
      analyzeStatement("UPDATE t SET x = seq'y' WHERE id = 1", {
        dialect: "oracle",
      }).severity,
    ).not.toBe("danger");
  });

  it("[#1455 B2] Oracle q'…' with inner `;` keeps trailing unbounded write → danger", () => {
    // The splitter must treat `q'{…}'` as opaque so the top-level `;` still
    // separates the two writes; the trailing WHERE-less UPDATE stays danger.
    expect(
      analyzeStatement(
        "UPDATE accounts SET note = q'{it's ok}' WHERE id=1; UPDATE accounts SET x=1",
        { dialect: "oracle" },
      ).severity,
    ).toBe("danger");
  });

  it("[AC-185-01e] DROP TABLE → danger", () => {
    const a = analyzeStatement("DROP TABLE users");
    expect(a.kind).toBe("ddl-drop");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["DROP TABLE"]);
  });

  it("[AC-185-01f] DROP DATABASE → danger", () => {
    const a = analyzeStatement("DROP DATABASE app");
    expect(a.kind).toBe("ddl-drop");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["DROP DATABASE"]);
  });

  it("[AC-185-01g] TRUNCATE → danger", () => {
    const a = analyzeStatement("TRUNCATE TABLE events");
    expect(a.kind).toBe("ddl-truncate");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["TRUNCATE"]);
  });

  it("[AC-185-01h] INSERT INTO → dml-insert / info (Sprint 403)", () => {
    const a = analyzeStatement("INSERT INTO users (id, name) VALUES (1, 'a')");
    expect(a.kind).toBe("dml-insert");
    expect(a.severity).toBe("info");
  });

  it("[AC-439-X01] CALL fallback → routine-call / warn", () => {
    const a = analyzeStatement("CALL refresh_user_stats()");
    expect(a.kind).toBe("routine-call");
    expect(a.severity).toBe("warn");
    expect(a.reasons).toEqual(["CALL — stored routine execution"]);
    expect(isDangerous(a)).toBe(false);
  });

  it("[AC-448-X01] CALL user-variable fallback stays routine-call / warn", () => {
    const a = analyzeStatement("CALL refresh_user_stats(@user_id)");
    expect(a.kind).toBe("routine-call");
    expect(a.severity).toBe("warn");
    expect(a.reasons).toEqual(["CALL — stored routine execution"]);
    expect(isDangerous(a)).toBe(false);
  });

  it("[AC-185-01i] SELECT → info (Sprint 254: read tier)", () => {
    const a = analyzeStatement("SELECT * FROM users");
    expect(a.kind).toBe("select");
    expect(a.severity).toBe("info");
  });

  it("[AC-185-01j] case-insensitive (delete from t) → danger", () => {
    const a = analyzeStatement("delete from users");
    expect(a.kind).toBe("dml-delete");
    expect(a.severity).toBe("danger");
  });

  it("[AC-185-01k] strips line comments before analysis", () => {
    const a = analyzeStatement(
      "-- this comment hides nothing\nDELETE FROM users -- inline\n",
    );
    expect(a.kind).toBe("dml-delete");
    expect(a.severity).toBe("danger");

    const b = analyzeStatement(
      "/* block comment */ DELETE FROM users WHERE id = 1",
    );
    expect(b.kind).toBe("dml-delete");
    // Bounded DELETE WHERE is now WARN (was safe).
    expect(b.severity).toBe("warn");
  });

  it("[AC-185-01l] subquery WHERE counted as outer WHERE present (warn)", () => {
    const a = analyzeStatement(
      "DELETE FROM t WHERE id IN (SELECT id FROM u WHERE flag = 1)",
    );
    expect(a.kind).toBe("dml-delete");
    // Bounded DELETE WHERE = WARN.
    expect(a.severity).toBe("warn");
  });

  it("empty SQL → other / info (graceful, Sprint 254)", () => {
    const a = analyzeStatement("");
    expect(a.kind).toBe("other");
    // Empty / unknown statements default to INFO so the SafeMode matrix
    // never escalates an unrecognised input. WARN is reserved for *known*
    // write surfaces.
    expect(a.severity).toBe("info");
  });

  it("ALTER additive / CREATE → sprint-394 classifications (was ddl-other / warn before sprint-394)", () => {
    // ALTER ADD COLUMN is now `ddl-alter-add` / warn with a pinned reason
    // (D2). CREATE INDEX is `ddl-create` / info / no reasons. The earlier
    // baseline classified both as `ddl-other` / warn / no reasons.
    const a = analyzeStatement("ALTER TABLE users ADD COLUMN x int");
    expect(a.kind).toBe("ddl-alter-add");
    expect(a.severity).toBe("warn");
    expect(a.reasons).toEqual(["ALTER TABLE — ADD COLUMN (schema 변경)"]);
    const b = analyzeStatement("CREATE INDEX idx_x ON users (x)");
    expect(b.kind).toBe("ddl-create");
    expect(b.severity).toBe("info");
    expect(b.reasons).toEqual([]);
    // #1624 dedup — CREATE TABLE → ddl-create / info hoisted here from the
    // former severity-only case (AC-254-02d) so the regex-path
    // classification stays pinned once the weaker subset is removed.
    const c = analyzeStatement("CREATE TABLE foo (id int)");
    expect(c.kind).toBe("ddl-create");
    expect(c.severity).toBe("info");
  });

  // -------------------------------------------------------------------------
  // Analyzer extension for structure-surface DDL.
  // -------------------------------------------------------------------------

  it("[AC-187-01a] DROP INDEX → danger / ddl-drop", () => {
    const a = analyzeStatement("DROP INDEX idx_users_email");
    expect(a.kind).toBe("ddl-drop");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["DROP INDEX"]);
    expect(isDangerous(a)).toBe(true);
  });

  it("[AC-187-01b] DROP VIEW → danger / ddl-drop", () => {
    const a = analyzeStatement("DROP VIEW v_active_users");
    expect(a.kind).toBe("ddl-drop");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["DROP VIEW"]);
  });

  it("[AC-187-01c] ALTER TABLE … DROP COLUMN → danger / ddl-alter-drop", () => {
    const a = analyzeStatement("ALTER TABLE users DROP COLUMN email");
    expect(a.kind).toBe("ddl-alter-drop");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["ALTER TABLE DROP COLUMN"]);
  });

  it("[AC-187-01d] ALTER TABLE … DROP CONSTRAINT → danger / ddl-alter-drop", () => {
    const a = analyzeStatement(
      "ALTER TABLE orders DROP CONSTRAINT fk_orders_user",
    );
    expect(a.kind).toBe("ddl-alter-drop");
    expect(a.severity).toBe("danger");
    expect(a.reasons).toEqual(["ALTER TABLE DROP CONSTRAINT"]);
  });

  it("[AC-187-01e] ALTER TABLE … ADD COLUMN is ddl-alter-add / warn / pinned reason (Sprint 394)", () => {
    // Originally classified as `ddl-other` / warn / [].
    // Under D2 the kind moves to `ddl-alter-add`, severity stays `warn`,
    // and the reasons list now carries the pinned D2 string.
    const a = analyzeStatement("ALTER TABLE users ADD COLUMN nickname text");
    expect(a.kind).toBe("ddl-alter-add");
    expect(a.severity).toBe("warn");
    expect(a.reasons).toEqual(["ALTER TABLE — ADD COLUMN (schema 변경)"]);
    expect(isDangerous(a)).toBe(false);
  });

  // -------------------------------------------------------------------------
  // 3-tier classifier corpus (2026-05-09). The canonical classification of
  // ADR 0023 grill Q2-(a) "adopt 3-tier severity":
  //   - INFO: SELECT / WITH …SELECT (no DML CTE) / EXPLAIN / SHOW / DESCRIBE / DESC.
  //   - WARN: UPDATE WHERE / DELETE WHERE / ALTER additive.
  //   - STOP (danger): DROP / TRUNCATE / WHERE-less DELETE·UPDATE / ALTER DROP /
  //     GRANT / REVOKE.
  // A DML CTE (`WITH x AS (UPDATE …) SELECT *`) must not be INFO — the first
  // keyword of the wrapped statement (UPDATE/DELETE/INSERT) decides the
  // severity.
  // -------------------------------------------------------------------------

  describe("Sprint 254 — 3-tier severity classifier", () => {
    // #1624 dedup (2026-07-22) — the severity-only SELECT / INSERT /
    // UPDATE·DELETE WHERE / CREATE INDEX / ALTER ADD / DROP / TRUNCATE /
    // WHERE-less DML / ALTER DROP cases were a WEAKER subset of the
    // AC-185/187 full-triple (kind+severity+reasons) cases above and are
    // removed. CREATE TABLE → ddl-create/info moved to the "ALTER additive /
    // CREATE" test; WITH…SELECT kind pin folded into AC-254-04e. Only the
    // statements with no stronger regex-path equivalent remain: EXPLAIN /
    // SHOW / DESCRIBE / DESC (metadata reads), GRANT / REVOKE
    // (permission-change), and the DML-CTE wrap corpus.

    // ── INFO tier — metadata reads (no top-level equivalent) ──────────────
    it("[AC-254-01c] EXPLAIN → info", () => {
      const a = analyzeStatement("EXPLAIN SELECT * FROM users");
      expect(a.kind).toBe("info");
      expect(a.severity).toBe("info");
    });

    it("[AC-254-01d] SHOW TABLES → config-read / info (sprint-395 update)", () => {
      // Previously: kind="info" (legacy regex bucket).
      // AC-395-X06 / D4: SHOW classifies as `config-read` with
      // severity:"info" — separate metadata-read kind from EXPLAIN/DESC.
      // `isInfoStatement` continues to return true (severity-based).
      const a = analyzeStatement("SHOW TABLES");
      expect(a.kind).toBe("config-read");
      expect(a.severity).toBe("info");
    });

    it("[AC-254-01e] DESCRIBE → info", () => {
      const a = analyzeStatement("DESCRIBE users");
      expect(a.kind).toBe("info");
      expect(a.severity).toBe("info");
    });

    it("[AC-254-01f] DESC users (MySQL short form) → info", () => {
      const a = analyzeStatement("DESC users");
      expect(a.kind).toBe("info");
      expect(a.severity).toBe("info");
    });

    // ── permission-change (unique — GRANT/REVOKE) ─────────────────────────
    it("[AC-254-03f] GRANT → permission-change / warn (sprint-395 update)", () => {
      // Previously: ddl-other / danger.
      // AC-395-X01 / D5: permission-change / warn / pinned reason.
      const a = analyzeStatement("GRANT SELECT ON users TO bob");
      expect(a.kind).toBe("permission-change");
      expect(a.severity).toBe("warn");
      expect(a.reasons).toEqual(["GRANT — 권한 변경"]);
    });

    it("[AC-254-03g] REVOKE → permission-change / warn (sprint-395 update)", () => {
      // Previously: ddl-other / danger.
      // AC-395-X02 / D5: permission-change / warn / pinned reason.
      const a = analyzeStatement("REVOKE SELECT ON users FROM bob");
      expect(a.kind).toBe("permission-change");
      expect(a.severity).toBe("warn");
      expect(a.reasons).toEqual(["REVOKE — 권한 변경"]);
    });

    // ── DML CTE — `WITH x AS (UPDATE …) SELECT *` ─────────────────────────
    it("[AC-254-04a] WITH x AS (UPDATE …) SELECT * → warn (DML CTE wrapped)", () => {
      const a = analyzeStatement(
        "WITH x AS (UPDATE users SET active = false WHERE id = 1 RETURNING id) SELECT * FROM x",
      );
      expect(a.severity).toBe("warn");
    });

    it("[AC-254-04b] WITH x AS (DELETE …) SELECT * → warn (DML CTE wrapped, bounded)", () => {
      const a = analyzeStatement(
        "WITH x AS (DELETE FROM users WHERE id = 1 RETURNING id) SELECT * FROM x",
      );
      expect(a.severity).toBe("warn");
    });

    it("[AC-254-04c] WITH x AS (DELETE …) SELECT * — DELETE no WHERE → danger (DML CTE)", () => {
      const a = analyzeStatement(
        "WITH x AS (DELETE FROM users RETURNING id) SELECT * FROM x",
      );
      expect(a.severity).toBe("danger");
    });

    it("[AC-403-01b] WITH x AS (INSERT …) SELECT * → info (DML CTE wrapped)", () => {
      const a = analyzeStatement(
        "WITH x AS (INSERT INTO users (id) VALUES (1) RETURNING id) SELECT * FROM x",
      );
      expect(a.severity).toBe("info");
    });

    it("[AC-254-04e] WITH x AS (SELECT 1) SELECT * — pure read CTE → select / info (regression)", () => {
      // #1624 — kind=select pin folded in from the removed AC-254-01b
      // severity-only WITH…SELECT case so the regex-path WITH-wrapped read
      // classification stays asserted.
      const a = analyzeStatement("WITH x AS (SELECT 1 AS n) SELECT n FROM x");
      expect(a.kind).toBe("select");
      expect(a.severity).toBe("info");
    });
  });

  // -------------------------------------------------------------------------
  // Issue #1350 (2026-07-05) — multi-CTE classifier gap. `analyzeDmlCte` used
  // to inspect ONLY the first CTE body, so a destructive body in the 2nd+ CTE
  // (`WITH a AS (SELECT 1), b AS (DELETE FROM t) SELECT …`) was classified as a
  // benign read and ran without a confirm dialog in strict+production. The fix
  // scans EVERY `AS ( … )` body and merges the worst severity. Must stay in
  // parity with the backend `classify_dml_cte` (safety.rs `multi_cte_parity`).
  // -------------------------------------------------------------------------
  describe("Issue #1350 — multi-CTE destructive body detection", () => {
    it("[AC-1350-01] 2nd CTE DELETE without WHERE → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (DELETE FROM users) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-02] 2nd CTE UPDATE without WHERE → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (UPDATE users SET active = false) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-03] middle CTE (of 3) destructive → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (DELETE FROM users), c AS (SELECT 2) SELECT * FROM c",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-04] 2nd CTE TRUNCATE → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (TRUNCATE users) SELECT * FROM a",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-05] nested subquery parens in read CTE, destructive 2nd → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT (SELECT 1)), b AS (DELETE FROM users) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-06] bounded DELETE WHERE with nested subquery → warn (not over-escalated)", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (DELETE FROM users WHERE id IN (SELECT id FROM stale)) SELECT * FROM b",
        ).severity,
      ).toBe("warn");
    });

    it("[AC-1350-07] 'DELETE' text inside a string literal → info (no false positive)", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 'DELETE FROM users' AS note), b AS (SELECT 2) SELECT * FROM a",
        ).severity,
      ).toBe("info");
    });

    it("[AC-1350-08] 2nd CTE INSERT → info (not escalated)", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (INSERT INTO users (id) VALUES (1) RETURNING id) SELECT * FROM a",
        ).severity,
      ).toBe("info");
    });

    // Review #1374 — literal-blind paren scan bypass. A `(` / `)` inside a
    // string literal, quoted identifier, or dollar-quote skewed the balanced-
    // paren depth, so the destructive CTE was swallowed / early-closed and read
    // as info. The scan must skip literal bodies.
    it("[AC-1350-09] read CTE with '(' in string literal, destructive 2nd → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT '(' ), b AS (DELETE FROM users) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-10] read CTE with '(' in dollar-quote, destructive 2nd → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT $$($$), b AS (DELETE FROM users) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-11] read CTE with '(' in quoted identifier, destructive 2nd → danger", () => {
      expect(
        analyzeStatement(
          'WITH a AS (SELECT 1 AS "x("), b AS (DELETE FROM users) SELECT * FROM b',
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-12] destructive body with '(' in string, UPDATE no WHERE → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT 1), b AS (UPDATE users SET note = '(') SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-13] read CTE with ')' in string literal, destructive 2nd → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT ')' ), b AS (DELETE FROM users) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-1350-14] read CTE with ')' in dollar-quote, destructive 2nd → danger", () => {
      expect(
        analyzeStatement(
          "WITH a AS (SELECT $$)$$), b AS (DELETE FROM users) SELECT * FROM b",
        ).severity,
      ).toBe("danger");
    });
  });

  // -------------------------------------------------------------------------
  // Issue #1115 (2026-07-03) — MySQL/MariaDB `REPLACE INTO` is a destructive
  // upsert (DELETE conflicting row, then INSERT). It was absent from both the
  // gate regex alternation and the per-keyword branches, so it fell through
  // to the `{ kind: "other", severity: "info" }` fail-open default and ran
  // with no dialog in any mode. Per the 2026-07-02 user decision ("syntax that
  // can silently lose existing data is always confirm"), REPLACE classifies
  // as `danger`. The Rust `sql-parser-core` returns `unsupported-statement`
  // for REPLACE
  // (`src-tauri/sql-parser-core/src/lib.rs#parse_sql("REPLACE INTO users VALUES (1)")`),
  // so the AST path cannot classify it — the regex branch is the source of
  // truth here.
  // -------------------------------------------------------------------------
  describe("Issue #1115 — REPLACE INTO destructive upsert → danger", () => {
    it("[AC-1115-01] REPLACE INTO … VALUES → danger", () => {
      const a = analyzeStatement(
        "REPLACE INTO users (id, name) VALUES (1, 'a')",
      );
      expect(a.kind).toBe("dml-replace");
      expect(a.severity).toBe("danger");
      expect(isDangerous(a)).toBe(true);
    });

    it("[AC-1115-02] REPLACE INTO … SET (MySQL dialect) → danger", () => {
      const a = analyzeStatement("REPLACE INTO users SET id = 1, name = 'a'");
      expect(a.severity).toBe("danger");
    });

    it("[AC-1115-03] REPLACE INTO … SELECT → danger", () => {
      const a = analyzeStatement("REPLACE INTO archive SELECT * FROM users");
      expect(a.severity).toBe("danger");
    });

    it("[AC-1115-04] REPLACE … SET without INTO (INTO is optional in MySQL) → danger", () => {
      const a = analyzeStatement("REPLACE users SET id = 1");
      expect(a.severity).toBe("danger");
    });

    // ── false-positive guards ────────────────────────────────────────────
    it("[AC-1115-05] CREATE OR REPLACE VIEW → still ddl-create / info (REPLACE not first keyword)", () => {
      const a = analyzeStatement("CREATE OR REPLACE VIEW v AS SELECT a FROM t");
      expect(a.kind).toBe("ddl-create");
      expect(a.severity).toBe("info");
    });

    it("[AC-1115-06] SELECT REPLACE(col,…) function call → still select / info", () => {
      const a = analyzeStatement("SELECT REPLACE(name, 'a', 'b') FROM users");
      expect(a.kind).toBe("select");
      expect(a.severity).toBe("info");
    });
  });

  // -------------------------------------------------------------------------
  // Issue #2272 (2026-08-11) — SQLite spells the same destructive upsert
  // `INSERT OR REPLACE INTO …`: on a uniqueness conflict SQLite DELETEs the
  // existing row and INSERTs the new one, so column data the new row omits is
  // gone. It fell between the two anchors above — `^REPLACE\b` (the leading
  // keyword is INSERT) and `^INSERT\s+INTO\b` (the next word is OR) — and
  // landed on the `{ kind: "other", severity: "info" }` fail-open default,
  // i.e. no dialog in any mode, while the app's own SQLite completion
  // vocabulary suggests the syntax. Tier follows the one axis
  // (`memory/product/memory.md` §2): the conflict algorithm decides. Only
  // REPLACE deletes an existing row. ABORT / FAIL abort the statement,
  // IGNORE skips the row, and ROLLBACK also rolls back the open
  // transaction — but only its own uncommitted work, nothing already
  // durable — so those stay where they are; re-tiering them is out of
  // scope for this ticket.
  // -------------------------------------------------------------------------
  describe("Issue #2272 — SQLite INSERT OR REPLACE destructive upsert → danger", () => {
    it("[AC-2272-01] INSERT OR REPLACE INTO … VALUES → dml-replace / danger", () => {
      const a = analyzeStatement("INSERT OR REPLACE INTO t (id) VALUES (1)");
      expect(a).toEqual({
        kind: "dml-replace",
        severity: "danger",
        reasons: [
          "INSERT OR REPLACE — 기존 행 덮어쓰기 (충돌 행 DELETE 후 INSERT)",
        ],
      });
      expect(isDangerous(a)).toBe(true);
    });

    it("[AC-2272-02] lower-case and multi-whitespace/newline forms → danger", () => {
      for (const sql of [
        "insert or replace into t values (1)",
        "INSERT   OR\n  REPLACE INTO t VALUES (1)",
        "INSERT /* c */ OR REPLACE INTO t VALUES (1)",
      ]) {
        expect(analyzeStatement(sql).severity).toBe("danger");
      }
    });

    // ── false-positive guards ────────────────────────────────────────────
    it("[AC-2272-03] the four non-deleting conflict algorithms do NOT escalate", () => {
      // SQLite's other `INSERT OR <algorithm>` forms never delete the
      // conflicting row, so the danger branch must not swallow them.
      for (const algorithm of ["ROLLBACK", "ABORT", "FAIL", "IGNORE"]) {
        const a = analyzeStatement(
          `INSERT OR ${algorithm} INTO t (id) VALUES (1)`,
        );
        expect(a.severity).not.toBe("danger");
        expect(isDangerous(a)).toBe(false);
      }
    });

    it("[AC-2272-04] the phrase inside a string literal → still dml-insert / info", () => {
      const a = analyzeStatement(
        "INSERT INTO notes (body) VALUES ('INSERT OR REPLACE')",
      );
      expect(a.kind).toBe("dml-insert");
      expect(a.severity).toBe("info");
    });

    it("[AC-2272-05] trailing INSERT OR REPLACE in a batch → danger (worst tier wins)", () => {
      expect(
        analyzeStatement("SELECT 1; INSERT OR REPLACE INTO t VALUES (1)")
          .severity,
      ).toBe("danger");
    });
  });

  // -------------------------------------------------------------------------
  // Issue #2288 (2026-08-15) — SQLite hangs the same `OR <conflict-algorithm>`
  // clause on the UPDATE verb too: `UPDATE OR REPLACE t SET … WHERE …`. On a
  // uniqueness conflict the algorithm DELETEs the *conflicting* row — a row
  // the WHERE never selected — and then applies the update. So the WHERE
  // bounds which row is written but NOT which row is destroyed, and the
  // "bounded UPDATE WHERE = warn" premise this classifier's `dml-update`
  // branch rests on does not hold for this spelling. Measured on the branch
  // point (16476549a) it read `dml-update` / `warn` here and `Severity::Info`
  // on the Rust side — a silent row deletion leaving with no dialog.
  //
  // Fix shape (issue text): not "patch these two callsites" but "both
  // classifiers see `OR REPLACE` as the modifier that voids the tier premise",
  // so the branch is anchored on the conflict clause with a closed verb set
  // instead of on one verb. The verb set stays closed because widening it to
  // any verb swallows `CREATE OR REPLACE VIEW` (info by design — AC-1115-05).
  // -------------------------------------------------------------------------
  describe("Issue #2288 — SQLite UPDATE OR REPLACE destructive upsert → danger", () => {
    it("[AC-2288-01] UPDATE OR REPLACE … WHERE … → dml-replace / danger", () => {
      const a = analyzeStatement(
        "UPDATE OR REPLACE t SET id = 1 WHERE rowid = 5",
      );
      expect(a).toEqual({
        kind: "dml-replace",
        severity: "danger",
        reasons: [
          "UPDATE OR REPLACE — 충돌 행 DELETE 후 갱신 (WHERE 밖의 행이 사라짐)",
        ],
      });
      expect(isDangerous(a)).toBe(true);
    });

    it("[AC-2288-02] lower-case and multi-whitespace/newline/comment forms → danger", () => {
      for (const sql of [
        "update or replace t set id = 1 where rowid = 5",
        "UPDATE   OR\n  REPLACE t SET id = 1 WHERE rowid = 5",
        "UPDATE /* c */ OR REPLACE t SET id = 1 WHERE rowid = 5",
      ]) {
        expect(analyzeStatement(sql).severity).toBe("danger");
      }
    });

    // ── false-positive guards ────────────────────────────────────────────
    it("[AC-2288-03] the four non-deleting conflict algorithms stay bounded warn", () => {
      // Only REPLACE deletes the conflicting row. ROLLBACK / ABORT / FAIL
      // abort the statement and IGNORE skips the row, so the WHERE still
      // bounds the blast radius and the bounded-UPDATE tier is correct.
      for (const algorithm of ["ROLLBACK", "ABORT", "FAIL", "IGNORE"]) {
        const a = analyzeStatement(
          `UPDATE OR ${algorithm} t SET id = 1 WHERE rowid = 5`,
        );
        expect(a.kind).toBe("dml-update");
        expect(a.severity).toBe("warn");
        expect(isDangerous(a)).toBe(false);
      }
    });

    it("[AC-2288-04] the phrase inside a string literal → still dml-update / warn", () => {
      const a = analyzeStatement(
        "UPDATE notes SET body = 'UPDATE OR REPLACE' WHERE id = 1",
      );
      expect(a.kind).toBe("dml-update");
      expect(a.severity).toBe("warn");
    });

    it("[AC-2288-05] trailing UPDATE OR REPLACE in a batch → danger (worst tier wins)", () => {
      expect(
        analyzeStatement(
          "SELECT 1; UPDATE OR REPLACE t SET id = 1 WHERE rowid = 5",
        ).severity,
      ).toBe("danger");
    });

    it("[AC-2288-06] the CTE body form inherits the danger tier", () => {
      expect(
        analyzeStatement(
          "WITH x AS (UPDATE OR REPLACE t SET id = 1 WHERE rowid = 5 RETURNING id) SELECT * FROM x",
        ).severity,
      ).toBe("danger");
    });

    // Reason: #2288 — the Rust side compared whitespace-split tokens and
    // read `REPLACE"t"` as one word, so a quoted table name hugging
    // the keyword classified `Info` there while this `\b` anchor said danger,
    // and the enforcing layer is the Rust one (#1112). SQLite accepts all four
    // delimiters with nothing before them and each still DELETEs the
    // conflicting row. Both layers now match on the word boundary; this locks
    // the frontend half so the pair cannot drift back apart. (2026-08-16)
    it("[AC-2288-07] a quoted table name hugging REPLACE → still danger", () => {
      for (const [open, close] of [
        ['"', '"'],
        ["[", "]"],
        ["`", "`"],
        ["'", "'"],
      ]) {
        expect(
          analyzeStatement(
            `UPDATE OR REPLACE${open}t${close} SET b = 20 WHERE a = 1`,
          ).severity,
        ).toBe("danger");
        expect(
          analyzeStatement(`INSERT OR REPLACE INTO${open}t${close} VALUES (1)`)
            .severity,
        ).toBe("danger");
      }
      // The three words still have to be three words: a table actually NAMED
      // `OR REPLACE` is a bounded UPDATE, not a conflict clause.
      const named = analyzeStatement(
        'UPDATE "OR REPLACE" SET b = 20 WHERE a = 1',
      );
      expect(named.kind).toBe("dml-update");
      expect(named.severity).toBe("warn");
    });
  });

  // -------------------------------------------------------------------------
  // `isInfoStatement` heuristic (2026-05-09): added for the branch that
  // identifies INFO (read-only / metadata) statements right before the raw
  // editor mounts the WARN dialog, skipping the dialog and going straight
  // to IPC. INFO corpus = SELECT / WITH …SELECT / EXPLAIN / SHOW /
  // DESCRIBE / DESC.
  //
  // After the body was simplified to a direct `severity === "info"`
  // comparison (2026-05-09), the mapping is unchanged (kind="select" and
  // kind="info" both have severity:"info").
  // -------------------------------------------------------------------------

  describe("isInfoStatement (Sprint 255)", () => {
    // #1624 dedup (2026-07-22) — `isInfoStatement(a)` is the one-line
    // `a.severity === "info"` predicate, so re-verifying it across every
    // INFO input (SELECT / WITH…SELECT / EXPLAIN / EXPLAIN ANALYZE / SHOW /
    // DESCRIBE / DESC / lowercase / INSERT / CREATE TABLE / empty) only
    // re-tests the same mapping; those inputs' severity=info is already
    // pinned in the analyzeStatement contracts above. Collapsed to ONE
    // representative POSITIVE. The NEGATIVES stay: a write mis-classified as
    // "info" would skip the Safe-Mode dialog, so UPDATE WHERE / DELETE WHERE
    // (warn) → false and DROP (danger) → false MUST remain (P8 boundary).

    it("[AC-255-01a] info-severity statement (SELECT) → INFO (positive)", () => {
      expect(isInfoStatement(analyzeStatement("SELECT * FROM users"))).toBe(
        true,
      );
    });

    it("[AC-255-01j] UPDATE WHERE → NOT INFO (WARN candidate)", () => {
      expect(
        isInfoStatement(
          analyzeStatement("UPDATE users SET name = 'a' WHERE id = 1"),
        ),
      ).toBe(false);
    });

    it("[AC-255-01k] DELETE WHERE → NOT INFO (WARN candidate)", () => {
      expect(
        isInfoStatement(analyzeStatement("DELETE FROM users WHERE id = 1")),
      ).toBe(false);
    });

    it("[AC-255-01n] DROP TABLE → NOT INFO (STOP candidate, severity danger)", () => {
      expect(isInfoStatement(analyzeStatement("DROP TABLE users"))).toBe(false);
    });
  });
});

describe("sqlSafety — security-boundary classification (2026-07-17 audit)", () => {
  // Reason: an always-true predicate (WHERE 1=1) still classifies as warn,
  // not danger — the static classifier only checks WHERE *presence*; danger
  // promotion is deferred to the dynamic dry-run (sqlSafetyClassifier.ts
  // ~538-542). Pin so a future "evaluate the predicate" refactor does not
  // silently over-escalate. (2026-07-17)
  it("DELETE / UPDATE with a WHERE 1=1 predicate stay warn (not danger)", () => {
    const del = analyzeStatement("DELETE FROM t WHERE 1=1");
    expect(del.kind).toBe("dml-delete");
    expect(del.severity).toBe("warn");
    expect(isDangerous(del)).toBe(false);

    const upd = analyzeStatement("UPDATE t SET x = 1 WHERE 1=1");
    expect(upd.kind).toBe("dml-update");
    expect(upd.severity).toBe("warn");
    expect(isDangerous(upd)).toBe(false);
  });

  // Reason: `session_replication_role = local` disables FK/trigger firing the
  // same as `replica`; the integrity-switch-off regex covers both
  // (sqlSafetyClassifier.ts ~44 `REPLICA|LOCAL`). Existing tests pin only the
  // `replica` variant. (2026-07-17)
  it("SET session_replication_role = local → warn (integrity switch off)", () => {
    const a = analyzeStatement("SET session_replication_role = local");
    expect(a.kind).toBe("config-write");
    expect(a.severity).toBe("warn");
  });
});
