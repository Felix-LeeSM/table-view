---
title: Adding A Data Source
type: Checklist
description: 새 DBMS 추가 시 필수 계약 항목, Capability Flip 4-Surface Sync, ADR 게이트 조건을 정의합니다.
tags: [layer:L2, topic:data-source-adding]
updated: 2026-11-19
surface: src-tauri/table-view-core/src/db/**, src/types/dataSource*, src/types/queryLanguage*, tests/fixtures/**
task: data-source, support-claim, adapter, fixture
keywords: Required Contract, DatabaseType, ConnectionKind, AppError::connection_redacted, QueryLanguageId, Capability Flip, 4-Surface Sync, BackendAdapterCapability, cd src-tauri && cargo test -p table-view-core --lib, cargo test --workspace --lib, ADR Gate, fixture-only
---

# Adding A Data Source

새 DBMS 구현은 아래 계약을 모두 잠근 뒤 시작합니다. Prototype은 `fixture-only`, `fixture-backed`, `read-only`, `unsupported`를 명시합니다.

## 필수 계약

- **Profile·Connection**: `DatabaseType`, `DataParadigm`, `ConnectionKind`, 인증/TLS, 미지원 모드. driver connect/ping 에러는 반드시 `AppError::connection_redacted`를 거칩니다(#1453).
- **Adapter·Language·Catalog·Envelope·Safety**: adapter family, `QueryLanguageId`(새 routing은 `queryMode` 대신 `queryLanguage` 사용), catalog 모델, declared result envelope, destructive/privacy 안전 정책, local-first fixture, conformance 범위, SOT 문서 갱신 여부.

## Capability Flip — 4-Surface Sync

`BackendAdapterCapability`를 변경하면 다음 네 곳을 같은 PR에서 함께 갱신합니다(1~3은 `cd src-tauri && cargo test -p table-view-core --lib`과 `src/types/dataSourceProfileParity.test.ts`가 CI에서 검증하고, 4는 자동 검사가 없습니다).

1. `src-tauri/table-view-core/src/models/data_source.rs`의 `adapter_contract` 및 `src-tauri/table-view-core/src/db/adapters/tests.rs`
2. `src/types/dataSource.ts`의 `capabilities`
3. `tests/fixtures/data-source-profile-parity.report.json`
4. Docker integration boundary test

예외: `operations` capability는 TS 전용(`src/types/dataSource.ts`)이므로 Rust 필드와 parity report가 추적하지 않습니다.

## ADR Gate

새 패러다임·adapter family·result envelope·catalog 모델 추가, Accepted ADR 뒤집기, safety 모델 변경, parser/completion 소유권 이동, prototype 승격 시 guarantee 변경에 해당하면 구현 전 ADR을 작성합니다.

## 관련

- [data-source](../memory.md) · [query-language](../../query-language/memory.md) · [fixtures](../../../conventions/testing-scenarios/fixtures/memory.md)
