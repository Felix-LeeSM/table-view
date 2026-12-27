---
type: reference
description: H1 공통 데이터 소스 아키텍처 계약과 소스별 연결→조회 스모크 검증 근거 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H1 Data Source Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 제품 제한사항은 [known-limitations.md](/docs/product/known-limitations.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| PostgreSQL | `e2e/smoke/postgres*.spec.ts`, `e2e/smoke/erd-dense.spec.ts`, `src-tauri/tests/{schema,query}_integration.rs` | 최우선 RDBMS 레인. 구조 DDL 스모크는 테이블+인덱스 생성, dense ERD 는 로컬 캔버스 상호작용까지 덮습니다. |
| MySQL | `e2e/smoke/mysql.spec.ts`, `e2e/fixtures/mysql/query/seed.sql`, `src-tauri/tests/{mysql_integration,cancel_mysql}.rs`, `src/lib/sql/mysqlScriptingBoundary.test.ts` | 연결·탐색·SELECT·좁은 `CALL`·DML 배치·행 편집·취소·히스토리·제한 구조 DDL(테이블·인덱스·FK)·카탈로그 자동완성·읽기 전용 트리거 메타데이터를 덮습니다([h2-rdbms-parity.md](/docs/contributor-guide/smoke-matrix/h2-rdbms-parity.md)). |
| MariaDB | `e2e/smoke/mariadb.spec.ts`, `e2e/fixtures/mariadb/query/seed.sql`, `src-tauri/tests/mariadb_ddl_preview.rs`, `src/lib/sql/ddlGenerator.test.ts` | 독립 MariaDB 엔진 스모크 기준선과 제한 구조 DDL 을 증명하며 MariaDB 전용 `RETURNING` 반환 행·트리거 CRUD·관리자는 미확장입니다. |
| MongoDB | `e2e/smoke/mongodb.spec.ts`, `e2e/smoke/phase-28-slice-A.spec.ts`, `src/components/document/**`, `src/lib/mongo/mongoshParser.test.ts`, `src-tauri/tests/{mongo_integration,cancel_mongo}.rs` | 화이트리스트 문서 조회·편집·벌크·인덱스·검증기·파괴적 확인·자동완성·취소를 덮습니다. 임의 JS·네이티브 문서 결과 패널은 후속입니다. |
| Query history labels | `e2e/smoke/history-source-5.spec.ts` | RDB/문서 간 히스토리 소스 귀속 회귀 가드. |
| Profile / adapter contract & envelope | `src/types/{dataSource,adapterConformance}.test.ts`, `src/types/adapterContractTestMatrix.ts`, `src/types/query.resultEnvelope.test.ts`, `src-tauri/tests/backend_*_contract*.rs` | `adapterContractTestMatrix.ts` 가 6개 영역(#765~#768)을 소유하며 `adapterConformance.test.ts` 가 행·순서를 고정합니다. |
| Redis / Valkey | `e2e/smoke/{redis,valkey}.spec.ts`, `e2e/fixtures/{redis,valkey}/kv/seed.json`, `src-tauri/tests/redis_integration.rs`, `src/components/workspace/KvSidebar.test.tsx`, `src/features/completion/redis/redisCommandCompletion.test.ts` | DB 2 키 스캔·미리보기·허용 명령·TTL·정확한 키 삭제(`confirmKey`)·자동완성·스모크를 덮습니다. cluster/pubsub/모듈/consumer-group UI 는 후속입니다. |
| Elasticsearch / OpenSearch | `e2e/smoke/{elasticsearch,opensearch}.spec.ts`, `src-tauri/table-view-core/src/db/search*.rs`, `src/lib/search/searchDslCompletion.test.ts`, `src/components/search/**` | Initial Search workbench load is index-catalog-first. 선택 인덱스 상세·제한 `_search`·delete-by-query 계획 및 Safe Mode 확인 뒤 라이브 `_delete_by_query` 실행(#1076)·제품별 자동완성·에러 마스킹(#898)을 덮습니다. 인덱스·설정 관리자 실행은 범위 밖입니다. |
| DuckDB | `e2e/smoke/duckdb.spec.ts`, `e2e/smoke/duckdb-file-analytics.spec.ts`, `src-tauri/tests/duckdb_{browse_query_adapter,file_analytics}.rs` | `.duckdb` 파일 스모크와 등록 CSV 파일 분석 스모크를 분리 유지합니다. ADR 0051 Stage 2 구조 DDL(#1070)은 Rust 왕복 테스트 근거이며 스모크는 별도 승격 게이트입니다([h3-duckdb-file-analytics.md](/docs/contributor-guide/smoke-matrix/h3-duckdb-file-analytics.md)). |
| Static DBMS fixtures | `e2e/fixtures/**/seed.*`, `e2e/fixtures/valkey.redis-compatibility.json` | 픽스처 존재만으로 런타임 근거가 성립하지 않으며 승격 티어는 [fixture-test-topology-inventory.md](/docs/contributor-guide/fixture-test-topology-inventory.md) 를 따릅니다. |
