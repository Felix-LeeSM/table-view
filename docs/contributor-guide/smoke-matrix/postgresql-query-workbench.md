---
type: reference
description: PostgreSQL 쿼리·카탈로그·Safe Mode·확장 자동완성·행 편집·Explain·취소 스모크 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# PostgreSQL Query/Workbench Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h2.md](/docs/roadmap/h2.md), 제한사항은 [known-limitations-rdbms.md](/docs/product/known-limitations-rdbms.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| Routine desktop E2E | `e2e/smoke/postgres{,-explain,-extension-completion,-safe-mode,-cancellation,-structure-ddl}.spec.ts`, `e2e/smoke/erd-dense.spec.ts`, `e2e/fixtures/postgresql/query/seed.sql` | Ubuntu Runtime Happy Path 에서 탐색·편집·Explain·확장 자동완성(`pgcrypto`/`fuzzystrmatch`)·Safe Mode·취소·구조 DDL(테이블+인덱스)·dense ERD 를 증명합니다. |
| Runtime execution & catalog (#528) | `src-tauri/table-view-core/src/db/postgres/{queries,schema}.rs`, `src-tauri/tests/{query,schema}_integration.rs`, `src-tauri/tests/cancel_pg.rs` | SELECT/EXPLAIN, `EXPLAIN (FORMAT JSON)`, DML 배치, 취소, 카탈로그(스키마·테이블·뷰·함수·타입·확장·트리거·통계·인덱스·제약·FK), ERD·영향 요약·읽기 전용 스키마 비교를 덮습니다. `psql` 메타 명령·백업/복원·PL/pgSQL 본문·권한 UI·프로파일러는 범위 밖입니다. |
| Parser, Safe Mode & extensions | `src-tauri/sql-parser-core/**`, `src/lib/sql/sqlSafety.test.ts`, `src/features/completion/sql/**`, `e2e/smoke/postgres-{safe-mode,extension-completion}.spec.ts` | info/warn/destructive 분류, raw DDL/그리드 편집 확인, 설치된 `pg_extension` 기반 확장 팩(`pgcrypto`/`fuzzystrmatch` 활성, 미설치 `uuid-ossp` 억제, 미등록 `plpgsql` 비팩)을 증명합니다. |
| Edit, Explain & cancellation | `src/components/datagrid/sqlGenerator.test.ts`, `src/components/query/{EditableQueryResultGrid.safe-mode,ExplainViewer,QueryTab.execution}.test.tsx`, `src/lib/api/explain.ts` | 키 투영 행 편집, JSON/배열 SQL 생성, 경량 실행 계획, 취소 토큰·히스토리·재시도를 덮습니다. `history-source-5.spec.ts` 는 `src/components/datagrid/**` 변경 시 선택 실행됩니다. |
