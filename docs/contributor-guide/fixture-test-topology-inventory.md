---
title: Fixture And Test Topology Inventory
type: refactor-evidence
description: 픽스처·테스트 토폴로지 분류, 스모크 승격 티어, 대형 시나리오 테스트 목록
issue: 750
closure_issue: 755
updated: 2026-08-12
tags: [layer:human, topic:testing]
---

# Fixture And Test Topology Inventory

픽스처와 테스트 루트의 분류 및 스모크 승격 기준(SOT)입니다. 내구 규칙은 [fixtures](/memory/engineering/conventions/testing-scenarios/fixtures/memory.md) 가, 제품 지원 claim 은 [docs/product/README.md](/docs/product/README.md) 와 하위 문서가 소유합니다.

## Inventory Checks & Classification

- 추적 픽스처 목록: `rg --files fixtures tests/fixtures e2e/fixtures` 와 `git ls-files fixtures tests/fixtures e2e/fixtures` 가 일치해야 합니다(`.ignore` 누락 교차 검증).
- 계약 테스트: `pnpm exec vitest run tests/fixtures/*.test.ts`.
- **consumed**: `tests/fixtures/**`, `e2e/fixtures/**`, `src-tauri/table-view-core/src/db/fixtures.rs` (로더·패리티·경계·스모크 소비).
- **dormant / unread**: `fixtures/base.yaml`, `fixtures/profiles/development.yaml`, `fixtures/profiles/e2e.yaml` (읽는 코드 없음. 소유 이슈를 통해서만 유지·삭제 결정).
- **manual-generated**: `tests/fixtures/search-profile-response.json` (`scripts/capture-search-profile-fixture.sh` 로 수동 캡처 후 커밋).

## Smoke Promotion Decision Table (#753)

허용 티어: `unit-only`, `integration-backed`, `dormant E2E`, `blocking E2E`. PR 에서는 `e2e/scope-map.mjs` 가 변경 경로로 선택한 스펙만 실행하며, 전체 스모크는 `main` push, 야간 스케줄, `workflow_dispatch`, `e2e:full` 라벨 후 push 에서 실행합니다(`postgres-multi-table-edit.spec.ts` 만 수동 전용).

| Fixture root | Spec / test | Tier | Runtime smoke | Support claim impact |
|---|---|---|---|---|
| `fixtures/base.yaml`, `fixtures/profiles/development.yaml` | none | `unit-only` | no | 생성기 계약 전용 |
| `fixtures/profiles/e2e.yaml` | none | `dormant E2E` | no | Runtime Happy Path 근거 아님 |
| `tests/fixtures/data-source-profile-parity.report.json` | TS/Rust parity tests | `unit-only` | no | 프로필 존재는 런타임 지원 아님 |
| `tests/fixtures/fk_reference_samples.json` | FK parser/serializer tests | `unit-only` | no | 파서 계약 전용 |
| `tests/fixtures/unsupported_boundary_contracts.json` | boundary contract test | `unit-only` | no | 부정 경계 근거 전용 |
| `tests/fixtures/docs-links/{dead-links,target}.md`, `nested/sample.txt` | `scripts/__tests__/docs-links.test.ts` | `unit-only` | no | 내부 링크 게이트 테스트 입력(줄 번호 고정) |
| `tests/fixtures/{capability_claim_registry.ts,classifier-parity.json,search-profile-response.json}` | contract/parity tests | `unit-only` | no | 계약·패리티 근거 전용 |
| `e2e/fixtures/postgresql/query/seed.sql` | `postgres*.spec.ts`, `erd-dense.spec.ts` | `blocking E2E` | yes | PostgreSQL 문서화된 슬라이스 |
| `e2e/fixtures/mysql/query/seed.sql` | `mysql.spec.ts` | `blocking E2E` | yes | 제한된 MySQL 기준선 |
| `e2e/fixtures/mariadb/query/seed.sql` | `mariadb.spec.ts` | `blocking E2E` | yes | MariaDB 기준선(전체 벤더 패리티 아님) |
| `e2e/fixtures/seed.mssql.sql` | `mssql.spec.ts` | `blocking E2E` | yes | 제한된 SQL Server 기준선(#907) |
| `e2e/fixtures/seed.oracle.sql` | `oracle.spec.ts` | `blocking E2E` | yes | 제한된 Oracle 서비스명 기준선(#907) |
| `e2e/fixtures/sqlite/query/seed.sql` | `sqlite.spec.ts` | `blocking E2E` | yes | SQLite 로컬 파일 기준선 |
| `e2e/fixtures/duckdb/{query/seed.sql,file-analytics/sales.csv,schema-filter/seed.sql}` | `duckdb.spec.ts`, `duckdb-file-analytics.spec.ts` | `blocking E2E` | yes | `.duckdb` 및 등록 CSV 파일 분석 |
| `e2e/fixtures/mongodb/document/seed.json` | `mongodb.spec.ts` | `blocking E2E` | yes | 화이트리스트 문서 워크플로 |
| `e2e/fixtures/redis/kv/seed.json` | `redis.spec.ts` | `blocking E2E` | yes | 제한된 Redis KV 워크플로 |
| `e2e/fixtures/valkey/kv/seed.json` | `valkey.spec.ts` | `blocking E2E` | yes | 제한된 Valkey KV 워크플로 |
| `e2e/fixtures/valkey.redis-compatibility.json` | Valkey compatibility test | `integration-backed` | no | 검증·후보·거부 행 분리 매트릭스 |
| `e2e/fixtures/{elasticsearch,opensearch}/search/seed.json` | `elasticsearch.spec.ts`, `opensearch.spec.ts` | `blocking E2E` | yes | 제한된 Search 연결·카탈로그·조회·삭제 계획/실행 |
| `src-tauri/table-view-core/src/db/fixtures.rs` | `src-tauri/tests/fixture_harness.rs` | `integration-backed` | no | 내장 Search 픽스처 하니스 전용 |

## Large Scenario Tests (Refactor Risk)

아래 대형 파일은 여러 지원 claim 이 한 파일에 결합되어 있으므로, 대체 근거 없이 분할·삭제하지 않고 리팩터 리스크로 추적합니다.

- `src-tauri/tests/mysql_integration.rs`, `src-tauri/tests/schema_integration.rs`, `src-tauri/tests/query_integration.rs`, `src-tauri/tests/mongo_integration.rs`
- `src/lib/sql/sqlAst.test.ts`, `src/hooks/useSqlAutocomplete.test.ts`
