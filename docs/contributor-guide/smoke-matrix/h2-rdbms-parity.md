---
type: reference
description: H2 RDBMS(PostgreSQL·MySQL·MariaDB·SQLite·DuckDB) 패리티 스모크와 마감 감사 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H2 RDBMS Parity Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵 게이트는 [h2.md](/docs/roadmap/h2.md) 와 [h3.md](/docs/roadmap/h3.md), 제품 제한사항은 [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| PostgreSQL lane | `e2e/smoke/postgres*.spec.ts`, `e2e/smoke/erd-dense.spec.ts`, `src-tauri/tests/{schema,query}_integration.rs` | 최우선 RDBMS 레인. 탐색·편집·Explain·확장 자동완성(`pgcrypto`/`fuzzystrmatch`)·Safe Mode·취소·구조 DDL(테이블+인덱스)·dense ERD 스모크를 증명합니다([postgresql-query-workbench.md](/docs/contributor-guide/smoke-matrix/postgresql-query-workbench.md)). |
| RDBMS common history | `e2e/smoke/{history-source-5,mysql,mariadb}.spec.ts` | 소스 귀속 회귀 가드(`sidebar-prefetch`, `grid-edit` 배지 포함). |
| MySQL runtime, DDL & completion (#447, #529, #530, #870, #872) | `e2e/smoke/mysql.spec.ts`, `e2e/fixtures/mysql/query/seed.sql`, `src-tauri/tests/{mysql_integration,cancel_mysql}.rs`, `src/lib/sql/mysqlScriptingBoundary.test.ts`, `src/components/datagrid/sqlGenerator.test.ts`, `src/features/completion/sql/**` | 연결·탐색·SELECT·좁은 `CALL proc(scalar)`·DML 배치·백틱 행 편집·취소·제한 구조 DDL(테이블·인덱스·FK)·카탈로그 자동완성을 증명합니다. 미지원 스크립팅(`DELIMITER`, `LOAD DATA`, 루틴 본문)은 차단하며 트리거 CRUD·관리자는 범위 밖입니다. |
| MariaDB baseline, reuse & deltas (#448~#455, #531, #532, #870~#872) | `e2e/smoke/mariadb.spec.ts`, `e2e/fixtures/mariadb/query/seed.sql`, `src-tauri/tests/mariadb_{ddl_preview,returning_runtime}.rs`, `src/features/completion/sql/sqlCompletionRequest.test.ts` | 독립 MariaDB 엔진 스모크, 카탈로그(테이블·뷰·컬럼·인덱스·FK·루틴, CHECK `>= 10.2.1`), MySQL-family 공유 경로 감사, `RETURNING` 델타(자동완성 `< 10.0.5` 억제, `mariadb:11` 실행 시 서버 적용·어댑터 반환 행 없음 특성화)를 증명합니다. |
| SQLite file DBMS (#456, #462, #533, #534, #1804) | `e2e/smoke/sqlite.spec.ts`, `e2e/fixtures/sqlite/query/seed.sql`, `src-tauri/tests/sqlite_{connection_command,browse_query_adapter}.rs` | 파일 생성/열기·탐색·조회·쓰기 DML·PK 행 편집·읽기 전용 거부·내부 앱 DB 분리·네이티브 DDL(#1804)을 증명합니다([sqlite-file-dbms.md](/docs/contributor-guide/smoke-matrix/sqlite-file-dbms.md)). |
| DuckDB `.duckdb` runtime (#463, #1070) | `e2e/smoke/duckdb.spec.ts`, `e2e/fixtures/duckdb/query/seed.sql`, `src-tauri/tests/duckdb_browse_query_adapter.rs`, `src-tauri/table-view-core/src/db/duckdb/ddl.rs` | `.duckdb` 열기·탐색·SELECT·히스토리·쓰기 DML·읽기 전용 거부를 스모크로, ADR 0051 Stage 2 구조 DDL(#1070)을 Rust 왕복 테스트로 증명합니다([h3-duckdb-file-analytics.md](/docs/contributor-guide/smoke-matrix/h3-duckdb-file-analytics.md)). |
| RDBMS conformance / version gate | `src/types/{adapterConformance,dataSourceVersionCapabilities}.test.ts`, `src-tauri/tests/backend_adapter_contract_profile.rs` | 버전 의존 capability 는 라이브 서버 버전 컨텍스트 제공 시에만 활성화합니다. |
