---
title: Source Root Migration Constraints
type: refactor-contract
description: 프런트엔드·백엔드 소스 루트 이동 시 호환성 export, 테스트·픽스처·생성물 제약
issue: 730
updated: 2026-06-11
tags: [layer:human, topic:architecture]
---

# Source Root Migration Constraints

프런트엔드(Refactor 02)와 백엔드(Refactor 03) 소스 루트 이동 PR 이 지켜야 하는 제약 계약입니다. 루트 소유권과 생명주기는 [repository-topology-inventory.md](/docs/contributor-guide/repository-topology-inventory.md) 가, 활성 프런트엔드 import 경계 규칙은 [frontend](/memory/engineering/conventions/frontend/memory.md)·[react](/memory/engineering/conventions/react/memory.md)·[refactoring](/memory/engineering/conventions/refactoring/memory.md) 이 소유합니다.

## Root Movement Matrix

| Surface | Root | Constraints |
|---|---|---|
| Frontend runtime & assets | `src/`, `public/` | 동작 변경 금지. 소비자가 전환될 때까지 기존 public import 경로를 명시적 named re-export 로 보존합니다. |
| Backend runtime & core crate | `src-tauri/src/`, `src-tauri/table-view-core/` | IPC 커맨드명, payload, `DatabaseType`, 어댑터 팩토리, result envelope 를 유지합니다. `table-view-core` 이동 시 `git grep -lE 'table[-_]view[-_]core' -- ':!src-tauri/table-view-core'` 로 모든 참조를 함께 갱신합니다. |
| Parser crates & committed generated | `src-tauri/*-parser-core/`, `src/lib/*/wasm/`, `src-tauri/{gen,icons}/` | 파서 이슈 범위 밖 이동 금지. 커밋된 생성물은 캐시로 삭제하지 말고 생성 명령으로 재생성합니다. |
| Tests & fixtures | `src/**/*.test.*`, `src-tauri/tests/`, `src-tauri/<member>/tests/`, `fixtures/`, `tests/fixtures/`, `e2e/` | 테스트는 자신이 증명하는 계약과 함께 이동합니다. `e2e/wdio-report/.gitkeep` 을 보존하며, 픽스처 이동만으로 런타임 지원 claim 을 넓히지 않습니다. |
| Tooling, CI & docs | `.github/`, `docs/`, `memory/` | 이동 이슈가 정책 변경을 명시하지 않으면 소스 이동 PR 에 섞지 않습니다. |

## Compatibility Export & Verification Rules

- **Frontend**: 기존 public TypeScript import 는 작은 명시적 named re-export 파일로 보존하고, 신규 소비자는 항상 `src/features/<domain>/index.ts` 공개 API 만 import 합니다.
- **Backend**: 소비자 이전 전까지 `pub mod` / `pub use` 로 기존 모듈 도달성을 유지하고, 후속 정리 PR 에서 잔여 참조 0건을 증명한 뒤 제거합니다.
- **PR 검증 필수 항목**: (1) 이동 전후 경로 목록, (2) 호환성 export 목록, (3) 구/신 경로 import 검색 근거, (4) 영향 영역의 타깃 테스트·빌드, (5) `git diff --check` 및 `pnpm docs:links`, (6) `.gitignore` 캐시·생성물·worktree 펜스가 약화되지 않았음을 명시.
