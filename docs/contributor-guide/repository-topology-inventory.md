---
title: Repository Topology SOT
type: refactor-evidence
description: 저장소 루트 디렉터리 소유권, 추적·CI 가시성, 정리 정책 및 작업 사본 경계
issue: 732
updated: 2026-06-10
tags: [layer:human, topic:architecture]
---

# Repository Topology SOT

저장소 최상위 디렉터리의 소유권, 생명주기, git 추적, 정리 정책의 SOT 입니다. 소스 루트 이동 제약은 [source-root-migration-constraints.md](/docs/contributor-guide/source-root-migration-constraints.md) 가, 독립 clone 격리 규칙은 [worktree](/memory/runbook/worktree/memory.md) 가 소유합니다.

## Lifecycle Rules

- **추적 소스**: `src/`, `public/`, `src-tauri/src/`, `src-tauri/tests/`, `src-tauri/table-view-core/`, 파서 크레이트, `src-tauri/tvw/`, `.github/`, `docs/`, `memory/`.
- **커밋된 생성 입력(source-visible)**: `src/lib/*/wasm/`, `src-tauri/gen/`, `src-tauri/icons/` 는 캐시가 아니라 추적 입력이므로 생성물·캐시 ignore 규칙으로 가리지 않습니다.
- **로컬 캐시·출력·임시 경로(gitignored)**: `node_modules/`, `target/`, `src-tauri/target/`, `cargo-target/`, `dist/`, `.vite/`, `coverage/`, `test-results/`, `wdio-report/`, `tmp/`, `worktrees/`, `.claude/worktrees/`, `.env*` (`.env.example` 제외). 계획·문서·린트·테스트 소스 루트로 취급하지 않습니다.
- **Primary checkout**: 오케스트레이션 전용이며 코드·문서·설정 변경은 외부 독립 clone 에서 수행합니다([worktree](/memory/runbook/worktree/memory.md)).

## Ownership, Tracking & Cleanup

| Root / pattern | Class | Tracking | CI / tool visibility | Cleanup policy |
|---|---|---|---|---|
| `src/`, `public/` | frontend source | tracked | CI frontend jobs, Vite | 자동 정리 없음 |
| `src-tauri/src/`, `src-tauri/tests/` | backend source & tests | tracked | CI Rust jobs | 자동 정리 없음 |
| `src-tauri/table-view-core/` | headless backend core | tracked | Cargo workspace (`src-tauri/Cargo.toml`) | 자동 정리 없음 |
| `src-tauri/sql-parser-core/`, `src-tauri/mongosh-parser-core/` | parser crates | tracked | CI Rust jobs, WASM build | 자동 정리 없음 |
| `src-tauri/tvw/` | CLI crate (ADR 0061) | tracked | `--workspace --lib` 및 `CLI Live Query (Docker)` (`tvw/tests/`) | 자동 정리 없음 |
| `src/lib/{sql,mongo}/wasm/` | committed generated | tracked | Vite build (ESLint 무시) | `pnpm build:{sql,mongosh}-wasm` 으로 재생성 |
| `src-tauri/gen/`, `src-tauri/icons/` | committed generated | tracked (`src-tauri/icons/Compiled/partial-info.plist` 제외) | CI Rust & release packaging | 도구로 재생성(일괄 삭제 금지) |
| `.github/` | CI & issue templates | tracked | GitHub Actions | 자동 정리 없음 |
| `fixtures/`, `tests/fixtures/`, `e2e/fixtures/` | static fixtures | tracked | frontend/smoke test inputs | 픽스처 스크립트·PR 로만 갱신 |
| `e2e/` | smoke specs & report mount | specs tracked, `e2e/wdio-report/` contents ignored (`.gitkeep` tracked) | `e2e-smoke.yml` + `e2e/scope-map.mjs` | 리포트 내용만 삭제(`.gitkeep` 유지) |
| `docs/` | human docs & archives | tracked | `pnpm docs:links` (포매터 없음) | 폐기 시 `docs/archives/` 로 이동 |
| `memory/` | agent rule memory | tracked | `scripts/check-memory-doc-size.sh` (270줄/14,000자) | memory 워크플로로 분할·갱신 |
| `node_modules/`, `target/`, `src-tauri/target/`, `cargo-target/` | dependency & Rust cache | gitignored | CI 캐시만 별도 복원 | 복구·디스크 압박 시에만 정리 |
| `dist/`, `.vite/`, `coverage/`, `test-results/`, `wdio-report/`, `tmp/` | local build/test/scratch | gitignored | CI 입력 아님 | 필요 로그 확보 후 삭제 가능 |
| `worktrees/`, `.claude/worktrees/` | legacy local linked worktrees | gitignored | Vite/Vitest/ESLint/Biome 제외 | worktree 정리 런북으로만 정리(dirty 보존) |
| `.env`, `.env.*` (`.env.example` 제외) | local secrets | gitignored | 에이전트 열람 금지, `.dockerignore` 제외 | 로컬 유지(기본값만 `.env.example` 갱신) |
