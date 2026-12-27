---
type: ProductReference
title: SQL Source Support Breakdowns
description: PostgreSQL, MySQL, MariaDB의 runtime, parser/safety, completion, routine smoke 세부 분리 기준을 정리합니다.
tags: [layer:L3, topic:query-language]
updated: 2026-11-19
---

# SQL Source Support Breakdowns

[`query-language-support.md`](query-language-support.md)의 하위 페이지입니다.

## PostgreSQL SQL

- **Runtime**: connection, catalog/table data, raw SELECT/EXPLAIN, plan-only `EXPLAIN (FORMAT JSON)`, DML batch, cancellation, raw-query grid edit 활성.
- **Parser / safety**: bounded SQL 슬라이스, destructive/warn/info 분류, raw DDL preview, EXPLAIN 내부 구문 분석(확장 구문은 구조적 허용).
- **Completion**: 기본 SQL, 스키마 객체, shell/meta, 설치된 확장 팩(`pgcrypto`, `fuzzystrmatch` 등).
- **Routine smoke**: Ubuntu Runtime Happy Path가 connect/browse/edit/query, Explain, 확장 자동완성, Safe Mode, cancellation을 검증.

## MySQL SQL

- **Runtime**: connection, browse, SELECT, DML batch, cancel, backtick 기반 PK-projected row edit 활성.
- **Parser / safety**: 공통 SQL + MySQL-family(`LIMIT offset,count`, `ON DUPLICATE KEY UPDATE`, narrow `CALL proc(scalar)`). 저장 루틴 본문, `DELIMITER`, `LOAD DATA`는 명시 미지원.
- **Completion**: Rust/WASM 카탈로그 기반 schema/table/view/column/routine 자동완성(에디터 보조 전용).
- **Routine smoke**: connect, browse, SELECT, DML batch, row edit, cancel/retry, Structure table/index/FK DDL preview/execute/readback 검증.

## MariaDB SQL

- **Runtime & Shared Paths**: `mariadb` 프로필과 별도 엔진 smoke를 유지하면서 `MysqlAdapter::new_mariadb()`, `src-tauri/table-view-core/src/db/mysql/**`, `MYSQL_FAMILY_CAPABILITIES`를 의도적으로 공유.
- **MariaDB Deltas**: CHECK 힌트는 `>= 10.2.1`, `RETURNING` 키워드 자동완성은 `>= 10.0.5`(미만 버전 억제) 및 구조적 Safe Mode 분류만 제공(`mariadb:11`에서 `DELETE ... RETURNING`은 DML envelope 반환, returned-row claim 없음).
- **Routine smoke**: MariaDB 엔진 픽스처 기준 connect, catalog/workbench browse, SELECT, DML batch, row edit, cancel/retry, Structure table/index/FK DDL 검증.
