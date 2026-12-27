---
type: ProductReference
title: Current Boundaries
description: DBMS별 현재 지원 경계, staged admin parity 범위, DuckDB 파일 프라이버시, candidate-only 패러다임 계약을 정의합니다.
tags: [layer:L3, topic:product]
updated: 2026-11-19
---

# Current Boundaries

- **새 `DatabaseType` freeze (ADR 0060)**: 새 `DatabaseType` 추가는 기존 지원 DBMS 하나가 query/workbench parity lane을 통과할 때까지 보류합니다. 이미 지원 중인 엔진의 capability 확장은 이 제약 밖이나, 각 support claim은 source별 runtime/parser/completion/edit/fixture/e2e evidence가 필요합니다.
- **Staged Admin Parity (#1077)**: extension management UI, schema diff/migration preview, deep profiler는 scope 밖입니다. Stage 1(SQL-file import 16 MiB cap, grid export, tabular JSON export #1638, PG CSV row-level import #1639/#1640)과 Stage 2(PG `pg_roles` 읽기 전용 users/roles 조회)가 출하되었으며, 16 MiB 초과 `.sql` streaming restore, DuckDB `COPY`, DB-level backup/restore는 여전히 out-of-scope입니다.
- **PostgreSQL**: 가장 강한 active parity lane으로 connect/browse/edit/query, Explain, `pgcrypto`/`fuzzystrmatch` 확장 자동완성, Safe Mode, raw DDL preview, grid edit, cancellation/retry를 routine desktop smoke로 검증합니다.
- **MySQL / MariaDB**: 각각 별도 runtime smoke baseline(connect, browse, SELECT, DML batch, row edit, cancel/retry, table/index/constraint DDL preview/confirm)을 갖습니다. MySQL `>= 8.0.16`과 MariaDB `>= 10.2.1`에서 CHECK 힌트를 노출하며, MariaDB `RETURNING`은 자동완성·파서 수준만 지원하고 returned-row runtime claim은 하지 않습니다.
- **SQLite**: 파일 생성·열기, 읽기 전용 모드, 카탈로그·테이블 탐색, DML, PK-projected row edit, 네이티브 DDL(`CREATE TABLE`, `DROP TABLE`, `ALTER TABLE … RENAME TO`, `ADD COLUMN`, `DROP COLUMN`, `CREATE INDEX`, `DROP INDEX`)을 지원합니다. 테이블 재구성이 필요한 컬럼 정의·독립 제약 변경, sqlite-cli 실행, 중첩 JSON 편집은 미래 승격 대상입니다.
- **DuckDB**: 로컬 `.duckdb` 및 등록된 CSV/Parquet/JSON/NDJSON 파일 경로는 세션 메모리에만 유지하며 payload와 에러에서 로컬 절대 경로를 마스킹합니다. 성공한 소스 쿼리는 `FILE` 히스토리 라벨을 남기며, `COPY`, `ATTACH`/`DETACH`, 확장 설치·로드는 adapter가 차단합니다.
- **Routine Runtime Smoke**: GitHub Runtime Happy Path가 PostgreSQL, MySQL, MariaDB, SQLite, DuckDB, MongoDB, Redis, Valkey, Elasticsearch, OpenSearch, MSSQL, Oracle을 검증합니다.
- **Candidate-Only 패러다임**: Cassandra/Scylla(`wide-column`), DynamoDB(`cloud-document`), Graph(`graph`), Vector(`vector`), Stream(`stream`)은 계약과 fixture/live evidence 확정 전까지 active runtime으로 승격하지 않습니다.

상세 제한 목록은 [`known-limitations.md`](known-limitations.md)를 확인합니다.
