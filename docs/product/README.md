---
type: ProductReference
title: Product State
description: 현재 지원하는 12개 DBMS allow-list, 연결 폼 소유자, DB scope 의미론, KV mutation 진입점을 정의합니다.
tags: [layer:L3, topic:product]
updated: 2026-11-19
---

# Product State

현재 제품 상태와 지원 범위의 SOT입니다. 미래 목표와 승격 후보는 [`docs/ROADMAP.md`](../ROADMAP.md)를 확인합니다. 전체 하위 페이지 목록은 [`index.md`](index.md)에 있습니다.

## Profile Registry Boundary

`src/types/dataSource.ts`의 `DATA_SOURCE_PROFILES`는 모든 `DatabaseType` identity를 포함하지만, profile 존재가 runtime support claim은 아닙니다. 현재 connection dialog와 runtime connection support는 `src/types/dataSource.ts`의 `getConnectionSupportedDatabaseTypes` / `isConnectionSupportedDatabaseType`이 `capabilities.connection.test`로 판정한 12개 source로 제한됩니다. Legacy compatibility list인 `src/features/connection/model.ts`의 `SUPPORTED_DATABASE_TYPES`도 같은 12개 allow-list를 유지합니다: PostgreSQL, MySQL, MariaDB, SQLite, DuckDB, MSSQL, Oracle, MongoDB, Redis, Valkey, Elasticsearch, OpenSearch.

Connection form SOT는 `src/features/connection/components/ConnectionDialog/ConnectionDialogBody.tsx`의 `renderDbmsFields` switch입니다. PostgreSQL은 `PgFormFields`, MySQL/MariaDB는 `MysqlFormFields`, MSSQL은 `MssqlFormFields`, Oracle은 `OracleFormFields`, Elasticsearch/OpenSearch는 `SearchFormFields`, MongoDB는 `MongoFormFields`, Redis/Valkey는 `RedisFormFields`, SQLite/DuckDB는 `SqliteFormFields`를 씁니다. MSSQL 과 Oracle, Search 는 Pg form 을 재사용한다는 claim 을 하지 않는다.

폼은 `기본`, `고급`, `SSH/SSL` 세그먼트로 나뉘며(`src/features/connection/components/forms/formSection.ts`), 파일 연결(SQLite/DuckDB)에는 `SSH/SSL` 세그먼트가 없습니다. 새 support claim은 `docs/product/**`와 symbol/path 소유자를 직접 갱신합니다; line-number references are not stable SOT.

## Database Scope Semantics

- **RDB**: `connection.switchDatabase`가 true인 PostgreSQL, MySQL, MariaDB, SQL Server(#2094), Oracle(#1072, 서비스명 재접속, SID·TNS 프로필 fail-closed, `CDB$ROOT`/`PDB$SEED` 제외)은 상단 `DbSwitcher`를 connection-global active DB로 씁니다. SQLite/DuckDB는 file/session scope 고정입니다.
- **KV (Redis/Valkey)**: 상단 `DbSwitcher`를 connection-global numeric DB index로 씁니다(`KvAdapter::switch_database`).
- **MongoDB**: 전역 `DbSwitcher` 대신 탭별 `TabDbChip`(`tab.database`)이 scope를 소유합니다.
- **Search (Elasticsearch/OpenSearch)**: DB 전환 없이 sidebar/query target에서 index/alias/data stream scope를 선택합니다.

## KV Mutation Entry Points

Redis/Valkey key action과 값 편집(`KvMutationPanel`)은 선택된 키의 오른쪽 detail 탭(`KvKeyDetailPanel`)에 위치하며, `KvSidebar`는 scan과 key 선택만 담당합니다. 삭제는 Safe Mode confirm gate를 거칩니다.

## 관련 문서

- [`supported-workflow-summary.md`](supported-workflow-summary.md) · [`current-support-snapshot.md`](current-support-snapshot.md) · [`current-boundaries.md`](current-boundaries.md) · [`known-limitations.md`](known-limitations.md) · [`query-language-support.md`](query-language-support.md)
- 아키텍처(L2): [`data-source/memory.md`](/memory/engineering/architecture/data-source/memory.md) · [`adding/memory.md`](/memory/engineering/architecture/data-source/adding/memory.md)
