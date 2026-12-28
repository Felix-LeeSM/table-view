---
title: Architecture
type: Architecture
description: Table View의 기술 스택, Cargo workspace·프론트엔드 디렉터리 경계, IPC 에러 계약과 lib 테스트 명령을 정의합니다.
tags: [layer:L2, topic:architecture]
updated: 2026-11-19
keywords: 기술 스택, 디렉토리 구조, Tauri 2.0, React 19, Zustand, IPC 경계, tauri::command, invoke(), ActiveAdapter, DbAdapter, AppError::DbMismatch, src/lib/runtime/**, table-view-core, Cargo workspace, headless core
---

# 시스템 구조

## 기술 스택 및 디렉터리 경계

- **데스크톱·프론트엔드**: Tauri 2.0, React 19, TypeScript 5(strict), Zustand, Tailwind CSS 4, Vite 6, Vitest, WebdriverIO + `tauri-driver`.
- **백엔드(`src-tauri/`, Cargo workspace root)**:
  - `src-tauri/src/`(앱 crate `table-view`): `commands/`(IPC 핸들러), `state/`(프로세스 런타임 상태), `storage/`(boot 글루 `history_audit`·`history_retention_boot`만).
  - `src-tauri/table-view-core/src/`(코어 crate, Tauri 비의존): `db/`(`ActiveAdapter`, `DbAdapter`, 패러다임 trait, 드라이버), `storage/`(SQLite/암호화), `models/`, `error.rs`(`AppError`). 앱 crate가 `db`, `models`, `error`를 re-export합니다.
  - `src-tauri/tests/`: 앱 crate 통합 테스트(workspace member는 자기 manifest 옆 `tests/`).
- **프론트엔드(`src/`)**: `features/`(도메인 public API), `components/`, `hooks/`, `stores/`, `pages/`, `lib/`(pure helper 및 `src/lib/runtime/**` multi-store orchestration 예외 구역), `types/`.

## 핵심 불변식

- **코어 Tauri 비의존 계약**: `cd src-tauri && cargo tree -p table-view-core -i tauri`가 exit 101(일치 패키지 없음)이어야 합니다.
- **Rust lib 테스트**: `cd src-tauri && cargo test --workspace --lib`으로 전체 workspace member를 한 번에 실행합니다. 통합 테스트는 `--lib` 밖이므로 별도 지정합니다.
- **Workspace identity**: `connectionStore.focusedConnId`는 launcher/connection-list 포커스 전용이며, workspace 상태 키는 창 라벨 `workspace-{connection_id}`와 active db로 만든 `(connId, db)`입니다(`workspaceStore` 소유).
- **IPC 에러 계약**: `AppError::Cancel`과 `AppError::DbMismatch`(legacy `message` + `payload.expected`/`actual`)는 typed envelope로 직렬화합니다. 프론트엔드 에러 분기는 `src/lib/tauri/error.ts` normalizer를 통합니다.

## 관련

- [data-source](data-source/memory.md) · [query-language](query-language/memory.md) · [state-management](state-management/memory.md) · [paradigms](paradigms/memory.md) · [conventions](../conventions/memory.md) · [docs/decisions](../../../docs/decisions/memory.md)
