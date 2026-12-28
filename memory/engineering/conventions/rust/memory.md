---
title: Rust 컨벤션
type: Convention
description: Cargo workspace 포맷·clippy 명령, 통합 테스트 배선, cargo-mutants 옵션, sqlparser 보안 재감사 규칙을 정의합니다.
tags: [layer:L2, topic:rust]
updated: 2026-11-19
surface: src-tauri/**/*.rs
task: rust-impl, refactor
keywords: cd src-tauri && cargo fmt --all, cargo clippy --workspace, Cargo workspace, thiserror, unwrap(), spawn_blocking, tokio::sync::Mutex, cargo-mutants, --in-place, include_str!, sqlparser, raw_where.rs, SECURITY RE-AUDIT ON sqlparser BUMP
---

# Rust 컨벤션

`src-tauri/**/*.rs` 영역의 L2 규칙입니다.

## 포맷팅 · 린트

- 포맷: `pnpm format:rust` (`cd src-tauri && cargo fmt --all`). 저장소 루트에는 `./Cargo.toml`이 없어 루트에서 맨 `cargo` 호출은 실패합니다.
- Clippy: `cd src-tauri && cargo clippy --workspace --all-targets --all-features -- -D warnings` (CI `Rust Static Analysis`와 동일).

## 에러 · 비동기 · 모듈

- `thiserror` 기반 `AppError`와 `Result<T, AppError>`를 반환하고 테스트 외 `unwrap()`을 금지합니다.
- 공개 API에는 `///` 문서 주석을 달고, `mod.rs`에서 공개 인터페이스를 노출하며 순환 의존을 금지합니다.
- DB 드라이버는 common lifecycle `DbAdapter`를 구현하고 query·schema 기능은 paradigm trait(`RdbAdapter`, `DocumentAdapter`, `KvAdapter`, `SearchAdapter`)으로 분리합니다. `DbAdapter`는 `kind`, `connect`, `disconnect`, `ping`, `cancel_query` 같은 lifecycle/capability 공통부만 소유하며, `execute_sql`·`find` 같은 query·schema 동작은 paradigm trait에 둡니다.
- DB I/O는 `async fn`, 블로킹 작업은 `spawn_blocking`, async 내 lock은 `tokio::sync::Mutex`를 씁니다.

## 테스트 · Mutation

- 통합 테스트는 앱 패키지가 `src-tauri/tests/`, workspace member가 `src-tauri/<member>/tests/`에 둡니다. 워크플로 `--test`에서 부르지 않는 target은 `ci-uncalled-tests.txt`에 사유를 적어야 `scripts/check-ci-test-calls.sh`가 통과합니다.
- `cargo-mutants`는 crate 밖 `include_str!` 때문에 반드시 `--in-place`로 실행합니다(기본 copy 모드는 전량 실패).

## 보안: `sqlparser` 범프 재감사

- `src-tauri/Cargo.lock`에서 `sqlparser` 버전이 오르면 `src-tauri/table-view-core/src/db/raw_where.rs`(`SECURITY RE-AUDIT ON sqlparser BUMP`)를 반드시 재감사합니다. `is_safe_value_expr`/`is_predicate`의 `..` rest 패턴이 새 subquery-bearing 필드를 검사 없이 통과시킬 수 있습니다.

## 관련

- [conventions](../memory.md) · [backend](../backend/memory.md) · [testing-scenarios](../testing-scenarios/memory.md)
