---
type: reference
description: H6 MSSQL·Oracle 런타임 가드레일과 후보 소스(wide-column·cloud-document·graph·vector·stream) 스모크 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H6 Wider Source Candidate Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h6.md](/docs/roadmap/h6.md), 제한사항은 [known-limitations.md](/docs/product/known-limitations.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| Current desktop E2E set | `e2e/smoke/{postgres,postgres-safe-mode,mysql,mariadb,sqlite,duckdb,duckdb-file-analytics,mongodb,redis,valkey,elasticsearch,opensearch,mssql,oracle}.spec.ts` | 13개 활성 소스 경로를 증명합니다. 후보 소스 5종은 E2E 스모크 claim 이 없습니다. |
| MSSQL guardrail (#903, #907) | `e2e/smoke/mssql.spec.ts`, `e2e/fixtures/seed.mssql.sql`, `src/components/rdb/DataGrid.editing.test.tsx`, `src-tauri/tests/backend_adapter_contract_profile.rs` | SQL 인증 연결·카탈로그·SELECT/DML·Safe Mode 확인·취소·PK 행 편집 스모크까지 증명합니다. 구조 DDL·SQLCMD·관리자·전체 T-SQL 은 미지원입니다. |
| Oracle guardrail (#905~#907) | `e2e/smoke/oracle.spec.ts`, `e2e/fixtures/seed.oracle.sql`, `src/lib/sql/oracleSafety.test.ts`, `src/components/datagrid/sqlGenerator.dialects.test.ts` | 서비스명 연결·카탈로그·SELECT/DML·Safe Mode·취소·PK 행 편집 스모크까지 증명합니다. 고급 인증·raw DDL/관리자·PL/SQL 본문 작성·전체 파서/자동완성은 미지원입니다. |
| Wider candidate common gate | [h6.md](/docs/roadmap/h6.md), [adding data source](/memory/engineering/architecture/data-source/adding/memory.md) | Cassandra/Scylla(`wide-column`), DynamoDB(`cloud-document`), Graph(`graph`), Vector(`vector`), Stream(`stream`) 은 모두 후보 전용입니다. 활성 프로필·런타임·파서·픽스처·스모크가 없으며, 승격 시 워크플로 가치·프로필·안전 정책·픽스처 전략(클라우드 자격 증명·ACL·시크릿은 위협 모델 선행)을 먼저 잠가야 합니다. |
