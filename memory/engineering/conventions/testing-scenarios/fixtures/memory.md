---
title: Fixture strategy — support claims need local evidence
type: Convention
description: canonical fixture 경로, local-first·selector 기반 원칙, mustContain 문서 핀 규칙, 승격 게이트와 smoke routing 정책을 정의합니다.
tags: [layer:L2, topic:fixtures]
updated: 2026-11-19
surface: src-tauri/table-view-core/src/db/fixtures.rs, src-tauri/**/tests, tests/fixtures, e2e/fixtures
task: test-writing, fixture, data-source-promotion, support-claim
keywords: fixture-backed, fixture-only, support claim, Local-first, Selector-based, Missing fixture = diagnostic failure, table_view_lib::db::fixtures, schema_version, unsupported_boundary_contracts.json, mustContain, Promotion gate, Runtime Happy Path
---

# Fixture strategy — support claims need local evidence

새 DBMS·adapter·parser·result envelope·safety policy의 지원 주장은 local fixture, embedded sample, testcontainer, emulator 등 로컬 재현 증거가 있어야 합니다. fixture만 있으면 `fixture-backed`/`fixture-only`로 명시합니다.

## Canonical 경로

- `e2e/fixtures/<dbms>/<function>/...`: DBMS-first runtime/smoke seed(활성 function: `query`, `document`, `kv`, `search`).
- `e2e/fixtures/seed-smoke.ts`: 외부 서비스 seed orchestrator(SQLite/DuckDB 파일 smoke는 spec이 SQL seed 직접 읽기).
- `tests/fixtures/**`: 공유 TS/Rust/parser/support-boundary contract fixture(runtime 지원 주장 근거 아님).
- `src-tauri/table-view-core/src/db/fixtures.rs`: 백엔드 adapter fixture harness(Search embedded fixture 등록, missing RDBMS diagnostic guard 유지).
- `fixtures/**`: fixture generator/profile spec(runtime 증거 아님).

## 원칙 및 작성 규칙

- **Local-first · Selector-based · Missing = diagnostic failure**: 유료 클라우드를 유일 검증 경로로 삼지 않으며, 누락된 fixture는 skip·fallback 대신 요청 selector와 후보를 포함한 에러로 실패합니다. mock DB는 contract 전용입니다.
- **공유 fixture**: `schema_version`을 두고 Rust/TS가 동일 파일을 읽습니다(복사본 금지). SQL emitter/serializer fixture는 byte-equivalent 단언으로 고정합니다.
- **문서 핀(`mustContain`) 규칙**: `tests/fixtures/unsupported_boundary_contracts.json`의 `docs[].mustContain`은 공백(`\s+`)을 한 칸으로 정규화하되 빈 줄(문단 경계)은 hard boundary로 보존합니다. `sourceGates`는 raw 비교를 유지합니다.

## 승격 게이트 · Smoke Routing

active support 승격 시 profile/support level, fixture selector, capability/conformance 범위, 실행 명령, consuming test 경로, 제품 문서 갱신 여부, smoke routing tier(`unit-only` / `integration-backed` / `dormant E2E` / `blocking E2E`), 미지원 표면을 기록합니다. `blocking E2E` 승격은 `e2e/scope-map.mjs`에 선택 경로를 등록해야 도달합니다.

## 관련

- [testing-scenarios](../memory.md) · [mock-scope](../mock-scope/memory.md) · [adding-a-data-source](../../../architecture/data-source/adding/memory.md) · [data-source](../../../architecture/data-source/memory.md)
