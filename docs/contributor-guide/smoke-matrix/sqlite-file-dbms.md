---
type: reference
description: SQLite 로컬 파일 생명주기, 쓰기 DML, 카탈로그, 행 편집, 네이티브 DDL 및 미지원 ALTER 스모크 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# SQLite File DBMS Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h2.md](/docs/roadmap/h2.md), 제한사항은 [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| Routine desktop E2E (#456) | `e2e/smoke/sqlite.spec.ts`, `e2e/fixtures/sqlite/query/seed.sql` | 파일 생성·열기, 테이블 탐색, 읽기 조회, 쓰기 DML, 행 편집, 읽기 전용 거부, 내부 앱 상태 DB 거부를 증명합니다. |
| File connection & writable DML (#458) | `src-tauri/table-view-core/src/db/adapters/sqlite/{connection,queries,batch}.rs`, `src-tauri/tests/sqlite_{connection_command,browse_query_adapter}.rs`, `src/features/connection/components/forms/SqliteFormFields.test.tsx` | 절대 경로 검증, 읽기 전용 모드, 트랜잭션 DML 배치, dry-run 롤백, 취소, raw SQL DDL 어댑터 거부를 덮습니다. |
| Catalog & row edit (#457, #459) | `src-tauri/table-view-core/src/db/adapters/sqlite/connection.rs`, `src/components/schema/SchemaTree.{dbms-shape,rowcount}.test.tsx`, `src/components/datagrid/sqlGenerator.test.ts` | `main`, 테이블·행 수·컬럼·FK·인덱스·뷰와 쓰기 가능 파일 PK 스칼라 행 편집을 덮습니다. 중첩 JSON 편집·스토어드 함수·전체 제약 패리티는 미지원입니다. |
| Native DDL & unsupported ALTER (#460, #1804) | `src-tauri/table-view-core/src/db/adapters/sqlite/{mod,ddl,ddl_native,ddl_errors}.rs`, `src-tauri/tests/sqlite_browse_query_adapter.rs` | 쓰기 가능 파일에서 네이티브 DDL(`create_table`/`create_table_plan`, `drop_table`, `rename_table`, `add_column`, `drop_column`, `create_index`, `drop_index`, `alter_table` `Add`/`Drop`)을 실행합니다. 12-step 테이블 재구축이 필요한 `add_constraint`, `drop_constraint`, `ColumnChange::Modify` 는 preview 단계부터 `Unsupported` 로 거부합니다(2026-07-25 결정). 조건부 `ADD`/`DROP COLUMN` 실패는 실행 후 `ddl_errors.rs` 가 매핑합니다. |
| Completion, docs & coverage (#461, #462, #533, #534) | `src-tauri/sql-parser-core/src/completion/completion_tests.rs`, `src/features/completion/sql/**`, `src/lib/sql/sqlWasmArtifact.test.ts` | 키워드·카탈로그·비실행 `sqlite-cli` dot-command 어휘를 제공합니다. 확장 시맨틱 및 DuckDB 파일 분석은 분리 유지합니다([h3-duckdb-file-analytics.md](/docs/contributor-guide/smoke-matrix/h3-duckdb-file-analytics.md)). |
