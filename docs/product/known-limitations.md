---
type: ProductReference
title: Known Limitations
description: 제품 가시 지원 경계 인덱스 및 UI·접근성·성능·결과 행 상한·자동 업데이트 플랫폼 제한을 정리합니다.
tags: [layer:L3, topic:product-limitations]
updated: 2026-11-19
---

# Known Limitations

현재 사용자에게 보이는 지원 경계의 L3 인덱스입니다. 미래 항목은 [`docs/roadmap/follow-up-queue.md`](../roadmap/follow-up-queue.md), 순서는 [`docs/ROADMAP.md`](../ROADMAP.md)가 소유합니다.

## Data Source Support

- [`known-limitations-rdbms.md`](known-limitations-rdbms.md): PostgreSQL, MySQL/MariaDB, SQLite, DuckDB, MSSQL, Oracle
- [`known-limitations-non-rdbms.md`](known-limitations-non-rdbms.md): Redis, Valkey, MongoDB, Elasticsearch/OpenSearch, wider source candidates
- [`known-limitations-cross-cutting.md`](known-limitations-cross-cutting.md): 자격증명, 백업·복구, 보안·TLS, 런타임 E2E, 어댑터·워크스페이스, ERD/SchemaGraph, 필터 연산자

## UI, Accessibility, And Performance

- **색상·접근성**: 81개 테마 전체 WCAG AA 자동 측정과 VoiceOver/NVDA 경로는 미측정입니다. 모노크롬 테마(`supply`, `henry`)의 상태 텍스트 강조는 텍스트가 병기되는 범위에 한해 수용하며, 쿼리 로그 성공/취소/실패 점 분리는 `src/themes.color-channel.test.ts`로 고정합니다. Document/EditableQueryResultGrid/NestedExpandPopover의 미저장 셀 표시는 RDB 그리드의 `sr-only`+`●` 이중 채널 이식이 미완료입니다.
- **성능·가상화**: SchemaTree, BsonTreeViewer, DocumentDatabaseTree, DocumentTreePanel(중첩 깊이 200·노드 50,000 상한 초과 시 `…truncated` 표시)은 가상화되어 있으나 1k/10k 스크롤 FPS와 DataGrid page-size 1000 지연 게이트는 미도입입니다.
- **키보드·Quick Look·Quick Open**: Quick Look은 `F6` 이동을 지원하나 단축키 치트시트에 미등재이며(`Cmd/Ctrl+L`은 등재), RDB 그리드 pending 편집 중 패널 내 Escape가 discard 확인창을 열 수 있습니다. 가상화 중 앵커 행이 윈도우 밖이면 Tab 복귀가 헤더로 이동합니다(`F6`/Escape는 앵커로 스크롤 복귀). Quick Open의 미오픈 창 대상 액션 전달은 Tauri mount race 때문에 best-effort입니다.
- **레이아웃·ERD·에러 토스트**: 사이드바 접힘·너비는 세션 한정이며 1024x600 최소 뷰포트 겹침 게이트는 없습니다. ERD는 노드 위치 영속·가상화·포커스 필터·다이어그램 export가 미구현입니다. `ResizeObserver loop` 시작 메시지는 `globalErrorToast.ts`가 토스트에서 제외합니다.
- **링크·의존성 감사**: `scripts/docs-links.ts`는 외부 URL, `docs/archives`, 동결 ADR allowlist를 제외합니다. Rust는 `cargo deny check`로 차단하며 Node 패키지 감사는 보류입니다.

## Query Results

Raw 쿼리 결과는 워크스페이스 툴바 `query_row_cap`(기본 10,000행, 100~1,000,000)으로 fetch 시점에 상한이 걸리며 초과 시 truncation 배너를 표시합니다(Oracle은 ~100행 배치 단위로 일시 버퍼링 후 절단). write 결과와 전용 Explain 뷰어는 상한을 적용하지 않습니다.

## Auto-Update Platform Coverage

In-app 자동 업데이트(ADR 0049)는 `latest.json`에 포함된 `darwin-aarch64`, `windows-x86_64`, `linux-x86_64`(AppImage)만 지원합니다. Intel Mac(`darwin-x86_64`)과 Linux `.deb`/`.rpm` 패키지는 수동 업그레이드가 필요합니다.

## Related

- [`current-support-snapshot.md`](current-support-snapshot.md) · [`../roadmap/follow-up-queue.md`](../roadmap/follow-up-queue.md) · [`../contributor-guide/testing-and-quality.md`](../contributor-guide/testing-and-quality.md)
