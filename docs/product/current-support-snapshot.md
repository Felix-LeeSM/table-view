---
type: ProductReference
title: Current Support Snapshot
description: 지원 DBMS 12종과 candidate 패러다임의 runtime, parser/safety, completion 현재 지원 스냅샷입니다.
tags: [layer:L3, topic:product]
updated: 2026-11-19
---

# Current Support Snapshot

| DBMS | Parser / safety | Completion |
|---|---|---|
| [PostgreSQL](#postgresql) | strong bounded subset | WASM-first + installed-extension-gated packs |
| [MySQL](#mysql) | bounded parser/Safe Mode slice; constraint version-gated | Rust/WASM MySQL-family + current-catalog |
| [MariaDB](#mariadb) | MySQL-family parser/Safe Mode + MariaDB profile | Rust/WASM MySQL-family + version-aware `RETURNING` |
| [SQLite](#sqlite) | bounded parser/Safe Mode; raw DDL rejected | Rust/WASM built-in + cached schema + sqlite-cli |
| [DuckDB](#duckdb) | DuckDB SQL/file analytics guardrails | Rust/WASM DuckDB + cached schema |
| [MongoDB](#mongodb) | whitelisted mongosh/MQL | Rust/WASM + cached catalog |
| [Redis](#redis) | backend KV guardrails + allowlist + typed confirm | Rust/WASM bounded command + type-filtered keys |
| [Valkey](#valkey) | Redis-compatible allowlist + typed confirm (#1075) | Rust/WASM proven Valkey subset + key hints |
| [Elasticsearch/OpenSearch](#elasticsearchopensearch) | index-catalog-first, mapping/search & destructive-plan guardrails | Backend Search DSL validator + bounded TS completion |
| [MSSQL](#mssql) | bounded parser/Safe Mode unsupported-boundary recognition | bounded editor assistance |
| [Oracle](#oracle) | bounded static Safe Mode classification | bounded editor assistance |
| [Candidates](#candidates) | deferred language ids only | deferred |

## PostgreSQL

**Runtime**: strong. Routine desktop smoke covers connect/browse/edit/query, Explain, seeded `pgcrypto`/`fuzzystrmatch` completion gating, Safe Mode, raw DDL preview, grid-edit preview, cancellation/retry, Structure table+index DDL, and PG CSV row-level import (#1640). roles/users, extension management, DB-level import/export, broader admin, and broader structured DDL parity are not guaranteed; activity/slow-query panels are capability-gated auto-polling dashboards without disk persistence.

## MySQL

**Runtime**: active. Connection, catalog browse, raw query, DML batch, PK-projected row edit, cancellation, and bounded table/index/constraint DDL are active with routine desktop smoke. CHECK hints require MySQL `>= 8.0.16`. Stored routine/event bodies, broad `CALL`, scripting, `DELIMITER`, `LOAD DATA`, trigger CRUD, and DB-level dump parity remain out of scope.

## MariaDB

**Runtime**: active through distinct MariaDB engine smoke. Shares the MySQL-family adapter with MariaDB-specific smoke seed, CHECK hints (`>= 10.2.1`), and keyword-level `RETURNING` completion (`>= 10.0.5` or unknown version). `DELETE ... RETURNING` returns a DML envelope without returned rows; runtime `RETURNING` row return is not claimed.

## SQLite

**Runtime**: file adapter + writable-file DML + native DDL. User adapter is separated from internal app SQLite state. SQLite structured DDL covers what SQLite runs natively (`CREATE TABLE`, `DROP TABLE`, `ALTER TABLE … RENAME TO`, `ADD COLUMN`, `DROP COLUMN`, `CREATE INDEX`, `DROP INDEX`). Changing existing column type/NOT NULL/DEFAULT (disabled per-row Edit with tooltip) and standalone constraints (no Constraints tab), raw SQL DDL, nested JSON edit, sqlite-cli execution, and extensions remain unsupported.

## DuckDB

**Runtime**: RDBMS file adapter + registered local analytics query. Separate Runtime Happy Path smokes cover `.duckdb` and registered local CSV/Parquet/JSON/NDJSON (`FILE` history label, local paths redacted). Writable connections expose grid row edit and native table/column/index DDL (ADR 0051 Stage 1/2, #1070). Constraint add/drop, identity column, multi-statement transaction, `COPY`, `ATTACH`/`DETACH`, and extension load remain blocked/deferred.

## MongoDB

**Runtime**: whitelisted document workflow. Catalog metadata, document query/edit with MQL preview, catalog-aware autocomplete, bulk/index/validator slices, cancellation, and destructive confirmations are active with Runtime Happy Path smoke. Arbitrary JavaScript, shell helpers, unsupported cursor helpers, and native document-first panels remain follow-up.

## Redis

**Runtime**: active KV runtime. Key browser, value preview, bounded stream reader, string/hash/list/set/zset mutation panel, guarded KV primitives, bounded command allowlist/completion, and Runtime Happy Path smoke are active. Full CLI/admin parity, consumer-group stream UI, cluster/pubsub/modules/consumer-group management, multi-key destructive commands, and language-core parser ownership remain follow-up.

## Valkey

**Runtime**: active KV runtime sharing the Redis string plus hash/list/set/zset KvMutationPanel write surface (#1075), bounded stream reader, proven-row command completion, and Runtime Happy Path smoke (`e2e/fixtures/valkey/kv/seed.json`). Valkey collection-write smoke coverage and full Redis compatibility are not claimed.

## Elasticsearch/OpenSearch

**Runtime**: live HTTP connection, index-catalog-first workbench, bounded live `_search`, backend Search DSL validator, `_search` `profile` ExplainViewer (#2153/#2198), delete-by-query safety planning, and live `_delete_by_query` execution behind the Safe Mode confirm gate (#1076) with Runtime Happy Path smoke for both products. Index/settings admin APIs, global audit/admin/security dashboards, `_explain`, and wildcard/`_all` deletes remain deferred.

## MSSQL

**Runtime**: SQL-auth/TDS connection, catalog/query/cancel/tabular runtime, PK-projected row edit (#903), Runtime Happy Path smoke (#907), bounded structured table/index/constraint DDL (#1071), and `switchDatabase` (#2094). Named instances, Windows/Azure AD auth, admin/security/jobs, DB-level import/export, full T-SQL parity, and SQLCMD scripting remain unclaimed.

## Oracle

**Runtime**: service-name lifecycle, bounded catalog/query/cancel/tabular runtime (#905), PK-projected row edit (#906), Runtime Happy Path smoke (#907), bounded structured table/index/constraint DDL and service-name database switching (#1072, SID/TNS profiles fail-closed, `CDB$ROOT`/`PDB$SEED` excluded). Raw DDL/admin, PL/SQL body/package authoring, trigger DDL, advanced auth, DB-level import/export, and full parser/completion promotion remain unclaimed.

## Candidates

Cassandra/Scylla, DynamoDB, graph, vector, stream remain candidate-only with no active runtime or smoke claim.
