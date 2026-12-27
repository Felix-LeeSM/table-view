---
type: ProductReference
title: "Known Limitations: RDBMS Sources"
description: PostgreSQL, MySQL, MariaDB, SQLite, DuckDB, MSSQL, Oracle의 현재 제품 제한과 지원 경계를 정리합니다.
tags: [layer:L3, topic:product-limitations]
updated: 2026-11-19
---

# Known Limitations: RDBMS Sources

관계형 엔진별 지원 경계입니다. 인덱스는 [`known-limitations.md`](known-limitations.md)를 봅니다.

## PostgreSQL

가장 강한 active RDBMS lane입니다. Routine desktop smoke는 connect, browse, edit/query, Explain, `pgcrypto`/`fuzzystrmatch` 확장 자동완성, Safe Mode, raw DDL preview, grid-edit, cancellation/retry, Structure table+index DDL을 증명합니다. CSV row-level import(#1640)와 읽기 전용 cross-table 값 검색(#1525)은 PostgreSQL 전용입니다. PL/pgSQL 작성, 광범위한 MERGE, DB-level backup/restore, role/user/extension 관리 UI, 세션 kill, full profiler/activity admin parity는 범위 밖입니다.

## MySQL / MariaDB

MySQL과 MariaDB는 각각 별도 Runtime Happy Path smoke(connect, browse, SELECT, `CALL proc(scalar)`, DML batch, row edit, cancel/retry, table/index/constraint DDL)를 갖습니다. CHECK 힌트는 MySQL `>= 8.0.16`, MariaDB `>= 10.2.1`에서 활성입니다. 읽기 전용 `mysql.user` 조회(#1077 Stage 2, MariaDB 10.4+ 필수)와 vendor-restorable schema dump(binary `X'<hex>'` 포함, #1641/#1677)를 지원합니다. Structure trigger create/drop controls stay hidden for MySQL-family sources because trigger body authoring is raw-SQL-only. 문자열 리터럴 이스케이프는 기본 `sql_mode`를 전제하므로 `NO_BACKSLASH_ESCAPES`에서는 `\`가 이중 저장됩니다(#2612). MariaDB `RETURNING`은 자동완성(`>= 10.0.5`)·파서 수준만 지원하며 returned-row runtime claim은 하지 않습니다. 저장 루틴 본문 작성, `DELIMITER`, `LOAD DATA`, role write 관리는 미지원입니다.

## SQLite

쓰기 가능 파일에서 DML, PK row edit, 네이티브 DDL(`CREATE TABLE`, `DROP TABLE`, `ALTER TABLE … RENAME TO`, `ADD COLUMN`, `DROP COLUMN`, `CREATE INDEX`, `DROP INDEX`)과 Runtime Happy Path smoke를 지원합니다. 컬럼 타입·NOT NULL·DEFAULT 변경(Columns 탭 per-row Edit disabled + 툴팁)과 독립 제약 추가·삭제(Constraints 탭 미렌더), raw SQL DDL, 중첩 JSON 편집, sqlite-cli 실행, 확장은 미지원입니다.

## DuckDB

`.duckdb` 파일과 등록된 로컬 CSV/Parquet/JSON/NDJSON(`FILE` 히스토리 라벨, 로컬 경로 마스킹)을 별도 Runtime Happy Path smoke로 검증합니다. 쓰기 가능 연결에서 grid row edit과 네이티브 DDL(테이블·컬럼·인덱스, ART 인덱스 전용, ADR 0051 Stage 1/2 #1070)을 지원합니다. Constraint add/drop(Stage 2b), identity 컬럼(Stage 2b), 다중 문장 트랜잭션(Stage 3)은 미구현이며 constraint controls and the Identity checkbox stay hidden (`ddl.alterConstraint` / `ddl.identityColumn` false). `COPY`, `ATTACH`/`DETACH`, 확장 설치·로드는 차단됩니다.

## MSSQL

MSSQL runtime support now covers SQL-auth/TDS connection, catalog browse/schema/indexes/constraints/relationships, query, multi-statement execution, cancellation, tabular result rendering, and editRows through the frontend SQL batch path with primary-key projection. #907 Runtime Happy Path smoke covers representative connect, seeded catalog browse, SELECT/DML, destructive Safe Mode confirmation, cancellation, and grid edit. `switchDatabase`(#2094)와 T-SQL schema dump(`N'...'`, `0x<hex>`, #1642/#1677)가 활성입니다. Bounded structured table/index/constraint DDL is now wired through the shared StructurePanel path (#1071). Admin/security/jobs and user/role write management (create/alter/drop), DB-level import/backup/restore, profiler/activity dashboards, full T-SQL semantic parity, full workbench parity, and SQLCMD/meta-command/procedure-body scripting remain unsupported; a read-only users/roles listing from `sys.server_principals` (login/role name + capability flags, never `password_hash`) is available (#1077 Stage 2). (`VIEW ANY DEFINITION` probe 통과 후에도 per-principal DENY가 걸린 로그인은 누락될 수 있으며 `##MS_*` 내부 principal은 제외.)

## Oracle

Oracle supports service-name lifecycle plus a bounded #905/#906 catalog/query/cancel/tabular/edit-row runtime slice. #907 Runtime Happy Path smoke covers representative service-name connect, seeded catalog/routine browse, SELECT/DML, destructive Safe Mode confirmation, cancellation, and grid edit. Bounded structured table/index/constraint DDL is now wired through the shared StructurePanel path (#1072). 서비스명 재접속 기반 DB 전환(#1072, SID·TNS fail-closed, `CDB$ROOT`/`PDB$SEED` 제외), ANSI schema dump(`HEXTORAW`, #1674, DATE/TIMESTAMP round-trip 미보장), SID·wallet mTLS(`ewallet.pem`, #1065), TNS connect descriptor·wallet-less 1-way TCPS(#2154, `require` 거부, wallet+TLS 동시 지정 거부)를 지원합니다. Full Oracle SQL parser/completion promotion remains unclaimed. `tnsnames.ora` alias, `cwallet.sso`/`ewallet.p12`, raw DDL/admin, PL/SQL 본문 작성, trigger DDL, DB-level backup/restore는 미지원입니다.

## Related

- [`known-limitations.md`](known-limitations.md) · [`current-support-snapshot.md`](current-support-snapshot.md) · [`../ROADMAP.md`](../ROADMAP.md)
