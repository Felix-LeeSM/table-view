---
title: Product 머지 기준
type: ProductRule
description: 영속 상태 reset UI, Safe Mode severity 배정 원칙, 접힘 목록 기본값, 로컬 전용 진단 머지 기준을 정의합니다.
tags: [layer:L2, topic:product-merge-gate]
updated: 2026-11-19
task: ux-review, persistence-reset, merge-gate, safe-mode-severity, collapse-default, telemetry-local-only
keywords: reset-to-default, 영속 상태, Reset to defaults, Safe Mode severity, danger, warn, sqlSafety.ts, RedisCommandEffect::Destructive, KV_CONFIRM_COMMANDS, kvDestructiveTier.test.ts, 첫번째만 펼침, 텔레메트리, ADR 0036, 머지 보류
---

# Product 머지 기준

제품 동작에 직접 영향을 주는 L2 UX 머지 기준입니다. 현재 제품 상태는 [docs/product/README.md](../../docs/product/README.md)가 소유합니다.

## 1. 영속 상태는 reset-to-default UI 필수

영속되는 사용자 상태는 같은 PR에 기본값 복원 UI를 포함합니다. 누락 시 머지를 보류합니다.

| 영속 단위 | Reset 위치 |
|---|---|
| Tiny UI 가구(collapse, width) | 더블클릭 또는 우클릭 메뉴 "Reset" |
| Per-entity 설정(테이블 컬럼 너비, 숨김 컬럼) | 해당 entity 헤더 우클릭 메뉴 |
| Global 설정(theme, safe mode, retention) | 설정 패널 "Reset to defaults" 버튼 |
| Workspace 레이아웃(sidebar 펼침 상태) | sidebar 헤더 메뉴 |

## 2. Safe Mode severity 배정 원칙

- **`danger`는 비가역 데이터 파괴 전용**입니다. 파괴가 아닌 위험(`GRANT`/`REVOKE` 등)은 전 방언·패러다임 `warn`으로 통일합니다.
- **parity 축은 "영향 범위 × 손실성"**입니다. 행 단위·지정 컬럼 upsert(`INSERT ON CONFLICT`)는 `info`, 테이블·컬렉션 단위 덮어쓰기(`$merge`, `$out`, WHERE-less DML)와 행 단위 전체 리셋(`REPLACE`, SQLite `INSERT|UPDATE OR REPLACE`)은 `danger`입니다.
  - SQLite `INSERT|UPDATE OR REPLACE`는 frontend(`src/lib/sql/sqlSafetyClassifier.ts`)와 backend(`src-tauri/sql-parser-core/src/safety.rs`) 양쪽이 `tests/fixtures/classifier-parity.json`으로 잠깁니다(`CREATE OR REPLACE VIEW`는 `info`, 나머지 conflict algorithm은 승격 안 함).
- **tier 승격 함정**: Safe Mode tier를 바꿀 때 dev/non-production 환경의 확인 다이얼로그 마찰이 반대로 제거되지 않는지 함께 검증합니다.
- **Redis 예외**: KV는 backend 확인 집합(`KEYS`, `PERSIST`, `DEL`)과 `RedisCommandEffect::Destructive` verb(`HDEL`, `LREM`, `SREM`, `ZREM`, `XDEL`, `XTRIM`)를 `KV_CONFIRM_COMMANDS`에 mirror해 `danger`로 확인 다이얼로그에 라우팅하며, `kvQueryExecution.test.ts`와 `kvDestructiveTier.test.ts`로 고정합니다.
- 새 tier 배정은 `src/lib/crossParadigmSeverityParity.test.ts`에 반영합니다.

## 3. 접힘 가능 항목 다수 = 첫 번째만 펼침

여러 접힘 섹션·노드가 나열되는 UI의 첫 방문 시드 기본값은 첫 항목만 펼치고 나머지는 접습니다. 영속된 사용자 상태가 있으면 영속 상태가 우선합니다.

## 4. 진단/로그 출력은 로컬 전용 (ADR 0036)

원격 crash reporter나 텔레메트리를 도입하는 PR은 머지를 보류합니다. 로컬 파일 로그, `panic::set_hook`, Reveal Logs 버튼만 허용합니다. 원격 진단 도입은 (1) opt-in only, (2) 크레덴셜 redaction 선행 완료, (3) threat-model 후 ADR 0036 대체 새 ADR이 선행되어야 합니다.

## 관련

- [ui-parity](./ui-parity/memory.md) · [state-management](../engineering/architecture/state-management/memory.md) · [docs/product](../../docs/product/README.md)
