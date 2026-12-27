---
name: diagnosing-bugs
type: Skill
description: 어려운 버그와 성능 회귀의 원인 진단 루프(Phase 1~6). 원인이 잡히지 않을 때 읽습니다.
tags: [layer:L3, topic:diagnosing-bugs]
updated: 2026-11-19
---

# 버그 진단

원인을 찾는 L3 절차입니다. 원인을 찾은 뒤의 Red→Green→commit 순서는 [`memory/workflow/bug-fix/memory.md`](/memory/workflow/bug-fix/memory.md)가 정합니다. 탐색 전 [`memory/index/by-surface.md`](/memory/index/by-surface.md)와 해당 영역 ADR(`docs/decisions/`)을 확인합니다.

## Phase 1: red가 나는 좁은 피드백 루프

가설로 넘어가기 전에 **증상을 직접 단언하고 결정론적으로 red가 나는 명령 하나**를 먼저 만듭니다.

1. **실패 테스트**: `pnpm vitest run <path>` 또는 `cd src-tauri && cargo test --workspace <name>`(루트에는 `./Cargo.toml`이 없고, `-p`를 잘못 고르면 0건·exit 0이므로 `running N tests`를 확인).
2. **실제 DB fixture 루프**: `pnpm fixtures:start` 후 어댑터 직접 호출.
3. **파서 코어 / WASM differential**: `src-tauri/sql-parser-core`, `mongosh-parser-core` 단독 실행 또는 `pnpm build:sql-wasm` / `pnpm build:mongosh-wasm` 후 비교.
4. **E2E 스모크(윈도우·IPC 필수 시)**: `pnpm build:e2e && pnpm test:e2e:smoke`.
5. **기타**: trace 재생, 최소 harness, property/fuzz, `git bisect run`, 최후 수단 HITL(`.agents/skills/diagnosing-bugs/scripts/hitl-loop.template.sh`).

비결정론 버그는 100회 반복·병렬·부하·타이밍 조정으로 재현율을 높입니다. 루프를 못 만들면 시도 목록을 보고하고 환경 접근·캡처·임시 계측 허가를 요청합니다.

## Phase 2: 재현 및 최소화

루프가 보고된 증상 자체를 반복 재현하는지 확인하고, 요소를 하나씩 빼서 **남은 요소 전부가 실패를 지탱하는 최소 시나리오**로 줄입니다.

## Phase 3: 반증 가능한 가설 3~5개

"X가 원인이면 Y를 바꾸면 사라지고 Z를 바꾸면 심해진다" 형식으로 순위 매긴 가설 3~5개를 세웁니다.

## Phase 4: 표적 계측

한 번에 변수 하나만 바꿉니다. 디버거/REPL 우선, 로그가 필요하면 `[DEBUG-xxxx]` 고유 접두사를 붙여 표적 경계에만 넣습니다. 성능 회귀는 로그 대신 기준선 측정과 이분법을 씁니다.

## Phase 5: fix와 회귀 테스트

올바른 seam이 있으면 최소 재현을 실패 테스트로 고정 → fix → 통과 확인 → 최소화 전 원본 루프 재실행 순으로 진행하고 [`memory/workflow/bug-fix/memory.md`](/memory/workflow/bug-fix/memory.md)를 따릅니다. 올바른 seam이 없으면 구조 발견으로 기록합니다.

## Phase 6: 청소와 사후 점검

- 원본 루프 미재현 및 회귀 테스트 통과 확인
- `git grep 'DEBUG-'`로 임시 계측 전량 제거, 임시 harness 삭제, fixture 띄웠으면 `pnpm fixtures:stop`
- 판명된 가설을 커밋·PR 메시지에 기록하고, 구조 개선 필요 시 [`memory/engineering/conventions/refactoring/memory.md`](/memory/engineering/conventions/refactoring/memory.md)로 넘김
