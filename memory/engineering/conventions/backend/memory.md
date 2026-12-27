---
title: Backend Guidance
type: Convention
description: Tauri command·adapter 경계, active_connections lock 해제, wire 직렬화, 드라이버 설정 필드 검증 규칙을 정의합니다.
tags: [layer:L2, topic:backend]
updated: 2026-11-19
surface: src-tauri/**/*.rs
task: backend, rust-impl, tauri
keywords: Contract-first backend, AppState, ActiveAdapter, as_rdb, ensure_expected_db, expected_database, AppError::DbMismatch, preview_only, raw_where, spawn_blocking, active_connections, cancel token, write-only
---

# Backend Guidance

Tauri command와 Rust adapter 계층의 L2 계약입니다. Backend는 DB truth, storage truth, secret, durable side effect를 책임지고 frontend는 operator flow를 소유합니다. backend contract 밖에서 DB 상태를 추측하거나 영속 truth를 우회하지 않습니다.

## 경계와 직렬화

- **Command layer**: 입력 검증 → `AppState` 활성 연결 조회 → paradigm gate(`ActiveAdapter::as_rdb()?` 등) → adapter 호출 → `AppError` 반환만 담당합니다. DBMS별 예외는 adapter 내부에 가둡니다.
- **`expected_database` 검증**: RDB command는 workspace caller의 `expected_database`를 `ensure_expected_db`로 검증하고 불일치는 `AppError::DbMismatch`로 반환합니다.
- **DDL·파괴적 명령**: request-shaped struct + `preview_only`로 preview와 execute가 같은 SQL builder를 공유하며, execute는 가능한 한 트랜잭션으로 감쌉니다.
- **SQL fragment 검증**: `raw_where` 등은 blocklist가 아니라 DB 방언 parser/AST로 단일 expression/statement를 검증합니다.
- **에러**: error는 `AppError` 계열로 context를 보존하고, 문자열만 맞추는 테스트는 쓰지 않습니다.
- **Wire 직렬화**: 공개 Tauri/store wire struct는 `#[serde(rename_all = "camelCase")]`가 기본이며, 하위 호환은 `alias`/`default`/normalizer로만 둡니다(기존 예외: SQL/schema table-data 필드, `BulkWriteResult` 카운터).

## 동시성·보안·드라이버 함정

- **`active_connections` lock 해제**(#1087): `AppState::active_adapter`(lookup + `Arc` clone)로 resolve하고 lock을 놓은 뒤 await합니다. await 동안 guard를 잡으면 장기 쿼리가 전 연결과 native cancel을 직렬화합니다.
- **Cancel token · blocking 격리**: 등록한 cancel token은 early return에서도 해제하고, blocking 작업은 `spawn_blocking`으로 격리합니다. native cancel과 cooperative cancel의 의미를 섞지 않습니다.
- **드라이버 설정 write-only 함정**: 설정 struct에 필드를 추가하거나 연결 옵션을 바꿀 때 실제 드라이버 호출 경로가 그 필드를 읽는지 끝까지 확인합니다(앱 테스트는 green인데 드라이버가 무시할 수 있음).
- secret, connection string, password는 로그·디버그 출력·fixture에 남기지 않습니다.

## 관련

- [rust](../rust/memory.md) · [testing-scenarios](../testing-scenarios/memory.md) · [architecture](../../architecture/memory.md)
