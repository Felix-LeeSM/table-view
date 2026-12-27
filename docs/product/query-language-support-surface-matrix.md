---
type: ProductReference
title: "Query Language Support: Surface Matrix"
description: 지원 DBMS 11개 표면별 쿼리 언어 지원 범위와 현재 경계를 정리합니다.
tags: [layer:L3, topic:query-language]
updated: 2026-11-19
---

# Current Product Surface

[`query-language-support.md`](query-language-support.md)의 하위 페이지입니다.

## PostgreSQL SQL

**Support**: 가장 강한 SQL 파서·Safe Mode·자동완성(설치된 확장 기반 `pgcrypto`, `uuid-ossp`, `postgis`, `pgvector`, `citext`, `hstore`, `pg_trgm`, `fuzzystrmatch` 팩)·Explain·cancellation·Structure table+index DDL과 routine desktop smoke.
**Boundary**: Full PL/pgSQL bodies, arbitrary extension semantics, broad MERGE, roles/users, extension management, import/export, and broader structured DDL parity are not modeled.

## MySQL SQL

**Support**: connect, catalog(MySQL `>= 8.0.16` CHECK 힌트), raw query, DML batch, `CALL proc(scalar)`, PK row edit, cancel, table/index/constraint DDL, catalog-aware backtick 자동완성, routine desktop smoke.
**Boundary**: Stored routine/event bodies, broad `CALL` expressions, scripting, `DELIMITER`, `LOAD DATA`, trigger CRUD, DB-level backup/restore are unsupported.

## MariaDB SQL

**Support**: Distinct `mariadb` profile과 MariaDB engine smoke, CHECK 힌트(`>= 10.2.1`), `RETURNING` 키워드 자동완성(`>= 10.0.5` 또는 unknown version) 및 구조적 Safe Mode tier.
**Boundary**: `RETURNING` returned-row runtime guarantee, broader MariaDB-only syntax, procedure body authoring, trigger CRUD, admin/import/export are out of scope.

## SQLite SQL

**Support**: 파일 연결, 읽기·쓰기 가능 DML, 배치·dry-run, PK row edit, 네이티브 DDL(`CREATE/DROP TABLE`, `RENAME TO`, `ADD/DROP COLUMN`, `CREATE/DROP INDEX`), JSON1/FTS5 읽기 자동완성, non-executable sqlite-cli dot-command 제안.
**Boundary**: Raw SQL DDL, 테이블 재구성이 필요한 컬럼 정의 변경(Columns 탭 Edit disabled + 툴팁) 및 독립 제약(Constraints 탭 없음), 중첩 JSON 편집, `load_extension()`, sqlite-cli 실행은 미지원.

## DuckDB SQL

**Support**: `.duckdb` 파일 쿼리와 등록된 로컬 CSV/Parquet/JSON/NDJSON(`FILE` 히스토리 라벨, 경로 마스킹), 쓰기 가능 연결의 grid row edit·네이티브 DDL(테이블·컬럼·인덱스, ADR 0051 Stage 1/2 #1070), 별도 Runtime Happy Path smoke 2종.
**Boundary**: Constraint add/drop(Stage 2b), identity 컬럼, multi-statement 트랜잭션(Stage 3)은 미구현이며 those controls stay hidden (`ddl.alterConstraint` / `ddl.identityColumn` false). `COPY`, `ATTACH`/`DETACH`, 확장 설치·로드는 차단.

## MongoDB Mongosh/MQL

**Support**: Whitelisted `db...` 명령, BSON 리터럴, `find`/`sort`/`skip`/`limit`, aggregate, catalog-aware 자동완성, destructive 확인, transaction helper 차단, routine desktop smoke.
**Boundary**: Arbitrary JS, `use`/`show`, 다중 구문, 미지원 cursor helper, native document-first result panel은 범위 밖.

## Redis command & Valkey `redis-command` target

**Support**: Redis와 Valkey 모두 Rust/WASM 허용 목록 명령 자동완성(Valkey는 proven rows), scan-cache 기반 키 제안, `KvMutationPanel` string/hash/list/set/zset 쓰기(#1075), bounded stream reader, Runtime Happy Path smoke. Valkey completion key suggestions stay hidden for unpromoted command families.
**Boundary**: Language-core 파서 소유권, 전체 CLI/admin, cluster/pubsub/modules, consumer-group, Valkey 전체 Redis 호환은 미지원.

## Search DSL

**Support**: Elasticsearch/OpenSearch live HTTP 연결, 카탈로그, bounded `_search`, `_search` `profile` ExplainViewer(#2153/#2198), delete-by-query preview + Safe Mode confirm 뒤 live `_delete_by_query` 실행(#1076), product-scoped TS 자동완성, Runtime Happy Path smoke.
**Boundary**: Language-core 파서/자동완성, `_explain` 엔드포인트, index/settings admin API, wildcard/`_all` 삭제는 보류.

## MSSQL SQL

**Support**: Bounded catalog/query/cancel/tabular runtime + PK row edit(#903) + bounded structured DDL(#1071) + `switchDatabase`(#2094). #907 Runtime Happy Path smoke covers representative connect, seeded catalog browse, SELECT/DML, destructive Safe Mode confirmation, cancellation, and grid edit.
**Boundary**: Admin/security/backup/jobs, SQLCMD/procedure-body scripting, full T-SQL semantics remain out of scope.

## Oracle SQL

**Support**: Bounded #905/#906 catalog/query/cancel/tabular runtime + PK row edit + bounded structured DDL & service-name switch(#1072) + bounded Safe Mode/editor assistance. #907 Runtime Happy Path smoke covers representative service-name connect, seeded catalog/routine browse, SELECT/DML, destructive Safe Mode confirmation, cancellation, and grid edit.
**Boundary**: Full Oracle SQL parser/completion promotion remains unclaimed. Raw DDL/admin, PL/SQL authoring, trigger DDL, advanced auth, DB-level import/export remain out of scope.
