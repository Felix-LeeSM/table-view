---
title: Data Source Architecture
type: Architecture
description: DataSourceProfile, TS/Rust parity, backend adapter contract 경계, UI capability gate, SchemaGraph 규칙을 정의합니다.
tags: [layer:L2, topic:data-source]
updated: 2026-11-19
surface: src-tauri/table-view-core/src/db/**, src/lib/**, src/types/dataSource*, src/types/queryLanguage*
task: data-source, architecture, adapter, capability
keywords: DataSourceProfile, DATA_SOURCE_PROFILES, DatabaseType, DataParadigm, adapter_contract, make_adapter, dataSourceProfileParity.test.ts, ActiveAdapter, result envelope, SchemaGraph, fail-closed, fail-open
---

# Data Source Architecture

새 data source는 ad-hoc `DatabaseType` switch가 아니라 `DataSourceProfile`, adapter family, language·catalog·result, safety·capability contract로 연결합니다.

## Profile · Parity · Capability

- `DATA_SOURCE_PROFILES`는 모든 `DatabaseType`을 포함하지만, profile 존재가 runtime 지원을 뜻하지 않습니다. 연결 다이얼로그·런타임 노출은 `capabilities.connection.test`로 gate합니다. Capability가 없으면 UI는 hide/disable과 fallback을 보여주고, runtime optimistic failure를 기본 동작으로 만들지 않습니다.
- TS/Rust strict profile parity의 SOT는 `tests/fixtures/data-source-profile-parity.report.json`이며, CI에서는 `src/types/dataSourceProfileParity.test.ts`만 실행됩니다(`src-tauri/tests/data_source_profile_parity.rs`는 CI `--test` 목록 밖).
- Rust `adapter_contract.capabilities`의 SOT는 `make_adapter`가 연결하는 실제 production adapter입니다(SQLite와 Oracle 모두 wired adapter가 구조 DDL을 실행하므로 `RelationalSchemaMutation`을 선언).
- **Capability gate는 UI 단층**입니다(#1618): command layer는 `edit.*` capability를 재검증하지 않고 paradigm(`as_*()?`)과 safety만 강제하므로, mutation 진입점에는 버튼 숨김 외 로컬 가드를 한 겹 더 둡니다.
  - Document-edit gate(`supportsDocumentEditing`, `supportsBulkWrite`)의 unknown `dbType` 기본값은 **fail-closed(`false`)**, RDB trio(`supportsRowEditing`, `supportsDdl`, `supportsCatalogFeature`)는 schema-tree 로딩 중 flicker 방지를 위해 **fail-open**을 유지합니다. `edit.bulkWrite`는 `editDocuments`와 분리 유지합니다.

## Backend Contract · Test Matrix

- 정식 import 경로: `src-tauri/table-view-core/src/db/contracts`(trait/DTO), `.../db/capabilities`(capability/profile), `.../db/adapters/<dbms>`(구현체). 기존 `db::<dbms>`, `db::traits`, `db::types`는 migration shim/re-export입니다.
- Command layer는 요청 검증 → `AppState` 활성 연결 조회 → `ActiveAdapter::as_*()?` paradigm gate → adapter 호출 → `AppError` 반환만 담당합니다.
- Contract/delta test ownership은 `src/types/adapterContractTestMatrix.ts`가 고정합니다. 행을 추가·이동하면 `src/types/adapterConformance.test.ts`의 고정 목록도 함께 수정합니다.

## Paradigm · Result · SchemaGraph

- 활성 패러다임: `rdb`(SQL), `document`(mongosh/MQL), `kv`(redis-command), `search`(search-dsl). 미래 패러다임(`wide-column`, `cloud-document`, `graph`, `vector`, `stream`) 도입 전에는 ADR이 필요합니다.
- 쿼리 결과는 선언된 result envelope(`tabular`, `document`, `keyValue`, `searchHits`, `graph`, `vectorNeighbors`, `streamRecords`, `metrics`)로 반환하며, `QueryResultGrid`를 비표형 데이터의 범용 렌더러로 쓰지 않습니다.
- ERD, 의존성 뷰, migration impact, 스키마 diff는 공유 `SchemaGraph`/catalog 입력 경로를 쓰며 중복 카탈로그 파싱을 금지합니다.

## 관련

- [adding](adding/memory.md) · [posture](posture/memory.md) · [query-language](../query-language/memory.md) · [fixtures](../../conventions/testing-scenarios/fixtures/memory.md)
