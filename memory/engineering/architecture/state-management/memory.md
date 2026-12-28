---
title: State Management Architecture
type: Architecture
description: 상태 저장 매체 선택 규칙, workspace identity, dirty/close 게이트, cross-window sync 정책을 정의합니다.
tags: [layer:L2, topic:state-management]
updated: 2026-11-19
surface: src/stores/**, src/hooks/useCurrentWindowConnectionId.ts, src-tauri/table-view-core/src/storage/**, src-tauri/src/storage/**, src-tauri/src/events.rs
task: state-management, persistence, cross-window, local-storage, sqlite
keywords: cross-window, localStorage, SQLite, FOUC, Workspace Identity, focusedConnId, dirtyTabIds, dataGridEditStore, prevent_close, workspace_close, closedTabHistory, reset-to-default
---

# State Management Architecture

## 저장 매체 선택 규칙

| 조건 | 매체 |
|---|---|
| 민감 시크릿 | 암호화 파일·keyring 또는 암호화 SQLite |
| 구조화 검색·필터·대용량·영속 로그(query history 등) | SQLite |
| 라이브 프로세스 핸들 | backend `AppState` |
| 임시·세션 한정 상태 | 메모리 |
| 소형 영속 + FOUC 방지 동기 첫 페인트 필수(theme 예외) | `localStorage` 캐시(Safe Mode는 SQLite truth 우선) |

## Workspace Identity · 영속 경계

- `connectionStore.focusedConnId`는 launcher/sidebar 포커스 전용입니다. workspace 작업 경로에서는 창 라벨 `workspace-{connection_id}`와 active db로 만든 `(connId, db)`(`workspaceStore`)만 사용합니다.
- 쿼리 결과 행·선택 노드·스크롤·dirty 마커는 영속 payload에 넣지 않습니다(`closedTabHistory`는 상한을 두고 결과 payload를 dehydrate).
- **`dirtyTabIds`와 close 게이트**(#1101, #1204): 편집은 cross-mount `dataGridEditStore`/`rawQueryGridEditStore`에 유지되므로 unmount 시 마커를 지우지 않고 commit·discard·명시 close에서만 해제합니다. 모든 close 경로(탭 X, Cmd+W, 네이티브 창 X/메뉴, disconnect)는 `ConfirmDialog`를 거치며, 네이티브 창 닫기는 `prevent_close` → `window:close-requested` → JS dirty 확인 → `workspace_close` 순서를 탑니다. dirty 판정(`useConnectionHasDirtyTabs`)은 `dirtyTabIds` OR `dataGridEditStore` OR `rawQueryGridEditStore` 3-source OR입니다.

## Cross-Window Sync · Reset Gate

- Single-instance + in-process Tauri event가 기본이며, store sync는 `SYNCED_KEYS` allowlist만 허용합니다(loading/error/session flag 승격 금지).
- Schema cache 무효화는 connection-wide, wide, eager 무효화가 기본입니다.
- 새 영속 UI 상태는 같은 PR에 reset-to-default UI를 포함합니다([product](../../../product/memory.md)).

## 관련

- [frontend](../../conventions/frontend/memory.md) · [product](../../../product/memory.md)
