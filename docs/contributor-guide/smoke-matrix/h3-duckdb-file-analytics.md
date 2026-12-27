---
type: reference
description: H3 DuckDB .duckdb 런타임 및 등록 파일 분석 스모크·프라이버시·차단 게이트 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H3 DuckDB And File Analytics Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h3.md](/docs/roadmap/h3.md), 제한사항은 [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| Modeling boundary | `src/types/dataSource.test.ts`, [docs/ROADMAP.md](/docs/ROADMAP.md) | DuckDB 는 `rdb` + `file` connection kind 로 유지하며 별도 file-SQL 패러다임을 도입하지 않습니다. |
| `.duckdb` runtime & DDL | `e2e/smoke/duckdb.spec.ts`, `e2e/fixtures/duckdb/query/seed.sql`, `src-tauri/table-view-core/src/db/duckdb{.rs,/ddl.rs}`, `src-tauri/tests/duckdb_browse_query_adapter.rs` | `.duckdb` 열기·카탈로그·SELECT·쓰기 DML·읽기 전용 거부를 스모크로 증명합니다. ADR 0051 Stage 2 구조 DDL(#1070)은 Rust 왕복 근거이며 스모크 승격과 Stage 2b(제약·identity)는 후속입니다. |
| Local file registration, metadata & SELECT (#465, #468, #875, #877, #879) | `e2e/smoke/duckdb-file-analytics.spec.ts`, `e2e/fixtures/duckdb/file-analytics/sales.csv`, `src/components/query/DuckdbFileAnalyticsDialog.test.tsx`, `src/components/schema/SchemaTree.dbms-shape.test.tsx`, `src/lib/tauri/fileAnalytics.test.ts`, `src-tauri/tests/duckdb_file_analytics.rs` | CSV/Parquet/JSON/NDJSON 활성 세션 등록·미리보기·alias 메타데이터·다이얼로그/전역 에디터 SELECT·`FILE`/`file-analytics` 히스토리 배지·절대 경로 비노출을 증명합니다. 자동 import/export 는 범위 밖입니다. |
| Privacy & export boundary | `src-tauri/tests/duckdb_file_analytics.rs`, [docs/product/README.md](/docs/product/README.md) | 공개 페이로드는 alias·파일명·종류·크기·컬럼·미리보기 SQL 만 노출하며 절대 경로를 제거합니다. |
| Extension / external-file / `COPY` blocklist | `src-tauri/table-view-core/src/db/duckdb.rs`, `src-tauri/tests/duckdb_{browse_query_adapter,file_analytics}.rs`, [query-language-support.md](/docs/product/query-language-support.md) | `INSTALL`/`LOAD`, 확장 헬퍼, `COPY`, `ATTACH`/`DETACH`, 민감한 capability 설정, replacement scan, raw 외부 파일 함수를 어댑터에서 차단하며 자동완성에서도 제안하지 않습니다. |
| Coverage & docs recheck (#535, #536) | `src/features/completion/sql/**`, `src/lib/sql/sqlCompletionWasm.test.ts`, `src-tauri/sql-parser-core/src/completion/completion_tests.rs` | 런타임 스모크, 파서·Safe Mode 차단, 자동완성, 픽스처 근거, 향후 자동 import/export 게이트를 문서 전반에서 분리 유지합니다. |
